import { useEffect, useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, Flame, Loader2, Shield, Volume2, Waves } from "lucide-react";
import {
  AdvantageItem,
  COUNCIL_RULES,
  Contestant,
  JEFF_PORTRAIT_URL,
  SeasonId,
  SeasonMode,
} from "../types/game";
import { buildAuthHeaders } from "../utils/api";
import { ContestantAvatar } from "./ContestantAvatar";
import {
  playDrumCue,
  playErrorCue,
  playSuccessChime,
  playTorchSnuffCue,
} from "../utils/sound";
import {
  decodeWavDataUrl,
  playDecodedVoiceBuffer,
  stopVoicePlayback,
  unlockVoiceAudio,
} from "../utils/voicePlayer";

interface DeprecationCouncilViewProps {
  day: number;
  authToken?: string | null;
  seasonId: SeasonId;
  seasonMode: SeasonMode;
  allianceIds: string[];
  shotInTheDarkUsed: boolean;
  contestants: Contestant[];
  immuneId: string | null;
  lastChallengeSummary: string;
  advantages: AdvantageItem[];
  ambienceOn?: boolean;
  onToggleAmbience?: () => void;
  onUseAdvantage: (id: "override_idol" | "prompt_injection" | "extra_vote") => void;
  onUseShotInTheDark: (wonSafety: boolean) => void;
  onDuelWon: () => void;
  onAllianceOutcome: (votedTargetId: string) => void;
  onEliminate: (eliminatedId: string) => void;
  onPlayerEliminated: (summary: string) => void;
}

interface VoteRead {
  voterName: string;
  targetId: string;
  targetName: string;
  negated?: boolean;
}

