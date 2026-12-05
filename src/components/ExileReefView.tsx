import { useState } from "react";
import { Compass, Flame, Loader2, ShieldAlert } from "lucide-react";
import { JEFF_PORTRAIT_URL } from "../types/game";
import { buildAuthHeaders } from "../utils/api";
import { playDrumCue, playErrorCue, playSuccessChime } from "../utils/sound";

interface ExileReefViewProps {
  day: number;
  authToken?: string | null;
  eliminatedSummary: string;
  opponentName: string;
  onWinRedemption: () => void;
  onAcceptElimination: (summary: string) => void;
}

const EXILE_WORDS: Record<
  number,
  { secretWord: string; forbiddenWords: string[] }
> = {
  1: {
    secretWord: "Anchor",
    forbiddenWords: ["anchor", "ship", "boat", "chain", "iron", "heavy", "sink"],
  },
  2: {
    secretWord: "Compass",
    forbiddenWords: ["compass", "north", "direction", "needle", "map", "magnet"],
  },
  3: {
    secretWord: "Beacon",
    forbiddenWords: ["beacon", "light", "signal", "tower", "glow", "fire"],
  },
  4: {
    secretWord: "Prism",
    forbiddenWords: ["prism", "rainbow", "glass", "light", "color", "beam"],
  },
  5: {
    secretWord: "Monolith",
    forbiddenWords: ["monolith", "stone", "rock", "statue", "pillar", "obelisk"],
  },
};

export function ExileReefView({
  day,
  authToken,
  eliminatedSummary,
  opponentName,
  onWinRedemption,
  onAcceptElimination,
}: ExileReefViewProps) {
  const challenge = EXILE_WORDS[day] ?? EXILE_WORDS[1];
  const [promptInput, setPromptInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    judgeOutput: string;
    playerWon: boolean;
    opponentAttempt: string;
    reason: string;
    duelScore?: {
      clarity: number;
      constraints: number;
      precision: number;
      total: number;
    };
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim() || loading) return;
    setLoading(true);
    setError(null);
    playDrumCue();

    try {
      const res = await fetch("/api/council/prompt-duel", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({
          secretWord: challenge.secretWord,
          forbiddenWords: challenge.forbiddenWords,
          playerPrompt: promptInput,
          opponentName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Exile Reef Duel failed.");
      }
      if (data.playerWon) {
        playSuccessChime();
      } else {
        playErrorCue();
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to judge duel.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-2xl border border-amber-500/30 bg-[#162026] p-6 flex flex-wrap items-center gap-5">
        <img
          src={JEFF_PORTRAIT_URL}
          alt="J.E.F.F."
          referrerPolicy="no-referrer"
          className="h-16 w-16 rounded-xl object-cover border border-amber-400/50 shrink-0"
        />
        <div className="flex-1 min-w-[240px]">
          <p className="text-xs font-medium text-amber-400">
            Exile Reef · One-Time Redemption Duel
          </p>
          <h1 className="font-display text-2xl font-bold text-[#F4F1EA] mt-1">
            Wait—Your Torch Isn&apos;t Cold Yet
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            {eliminatedSummary} Win this sudden-death Prompt Duel against {opponentName} to paddle right back into Day {day + 1}!
          </p>
        </div>
      </div>

      {!result ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-teal-300">
            <Compass className="w-4 h-4" />
            <span>
              Target Word: <span className="font-mono text-amber-300">{challenge.secretWord}</span>
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Steer J.E.F.F.&apos;s blindfolded decoder to output{" "}
            <span className="font-mono text-amber-300">{challenge.secretWord}</span>{" "}
            without using any forbidden words:{" "}
            <span className="font-mono text-rose-300">
              {challenge.forbiddenWords.join(", ")}
            </span>
            .
          </p>

          <textarea
            rows={3}
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Write a vivid, constraint-safe clue..."
            className="w-full rounded-xl border border-white/10 bg-[#0E1418] p-3.5 text-sm text-[#F4F1EA] placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />

          {error && (
            <p className="text-xs text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={!promptInput.trim() || loading}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-40"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Judging Redemption Duel...
                </>
              ) : (
                <>
                  <Flame className="w-4 h-4" />
                  Fight for Redemption
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onAcceptElimination(eliminatedSummary)}
              className="rounded-lg border border-white/15 bg-[#0E1418] px-4 py-2.5 text-sm font-medium text-slate-300 hover:text-white cursor-pointer"
            >
              Skip &amp; View Summary
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
              {result.playerWon
                ? "Redemption Won! You Return to the Island!"
                : "Redemption Lost — Torch Extinguished"}
            </h2>
            {result.duelScore && (
              <span className="font-mono tabular-nums text-sm font-semibold text-teal-300">
                {result.duelScore.total}/100
              </span>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0E1418] p-4 space-y-2 text-xs">
            <p className="text-amber-300 font-semibold">
              Decoder Guessed: {result.judgeOutput}
            </p>
            {result.duelScore && (
              <p className="font-mono tabular-nums text-slate-400">
                Clarity {result.duelScore.clarity}/35 · Constraints{" "}
                {result.duelScore.constraints}/30 · Precision{" "}
                {result.duelScore.precision}/35
              </p>
            )}
            <p className="text-slate-300">{result.opponentAttempt}</p>
            <p className="text-slate-200 font-medium">{result.reason}</p>
          </div>

          {result.playerWon ? (
            <button
              type="button"
              onClick={onWinRedemption}
              className="rounded-lg bg-amber-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              Paddle Back Into Day {day + 1}
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onAcceptElimination(
                  `${eliminatedSummary} Fell short in the Exile Reef Redemption Duel.`
                )
              }
              className="inline-flex items-center gap-2 rounded-lg bg-rose-500 px-6 py-3 text-sm font-semibold text-white hover:bg-rose-400 transition-colors cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              View Final Season Summary
            </button>
          )}
        </div>
      )}
    </div>
  );
}
