import { useEffect, useState } from "react";
import { Award, Loader2, MessageSquare, Volume2 } from "lucide-react";
import {
  Contestant,
  JEFF_PORTRAIT_URL,
  SEASON_CATALOG,
  SeasonId,
} from "../types/game";
import { ContestantAvatar } from "./ContestantAvatar";
import { buildAuthHeaders } from "../utils/api";
import { playDrumCue, playErrorCue, playSuccessChime } from "../utils/sound";
import {
  decodeWavDataUrl,
  playDecodedVoiceBuffer,
  stopVoicePlayback,
  unlockVoiceAudio,
} from "../utils/voicePlayer";

interface FinaleViewProps {
  authToken?: string | null;
  seasonId: SeasonId;
  contestants: Contestant[];
  chronicle?: string[];
  wins: number;
  conceptsMastered: number;
  onFinishSeason: (playerWon: boolean, headline: string) => void;
}

interface JuryQuestionItem {
  jurorId: string;
  jurorName: string;
  question: string;
}

export function FinaleView({
  authToken,
  seasonId,
  contestants,
  chronicle = [],
  wins,
  conceptsMastered,
  onFinishSeason,
}: FinaleViewProps) {
  const finalist = contestants.find((c) => c.id !== "player" && !c.eliminated);
  const juryMembers = contestants.filter(
    (c) => c.id !== "player" && c.eliminated
  );

  const [questionsLoading, setQuestionsLoading] = useState(true);
  const [juryQuestions, setJuryQuestions] = useState<JuryQuestionItem[]>([]);
  const [juryAnswers, setJuryAnswers] = useState<Record<string, string>>({});
  const [closingStatement, setClosingStatement] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);

  const [verdict, setVerdict] = useState<{
    jeffOutro: string;
    votes: Array<{
      jurorId: string;
      jurorName: string;
      voteFor: string;
      statement: string;
    }>;
  } | null>(null);

  useEffect(() => {
    return () => {
      stopVoicePlayback();
    };
  }, []);

  useEffect(() => {
    if (juryMembers.length === 0) {
      setQuestionsLoading(false);
      return;
    }
    let cancelled = false;
    setQuestionsLoading(true);
    fetch("/api/council/jury-questions", {
      method: "POST",
      headers: buildAuthHeaders(authToken),
      body: JSON.stringify({
        seasonId,
        chronicle,
        playerStats: { wins, conceptsMastered },
        juryMembers: juryMembers.map((j) => ({
          id: j.id,
          name: j.name,
          archetype: j.archetype,
          trust: j.trust,
        })),
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.questions && Array.isArray(data.questions)) {
          setJuryQuestions(data.questions);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setQuestionsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [seasonId, authToken, wins, conceptsMastered]);

  if (!finalist) return null;

  const handleSpeak = async (key: string, speakerId: string, text: string) => {
    if (speakingKey) return;
    unlockVoiceAudio();
    setSpeakingKey(key);
    try {
      const res = await fetch("/api/council/voice", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({ speakerId, text }),
      });
      const data = await res.json();
      if (!res.ok || !data.audioDataUrl) {
        throw new Error(data.error || "Unable to play voice audio.");
      }
      const buffer = await decodeWavDataUrl(data.audioDataUrl);
      await playDecodedVoiceBuffer(buffer);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Voice playback failed.");
    } finally {
      setSpeakingKey(null);
    }
  };

  const handleSubmitSpeech = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    playDrumCue();

    try {
      const formattedQa = juryQuestions.map((q) => ({
        jurorName: q.jurorName,
        question: q.question,
        answer: juryAnswers[q.jurorId] ?? "",
      }));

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
          juryAnswers: formattedQa,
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
            Answer the {juryMembers.length} eliminated AI jurors&apos; questions and deliver your closing pitch for Sole Intelligence.
          </p>
        </div>
      </div>

      {!verdict ? (
        <form
          onSubmit={handleSubmitSpeech}
          className="rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-6 max-w-4xl"
        >
          <div className="flex flex-wrap gap-6 text-sm font-mono tabular-nums text-slate-300">
            <span>Immunity Wins: {wins}</span>
            <span>AI Concepts Mastered: {conceptsMastered}/7</span>
            <span>Jury Size: {juryMembers.length}</span>
          </div>

          <div className="space-y-3 border-t border-white/10 pt-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-teal-300">
              <MessageSquare className="w-4 h-4" />
              <span>Jury Questioning</span>
            </div>
            {questionsLoading ? (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                Jurors are preparing their questions...
              </div>
            ) : juryQuestions.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {juryQuestions.map((q) => {
                  const juror = contestants.find((c) => c.id === q.jurorId);
                  return (
                    <div
                      key={q.jurorId}
                      className="rounded-xl border border-white/10 bg-[#0E1418] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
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
                          <span className="text-xs font-semibold text-amber-300">
                            {q.jurorName} asks:
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={speakingKey !== null}
                          onClick={() => handleSpeak(`q-${q.jurorId}`, q.jurorId, q.question)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3 text-teal-300" />
                          Hear
                        </button>
                      </div>
                      <p className="text-xs text-slate-200 leading-relaxed">
                        “{q.question}”
                      </p>
                      <input
                        type="text"
                        value={juryAnswers[q.jurorId] ?? ""}
                        onChange={(e) =>
                          setJuryAnswers((prev) => ({
                            ...prev,
                            [q.jurorId]: e.target.value,
                          }))
                        }
                        placeholder={`Reply directly to ${q.jurorName}...`}
                        className="w-full rounded-lg border border-white/10 bg-[#162026] px-3 py-2 text-xs text-[#F4F1EA] placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                The Jury is ready for your closing statement.
              </p>
            )}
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
                Submit Answers &amp; Read Jury Votes
              </>
            )}
          </button>
        </form>
      ) : (
        <div className="space-y-5">
          <div className="rounded-2xl border border-amber-500/30 bg-[#162026] p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-[#F4F1EA]">
                {playerWon
                  ? `Sole Intelligence Crowned · ${playerVoteCount}–${finalistVoteCount}`
                  : `${finalist.name} Wins Surviving AI Surfer · ${finalistVoteCount}–${playerVoteCount}`}
              </h2>
              <button
                type="button"
                disabled={speakingKey !== null}
                onClick={() => handleSpeak("jeff-outro", "jeff", verdict.jeffOutro)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 cursor-pointer whitespace-nowrap"
              >
                {speakingKey === "jeff-outro" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                Hear J.E.F.F. Verdict
              </button>
            </div>
            <p className="text-sm text-slate-300">{verdict.jeffOutro}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {verdict.votes.map((v) => {
              const juror = contestants.find((c) => c.id === v.jurorId);
              return (
                <div
                  key={v.jurorId}
                  className="rounded-xl border border-white/10 bg-[#162026] p-4 space-y-2.5"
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
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={speakingKey !== null}
                        onClick={() =>
                          handleSpeak(`vote-${v.jurorId}`, v.jurorId, v.statement)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                      >
                        {speakingKey === `vote-${v.jurorId}` ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Volume2 className="w-3 h-3 text-teal-300" />
                        )}
                        Voice
                      </button>
                      <span
                        className={`text-xs font-mono font-semibold ${
                          v.voteFor === "player"
                            ? "text-teal-300"
                            : "text-amber-300"
                        }`}
                      >
                        {v.voteFor === "player" ? "You" : finalist.name}
                      </span>
                    </div>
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