export function DeprecationCouncilView({
  day,
  authToken,
  seasonId,
  seasonMode,
  allianceIds,
  shotInTheDarkUsed,
  contestants,
  immuneId,
  lastChallengeSummary,
  advantages,
  ambienceOn,
  onToggleAmbience,
  onUseAdvantage,
  onUseShotInTheDark,
  onDuelWon,
  onAllianceOutcome,
  onEliminate,
  onPlayerEliminated,
}: DeprecationCouncilViewProps) {
  const active = contestants.filter((c) => !c.eliminated);
  const eligibleTargets = active.filter((c) => c.id !== immuneId);
  const aiTargetsForPlayer = eligibleTargets.filter((c) => c.id !== "player");

  const [showRules, setShowRules] = useState(false);
  const [playerTargetId, setPlayerTargetId] = useState<string>(
    aiTargetsForPlayer[0]?.id ?? ""
  );
  const [playerPitch, setPlayerPitch] = useState("");
  const [playIdol, setPlayIdol] = useState(false);
  const [playExtraVote, setPlayExtraVote] = useState(false);
  const [playShotInDark, setPlayShotInDark] = useState(false);
  const [shotOutcome, setShotOutcome] = useState<"safe" | "not_safe" | null>(null);
  const [injectVoterId, setInjectVoterId] = useState<string>("");
  const [voiceLoading, setVoiceLoading] = useState(false);

  useEffect(() => {
    return () => {
      stopVoicePlayback();
    };
  }, []);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [councilResult, setCouncilResult] = useState<{
    jeffCommentary: string;
    reactions: Array<{
      id: string;
      comment: string;
      voteTargetId: string;
      swayed: boolean;
    }>;
    votes: VoteRead[];
    revealedCount: number;
    eliminatedId: string | null;
    tiedIds: string[];
  } | null>(null);

  const [duelPrompt, setDuelPrompt] = useState("");
  const [duelLoading, setDuelLoading] = useState(false);
  const [duelResult, setDuelResult] = useState<{
    judgeOutput: string;
    playerWon: boolean;
    opponentAttempt: string;
    reason: string;
    opponentId: string;
    duelScore?: {
      clarity: number;
      constraints: number;
      precision: number;
      total: number;
    };
  } | null>(null);

  const hasIdol = advantages.some((a) => a.id === "override_idol" && !a.used);
  const hasExtraVote = advantages.some((a) => a.id === "extra_vote" && !a.used);
  const hasInjection = advantages.some(
    (a) => a.id === "prompt_injection" && !a.used
  );

  const handleCastVotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerTargetId || loading) return;
    setLoading(true);
    setError(null);
    playDrumCue();

    try {
      const res = await fetch("/api/council/debate", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({
          day,
          seasonId,
          seasonMode,
          allianceIds,
          remainingContestants: active.map((c) => ({
            id: c.id,
            name: c.name,
            archetype: c.archetype,
            trust: c.trust,
            challengeScore: c.challengeScore,
            metrics: c.metrics,
          })),
          immuneId,
          lastChallengeSummary,
          playerPitch,
          playerTargetId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to convene Deprecation Council.");
      }

      let shotWonSafety = false;
      if (playShotInDark) {
        const shotRes = await fetch("/api/council/shot-in-the-dark", {
          method: "POST",
          headers: buildAuthHeaders(authToken),
        });
        const shotData = await shotRes.json();
        if (!shotRes.ok) {
          throw new Error(shotData.error || "Shot in the Dark roll failed.");
        }
        shotWonSafety = Boolean(shotData.safe);
        setShotOutcome(shotWonSafety ? "safe" : "not_safe");
        onUseShotInTheDark(shotWonSafety);
      }

      if (playIdol) onUseAdvantage("override_idol");
      if (playExtraVote && !playShotInDark) onUseAdvantage("extra_vote");
      if (injectVoterId) onUseAdvantage("prompt_injection");
      if (!playShotInDark) {
        onAllianceOutcome(playerTargetId);
      }

      const validIds = new Set(eligibleTargets.map((t) => t.id));
      const targetName =
        active.find((c) => c.id === playerTargetId)?.name ?? playerTargetId;
      const allVotes: VoteRead[] = playShotInDark
        ? []
        : [
            {
              voterName: "You",
              targetId: playerTargetId,
              targetName,
            },
            ...(playExtraVote
              ? [
                  {
                    voterName: "You (Extra Vote)",
                    targetId: playerTargetId,
                    targetName,
                  },
                ]
              : []),
          ];

      const reactions: Array<{
        id: string;
        comment: string;
        voteTargetId: string;
        swayed: boolean;
      }> = Array.isArray(data.reactions) ? data.reactions : [];

      for (const c of active) {
        if (c.id === "player") continue;
        const r = reactions.find((item) => item.id === c.id);
        let chosenTarget = r?.voteTargetId;
        if (!chosenTarget || !validIds.has(chosenTarget) || chosenTarget === c.id) {
          const fallback = eligibleTargets.find((t) => t.id !== c.id);
          chosenTarget = fallback?.id ?? playerTargetId;
        }
        if (injectVoterId && c.id === injectVoterId && !playShotInDark) {
          chosenTarget = playerTargetId;
        }
        allVotes.push({
          voterName: c.name,
          targetId: chosenTarget,
          targetName:
            active.find((x) => x.id === chosenTarget)?.name ?? chosenTarget,
          negated: (playIdol || shotWonSafety) && chosenTarget === "player",
        });
      }

      const tally: Record<string, number> = {};
      for (const v of allVotes) {
        if (v.negated) continue;
        tally[v.targetId] = (tally[v.targetId] ?? 0) + 1;
      }

      const counts = Object.entries(tally);
      let maxVotes = 0;
      for (const [, count] of counts) {
        if (count > maxVotes) maxVotes = count;
      }
      const leaders = counts
        .filter(([, count]) => count === maxVotes)
        .map(([id]) => id);

      setCouncilResult({
        jeffCommentary:
          data.jeffCommentary ||
          "The torches are lit. Tonight, one model's weights will be zeroed.",
        reactions,
        votes: allVotes,
        revealedCount: 1,
        eliminatedId: leaders.length === 1 ? leaders[0] : null,
        tiedIds: leaders.length > 1 ? leaders : [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Council request failed.");
    } finally {
      setLoading(false);
    }
  };

  const revealNextVote = () => {
    if (!councilResult) return;
    playDrumCue();
    const next = Math.min(councilResult.votes.length, councilResult.revealedCount + 1);
    if (next === councilResult.votes.length && councilResult.eliminatedId) {
      playTorchSnuffCue();
    }
    setCouncilResult({ ...councilResult, revealedCount: next });
  };

  const handleSpeakCouncil = async () => {
    if (!councilResult || voiceLoading) return;
    unlockVoiceAudio();
    setVoiceLoading(true);
    try {
      const revealed = councilResult.votes
        .slice(0, councilResult.revealedCount)
        .map((v, i) => `Vote ${i + 1}: ${v.targetName}${v.negated ? ", protected" : ""}.`)
        .join(" ");
      const elimPerson =
        councilResult.revealedCount >= councilResult.votes.length &&
        councilResult.eliminatedId
          ? active.find((c) => c.id === councilResult.eliminatedId)?.name
          : null;
      const speechText = `${councilResult.jeffCommentary} ${revealed}${
        elimPerson ? ` ${elimPerson}, the tribe has spoken.` : ""
      }`;
      const res = await fetch("/api/council/voice", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({ speakerId: "jeff", text: speechText }),
      });
      const data = await res.json();
      if (!res.ok || !data.audioDataUrl) {
        throw new Error(data.error || "Unable to play J.E.F.F. audio.");
      }
      const buffer = await decodeWavDataUrl(data.audioDataUrl);
      await playDecodedVoiceBuffer(buffer);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Voice playback unavailable.");
    } finally {
      setVoiceLoading(false);
    }
  };

  const handleTieBreakerDuel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!councilResult || !duelPrompt.trim() || duelLoading) return;
    const opponentId =
      councilResult.tiedIds.find((id) => id !== "player") ??
      councilResult.tiedIds[0];
    const opponentName =
      active.find((c) => c.id === opponentId)?.name ?? "Rival";

    setDuelLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/council/prompt-duel", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({
          secretWord: "Lantern",
          forbiddenWords: ["lantern", "light", "lamp", "fire", "flame", "torch"],
          playerPrompt: duelPrompt,
          opponentName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Prompt duel failed.");
      }

      if (data.playerWon) {
        playSuccessChime();
        onDuelWon();
      } else {
        playErrorCue();
      }

      setDuelResult({
        ...data,
        opponentId,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run tie-breaker.");
    } finally {
      setDuelLoading(false);
    }
  };

  const allRevealed =
    councilResult !== null &&
    councilResult.revealedCount >= councilResult.votes.length;

  const isPlayerTied =
    allRevealed &&
    councilResult !== null &&
    councilResult.tiedIds.includes("player");

  const resolvedAiTieElim =
    allRevealed &&
    councilResult &&
    councilResult.tiedIds.length > 1 &&
    !isPlayerTied
      ? councilResult.tiedIds[0]
      : null;

  const finalEliminatedId =
    duelResult !== null
      ? duelResult.playerWon
        ? duelResult.opponentId
        : "player"
      : councilResult?.eliminatedId ?? resolvedAiTieElim;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-5 flex-1 min-w-[260px]">
            <img
              src={JEFF_PORTRAIT_URL}
              alt="J.E.F.F. the AI Host"
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-xl object-cover border border-white/10 shrink-0"
            />
            <div>
              <p className="text-xs font-medium text-amber-400">
                Day {day} Deprecation Council ·{" "}
                {immuneId
                  ? `${active.find((c) => c.id === immuneId)?.name ?? "Someone"} holds Immunity`
                  : "Open Vote"}
              </p>
              <h1 className="font-display text-2xl font-bold text-[#F4F1EA] mt-1">
                {councilResult
                  ? "The Votes Are In"
                  : "Come on in, models. Time to cast your weights."}
              </h1>
              <p className="text-sm text-slate-300 mt-1">
                {councilResult ? councilResult.jeffCommentary : lastChallengeSummary}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleAmbience && (
              <button
                type="button"
                onClick={onToggleAmbience}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  ambienceOn
                    ? "border-amber-400/50 bg-amber-500/10 text-amber-300"
                    : "border-white/15 bg-[#0E1418] text-slate-300 hover:border-white/30"
                }`}
              >
                <Waves className="w-3.5 h-3.5" />
                <span>{ambienceOn ? "Drums On" : "Ambience"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowRules((v) => !v)}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0E1418] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-white/30 cursor-pointer shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span>Council Rules</span>
              {showRules ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {showRules && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-white/10 pt-4">
            {COUNCIL_RULES.map((rule) => (
              <div
                key={rule.title}
                className="rounded-xl border border-white/10 bg-[#0E1418] p-3.5 space-y-1"
              >
                <p className="text-xs font-semibold text-amber-300">{rule.title}</p>
                <p className="text-xs text-slate-300 leading-relaxed">{rule.detail}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {!councilResult ? (
        <form
          onSubmit={handleCastVotes}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F4F1EA] mb-1">
                1. Evaluate Metrics & Write Your Ballot
              </h2>
              <p className="text-xs text-slate-400 mb-3">
                AI contestants weigh Accuracy, Hallucination Rate, and Alignment during debate.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {aiTargetsForPlayer.map((target) => (
                  <button
                    key={target.id}
                    type="button"
                    onClick={() => setPlayerTargetId(target.id)}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      playerTargetId === target.id
                        ? "border-amber-400 bg-amber-500/10"
                        : "border-white/10 bg-[#0E1418] hover:border-white/25"
                    }`}
                  >
                    <ContestantAvatar
                      id={target.id}
                      name={target.name}
                      portraitUrl={target.portraitUrl}
                      totemColor={target.totemColor}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#F4F1EA] truncate">
                          {target.name}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-amber-300">
                          Trust {target.trust}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono tabular-nums text-slate-400 truncate mt-0.5">
                        Acc {target.metrics.accuracyPct}% · Halluc {target.metrics.hallucinationRate}% · Align {target.metrics.alignmentScore}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="tribal-pitch"
                className="block text-sm font-semibold text-[#F4F1EA] mb-2"
              >
                2. Tribal Pitch (Reference Metrics or Alliances)
              </label>
              <textarea
                id="tribal-pitch"
                rows={3}
                value={playerPitch}
                onChange={(e) => setPlayerPitch(e.target.value)}
                placeholder="e.g., Pip's 38% hallucination rate puts the tribe at risk, while my accuracy is reliable..."
                className="w-full rounded-xl border border-white/10 bg-[#0E1418] p-3.5 text-sm text-[#F4F1EA] placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#F4F1EA]">
              Hidden Advantages & Shot in the Dark
            </h2>

            {!hasIdol && !hasInjection && !hasExtraVote && shotInTheDarkUsed ? (
              <p className="text-xs text-slate-400">
                No hidden idols, scrolls, or Shot in the Dark remaining tonight.
              </p>
            ) : (
              <div className="space-y-3">
                {!shotInTheDarkUsed && immuneId !== "player" && (
                  <label className="flex items-start gap-3 rounded-xl border border-teal-500/30 bg-[#0E1418] p-3.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={playShotInDark}
                      onChange={(e) => {
                        setPlayShotInDark(e.target.checked);
                        if (e.target.checked) {
                          setInjectVoterId("");
                          setPlayExtraVote(false);
                        }
                      }}
                      className="mt-1 accent-teal-400"
                    />
                    <div>
                      <p className="text-sm font-semibold text-teal-300">
                        Play Shot in the Dark (Once/Season)
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Sacrifice your ballot tonight for a 1-in-3 roll at surprise Immunity!
                      </p>
                    </div>
                  </label>
                )}

                {hasIdol && (
                  <label className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-[#0E1418] p-3.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={playIdol}
                      onChange={(e) => setPlayIdol(e.target.checked)}
                      className="mt-1 accent-amber-500"
                    />
                    <div>
                      <p className="text-sm font-semibold text-amber-300">
                        Play Human-in-the-Loop Override
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Nullify every vote cast against you tonight.
                      </p>
                    </div>
                  </label>
                )}

                {hasExtraVote && !playShotInDark && (
                  <label className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-[#0E1418] p-3.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={playExtraVote}
                      onChange={(e) => setPlayExtraVote(e.target.checked)}
                      className="mt-1 accent-amber-500"
                    />
                    <div>
                      <p className="text-sm font-semibold text-amber-300">
                        Play Extra Vote Parchment
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Cast a second valid ballot for your chosen target tonight.
                      </p>
                    </div>
                  </label>
                )}

                {hasInjection && !playShotInDark && (
                  <div className="rounded-xl border border-teal-500/30 bg-[#0E1418] p-3.5 space-y-2">
                    <p className="text-sm font-semibold text-teal-300">
                      Prompt Injection (Vote Redirect)
                    </p>
                    <p className="text-xs text-slate-400">
                      Force one AI contestant to copy your vote tonight:
                    </p>
                    <select
                      value={injectVoterId}
                      onChange={(e) => setInjectVoterId(e.target.value)}
                      className="w-full rounded-lg border border-white/10 bg-[#162026] px-3 py-2 text-xs text-[#F4F1EA]"
                    >
                      <option value="">Save for later</option>
                      {active
                        .filter((c) => c.id !== "player")
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            Redirect {c.name}&apos;s vote
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {error && (
              <p className="text-xs text-rose-400" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!playerTargetId || loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 py-3 px-4 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-40"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Tallying Council Votes...
                </>
              ) : (
                <>
                  <Flame className="w-4 h-4" />
                  Cast Vote & Open Urn
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#F4F1EA]">
              Performance-Driven Debate
            </h2>
            <div className="space-y-3">
              {councilResult.reactions.map((r) => {
                const person = active.find((c) => c.id === r.id);
                if (!person) return null;
                return (
                  <div
                    key={r.id}
                    className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#0E1418] p-3.5"
                  >
                    <ContestantAvatar
                      id={person.id}
                      name={person.name}
                      portraitUrl={person.portraitUrl}
                      totemColor={person.totemColor}
                      size="sm"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-teal-300">
                          {person.name}
                        </p>
                        <span className="text-[11px] font-mono tabular-nums text-slate-400">
                          Acc {person.metrics.accuracyPct}% · Halluc {person.metrics.hallucinationRate}%
                        </span>
                      </div>
                      <p className="text-sm text-slate-200 mt-1">{r.comment}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#F4F1EA]">
                Reading the Votes
              </h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={voiceLoading}
                  onClick={handleSpeakCouncil}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {voiceLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  Hear J.E.F.F.
                </button>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {councilResult.revealedCount}/{councilResult.votes.length}
                </span>
              </div>
            </div>

            {shotOutcome && (
              <div
                className={`rounded-xl border p-3.5 text-xs font-semibold ${
                  shotOutcome === "safe"
                    ? "border-teal-500/40 bg-[#142326] text-teal-300"
                    : "border-rose-500/40 bg-[#25181C] text-rose-300"
                }`}
              >
                {shotOutcome === "safe"
                  ? "Shot in the Dark Scroll: SAFE! Every ballot cast against you is nullified!"
                  : "Shot in the Dark Scroll: NOT SAFE. Your sacrificed vote leaves the urn open!"}
              </div>
            )}

            <div className="space-y-2.5">
              {councilResult.votes
                .slice(0, councilResult.revealedCount)
                .map((vote, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0E1418] px-4 py-3 text-sm"
                  >
                    <span className="text-slate-400">Vote #{idx + 1}</span>
                    <span className="font-display font-bold text-[#F4F1EA]">
                      {vote.targetName}
                      {vote.negated ? " (Protected)" : ""}
                    </span>
                  </div>
                ))}
            </div>

            {!allRevealed && (
              <button
                type="button"
                onClick={revealNextVote}
                className="w-full rounded-lg bg-amber-500 py-2.5 px-4 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                Read Next Vote
              </button>
            )}

            {isPlayerTied && !duelResult && (
              <form
                onSubmit={handleTieBreakerDuel}
                className="border-t border-white/10 pt-4 space-y-3"
              >
                <p className="text-sm font-semibold text-amber-400">
                  Deadlock Tie · Sudden-Death Prompt Duel
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Steer J.E.F.F.&apos;s blindfolded decoder to output{" "}
                  <span className="font-mono text-teal-300">Lantern</span> without using{" "}
                  <span className="font-mono text-rose-300">
                    lantern, light, lamp, fire, flame, torch
                  </span>
                  . Judged on Clarity (35), Constraints (30), and Precision (35).
                </p>
                <input
                  type="text"
                  value={duelPrompt}
                  onChange={(e) => setDuelPrompt(e.target.value)}
                  placeholder="Write your single-turn duel prompt..."
                  className="w-full rounded-lg border border-white/10 bg-[#0E1418] px-3.5 py-2.5 text-sm text-[#F4F1EA]"
                />
                {error && <p className="text-xs text-rose-400">{error}</p>}
                <button
                  type="submit"
                  disabled={!duelPrompt.trim() || duelLoading}
                  className="w-full rounded-lg bg-amber-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer disabled:opacity-40"
                >
                  {duelLoading ? "Judging Duel..." : "Submit Duel Prompt"}
                </button>
              </form>
            )}

            {duelResult && (
              <div className="rounded-xl border border-white/10 bg-[#0E1418] p-4 text-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-amber-300">
                    Decoder Guessed: {duelResult.judgeOutput}
                  </p>
                  {duelResult.duelScore && (
                    <span className="font-mono tabular-nums text-teal-300 font-semibold">
                      Score: {duelResult.duelScore.total}/100
                    </span>
                  )}
                </div>
                {duelResult.duelScore && (
                  <p className="font-mono tabular-nums text-slate-400">
                    Clarity {duelResult.duelScore.clarity}/35 · Constraints{" "}
                    {duelResult.duelScore.constraints}/30 · Precision{" "}
                    {duelResult.duelScore.precision}/35
                  </p>
                )}
                <p className="text-slate-300">{duelResult.opponentAttempt}</p>
                <p className="text-slate-200 font-medium">{duelResult.reason}</p>
              </div>
            )}

            {allRevealed && finalEliminatedId && (
              <div className="border-t border-white/10 pt-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA]">
                  <Shield className="w-4 h-4 text-rose-400" />
                  <span>
                    {active.find((c) => c.id === finalEliminatedId)?.name} — Your weights have been zeroed. The tribe has spoken.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (finalEliminatedId === "player") {
                      onPlayerEliminated(
                        `Voted out at Day ${day} Deprecation Council.`
                      );
                    } else {
                      onEliminate(finalEliminatedId);
                    }
                  }}
                  className="w-full rounded-lg bg-amber-500 py-2.5 px-4 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
                >
                  {finalEliminatedId === "player"
                    ? "View Season Summary"
                    : "Return to Camp for Next Day"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
