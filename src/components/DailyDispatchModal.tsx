import { useEffect, useState } from "react";
import { CheckCircle2, Flame, Loader2, Sparkles, X, XCircle } from "lucide-react";
import { PlayerProfile } from "../types/game";
import { buildAuthHeaders } from "../utils/api";
import { playErrorCue, playSuccessChime } from "../utils/sound";

interface DailyDispatchModalProps {
  open: boolean;
  player: PlayerProfile | null;
  authToken: string | null;
  onClose: () => void;
  onRequireSignIn: () => void;
  onSolved: (pointsAwarded: number, updatedPlayer: PlayerProfile) => void;
}

interface DispatchPayload {
  utcDate: string;
  solvedToday: boolean;
  puzzle: {
    id: string;
    category: string;
    prompt: string;
    snippet: string;
    options: string[];
  };
}

export function DailyDispatchModal({
  open,
  player,
  authToken,
  onClose,
  onRequireSignIn,
  onSolved,
}: DailyDispatchModalProps) {
  const [data, setData] = useState<DispatchPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    message: string;
    pointsAwarded: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    setSelectedIdx(null);
    setFeedback(null);
    fetch("/api/dispatch/today", {
      headers: buildAuthHeaders(authToken, false),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setData(d);
      })
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : "Could not load Daily Dispatch."
        )
      )
      .finally(() => setLoading(false));
  }, [open, authToken]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIdx === null || submitting) return;
    if (!player) {
      onClose();
      onRequireSignIn();
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/dispatch/solve", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({ selectedIndex: selectedIdx }),
      });
      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || "Unable to verify answer.");
      }

      if (result.correct) {
        playSuccessChime();
        setFeedback({
          correct: true,
          message: result.explanation,
          pointsAwarded: result.pointsAwarded ?? 0,
        });
        if (result.player) {
          onSolved(result.pointsAwarded ?? 0, result.player);
        }
      } else {
        playErrorCue();
        setFeedback({
          correct: false,
          message: result.explanation,
          pointsAwarded: 0,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const alreadySolved = Boolean(
    player?.dispatchSolvedToday || data?.solvedToday || feedback?.correct
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Daily Island Dispatch Puzzle"
    >
      <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/15 bg-[#121B20] p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-semibold text-teal-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Daily Island Dispatch · {data?.utcDate ?? "Today"}
            </p>
            <h2 className="font-display text-xl font-bold text-[#F4F1EA] mt-0.5">
              {data?.puzzle.category ?? "60-Second AI Wave Check"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 p-2 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close Daily Dispatch"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading today&apos;s Dispatch...
          </div>
        ) : data ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#162026] px-4 py-2.5 text-xs">
              <span className="text-slate-300">
                Reward:{" "}
                <strong className="text-amber-300">
                  +{player?.membershipTier === "member" ? 50 : 30} pts
                </strong>{" "}
                + Dispatch Streak + <strong className="text-teal-300">+2 Compute</strong>
              </span>
              {player && (
                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-amber-400">
                  <Flame className="w-3.5 h-3.5" />
                  {player.dispatchStreak}d
                </span>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0E1418] p-4 space-y-2">
              <p className="text-sm font-semibold text-[#F4F1EA]">
                {data.puzzle.prompt}
              </p>
              <p className="text-xs text-slate-300 leading-relaxed font-mono bg-[#162026] rounded-lg p-3 border border-white/10">
                {data.puzzle.snippet}
              </p>
            </div>

            <div className="space-y-2.5">
              {data.puzzle.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={alreadySolved}
                  onClick={() => setSelectedIdx(idx)}
                  className={`w-full rounded-xl border p-3.5 text-left text-xs sm:text-sm transition-colors cursor-pointer disabled:cursor-default ${
                    selectedIdx === idx
                      ? "border-amber-400 bg-amber-500/10 text-[#F4F1EA]"
                      : "border-white/10 bg-[#162026] text-slate-200 hover:border-white/25"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            {feedback && (
              <div
                className={`rounded-xl border p-4 text-xs space-y-1 ${
                  feedback.correct
                    ? "border-teal-500/40 bg-[#142326] text-teal-200"
                    : "border-rose-500/40 bg-rose-950/30 text-rose-200"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  {feedback.correct ? (
                    <CheckCircle2 className="w-4 h-4 text-teal-400" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400" />
                  )}
                  <span>
                    {feedback.correct
                      ? feedback.pointsAwarded > 0
                        ? `Correct! Earned +${feedback.pointsAwarded} Surfer Points & +2 Compute!`
                        : "Already solved today!"
                      : "Try another choice"}
                  </span>
                </div>
                <p className="text-slate-200 leading-relaxed">{feedback.message}</p>
              </div>
            )}

            {alreadySolved && !feedback && (
              <p className="text-xs text-teal-300">
                You already solved today&apos;s Daily Dispatch! Come back tomorrow UTC for a new puzzle.
              </p>
            )}

            {error && (
              <p className="text-xs text-rose-400" role="alert">
                {error}
              </p>
            )}

            {!alreadySolved && (
              <button
                type="submit"
                disabled={selectedIdx === null || submitting}
                className="w-full rounded-lg bg-amber-500 py-2.5 px-4 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-40"
              >
                {!player
                  ? "Sign In to Submit & Claim Points"
                  : submitting
                    ? "Checking..."
                    : "Submit Daily Dispatch"}
              </button>
            )}
          </form>
        ) : (
          <p className="text-xs text-rose-400">{error || "Unavailable."}</p>
        )}
      </div>
    </div>
  );
}
