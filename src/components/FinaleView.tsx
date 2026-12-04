import { useState } from "react";
import { Award, Loader2 } from "lucide-react";
import {
  Contestant,
  JEFF_PORTRAIT_URL,
  SEASON_CATALOG,
  SeasonId,
} from "../types/game";
import { ContestantAvatar } from "./ContestantAvatar";
import { buildAuthHeaders } from "../utils/api";
import { playDrumCue, playErrorCue, playSuccessChime } from "../utils/sound";

interface FinaleViewProps {
  authToken?: string | null;
  seasonId: SeasonId;
  contestants: Contestant[];
  wins: number;
  conceptsMastered: number;
  onFinishSeason: (playerWon: boolean, headline: string) => void;
}

export function FinaleView({
  authToken,
  seasonId,
  contestants,
  wins,
  conceptsMastered,
  onFinishSeason,
}: FinaleViewProps) {
  const finalist = contestants.find((c) => c.id !== "player" && !c.eliminated);
  const juryMembers = contestants.filter(
    (c) => c.id !== "player" && c.eliminated
  );

  const [closingStatement, setClosingStatement] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<{
    jeffOutro: string;
    votes: Array<{
      jurorId: string;
      jurorName: string;
      voteFor: string;
      statement: string;
    }>;
  } | null>(null);

  if (!finalist) return null;

  const handleSubmitSpeech = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    playDrumCue();

    try {
      const res = await fetch("/api/council/jury-verdict", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({
          seasonId,
          finalist: {
            id: finalist.id,
            name: finalist.name,
            archetype: finalist.archetype,
          },
          juryMembers: juryMembers.map((j) => ({
            id: j.id,
            name: j.name,
            archetype: j.archetype,
            trust: j.trust,
          })),
          playerStats: { wins, conceptsMastered },
          playerClosingStatement: closingStatement,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to tally Final Jury votes.");
      }

      const playerVotes = (data.votes ?? []).filter(
        (v: { voteFor: string }) => v.voteFor === "player"
      ).length;
      const total = (data.votes ?? []).length;
      if (playerVotes > total / 2) {
        playSuccessChime();
      } else {
        playErrorCue();
      }
      setVerdict(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach Jury.");
    } finally {
      setLoading(false);
    }
  };

  const playerVoteCount = verdict
    ? verdict.votes.filter((v) => v.voteFor === "player").length
    : 0;
  const finalistVoteCount = verdict
    ? verdict.votes.length - playerVoteCount
    : 0;
  const playerWon = verdict !== null && playerVoteCount >= finalistVoteCount;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#162026] p-6 flex flex-wrap items-center gap-5">
        <img
          src={JEFF_PORTRAIT_URL}
          alt="J.E.F.F."
          referrerPolicy="no-referrer"
          className="h-16 w-16 rounded-xl object-cover border border-white/10 shrink-0"
        />
        <div className="flex-1 min-w-[240px]">
          <p className="text-xs font-medium text-amber-400">
            {SEASON_CATALOG[seasonId].shortName} · Final Two · You vs. {finalist.name} ({finalist.archetype})
          </p>
          <h1 className="font-display text-2xl font-bold text-[#F4F1EA] mt-1">
            Final Deprecation Council
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            The {juryMembers.length} eliminated AI models now sit on the Jury. Deliver your closing pitch to claim Sole Intelligence.
          </p>
        </div>
      </div>

      {!verdict ? (
        <form
          onSubmit={handleSubmitSpeech}
          className="rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-5 max-w-3xl"
        >
          <div className="flex flex-wrap gap-6 text-sm font-mono tabular-nums text-slate-300">
            <span>Immunity Wins: {wins}</span>
            <span>AI Concepts Mastered: {conceptsMastered}/7</span>
            <span>Jury Size: {juryMembers.length}</span>
          </div>

          <div>
            <label
              htmlFor="closing-pitch"
              className="block text-sm font-semibold text-[#F4F1EA] mb-2"
            >
              Your Closing Statement to the Jury
            </label>
            <textarea
              id="closing-pitch"
              rows={4}
              value={closingStatement}
              onChange={(e) => setClosingStatement(e.target.value)}
              placeholder="Explain how you adapted your strategy, caught hallucinations, honored alliances, and outtrained the field..."
              className="w-full rounded-xl border border-white/10 bg-[#0E1418] p-4 text-sm text-[#F4F1EA] placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-40"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Counting Jury Ballots...
              </>
            ) : (
              <>
                <Award className="w-4 h-4" />
                Submit Final Speech & Read Jury Votes
              </>
            )}
          </button>
        </form>
      ) : (
        <div className="space-y-5">
          <div className="rounded-2xl border border-amber-500/30 bg-[#162026] p-6 space-y-3">
            <h2 className="font-display text-2xl font-bold text-[#F4F1EA]">
              {playerWon
                ? `Sole Intelligence Crowned · ${playerVoteCount}–${finalistVoteCount}`
                : `${finalist.name} Wins Surviving AI Surfer · ${finalistVoteCount}–${playerVoteCount}`}
            </h2>
            <p className="text-sm text-slate-300">{verdict.jeffOutro}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {verdict.votes.map((v) => {
              const juror = contestants.find((c) => c.id === v.jurorId);
              return (
                <div
                  key={v.jurorId}
                  className="rounded-xl border border-white/10 bg-[#162026] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      {juror && (
                        <ContestantAvatar
                          id={juror.id}
                          name={juror.name}
                          portraitUrl={juror.portraitUrl}
                          totemColor={juror.totemColor}
                          size="sm"
                        />
                      )}
                      <span className="text-sm font-semibold text-[#F4F1EA]">
                        {v.jurorName}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-mono font-semibold ${
                        v.voteFor === "player"
                          ? "text-teal-300"
                          : "text-amber-300"
                      }`}
                    >
                      Voted: {v.voteFor === "player" ? "You" : finalist.name}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    “{v.statement}”
                  </p>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              onFinishSeason(
                playerWon,
                playerWon
                  ? `Crowned Sole Intelligence by a ${playerVoteCount}-${finalistVoteCount} Jury vote!`
                  : `Finished Runner-Up to ${finalist.name} (${finalistVoteCount}-${playerVoteCount}).`
              )
            }
            className="rounded-lg bg-amber-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            View Final Season Summary
          </button>
        </div>
      )}
    </div>
  );
}
