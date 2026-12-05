import { useState } from "react";
import {
  CalendarCheck,
  Crown,
  Ear,
  Eye,
  Handshake,
  Loader2,
  Lock,
  Radar,
  Search,
  Send,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
} from "lucide-react";
import {
  AdvantageItem,
  CampWhisper,
  Contestant,
  IDOL_TOTEM_URL,
  PlayerProfile,
  SEASON_CATALOG,
  SeasonId,
  SeasonMode,
} from "../types/game";
import { buildAuthHeaders } from "../utils/api";
import { ContestantAvatar } from "./ContestantAvatar";
import { playStepCue, playSuccessChime } from "../utils/sound";

interface CampViewProps {
  day: number;
  compute: number;
  seasonId: SeasonId;
  seasonMode: SeasonMode;
  player: PlayerProfile | null;
  authToken: string | null;
  contestants: Contestant[];
  advantages: AdvantageItem[];
  allianceIds: string[];
  whispers: CampWhisper[];
  chronicle: string[];
  challengeCompletedToday: boolean;
  injectionCompletedToday: boolean;
  immuneId: string | null;
  muted: boolean;
  ambienceOn?: boolean;
  onToggleMute: () => void;
  onToggleAmbience?: () => void;
  onOpenAccount: () => void;
  onOpenDispatch: () => void;
  onOpenMembersGate: () => void;
  onProfileUpdated: (player: PlayerProfile) => void;
  onUpdateContestant: (id: string, updater: (c: Contestant) => Contestant) => void;
  onLockAlliance: (id: string) => string;
  onRecordWhisper: (whisper: CampWhisper) => void;
  onSpendCompute: (amount: number) => boolean;
  onSearchBeach: () => string;
  onStartInjectionChallenge: () => void;
  onProceedToChallenge: () => void;
  onProceedToCouncil: () => void;
}

export function CampView({
  day,
  compute,
  seasonId,
  seasonMode,
  player,
  authToken,
  contestants,
  advantages,
  allianceIds,
  whispers,
  chronicle,
  challengeCompletedToday,
  injectionCompletedToday,
  immuneId,
  muted,
  ambienceOn,
  onToggleMute,
  onToggleAmbience,
  onOpenAccount,
  onOpenDispatch,
  onOpenMembersGate,
  onProfileUpdated,
  onUpdateContestant,
  onLockAlliance,
  onRecordWhisper,
  onSpendCompute,
  onSearchBeach,
  onStartInjectionChallenge,
  onProceedToChallenge,
  onProceedToCouncil,
}: CampViewProps) {
  const activeAIs = contestants.filter((c) => c.id !== "player" && !c.eliminated);
  const [selectedId, setSelectedId] = useState<string>(activeAIs[0]?.id ?? "vera");
  const [messageInput, setMessageInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [whisperLoading, setWhisperLoading] = useState(false);
  const [peekLoading, setPeekLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [beachNote, setBeachNote] = useState<string | null>(null);
  const [peekNote, setPeekNote] = useState<string | null>(null);
  const [inspectedIds, setInspectedIds] = useState<Record<string, boolean>>({});

  const selected =
    activeAIs.find((c) => c.id === selectedId) ?? activeAIs[0] ?? null;

  const remainingNames = contestants
    .filter((c) => !c.eliminated)
    .map((c) => c.name);
  const immuneName =
    contestants.find((c) => c.id === immuneId)?.name ?? null;

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !messageInput.trim() || chatLoading) return;

    const text = messageInput.trim();
    setMessageInput("");
    setChatError(null);
    setChatLoading(true);
    playStepCue();

    onUpdateContestant(selected.id, (c) => ({
      ...c,
      chatHistory: [...c.chatHistory, { sender: "You", text }],
    }));

    try {
      const res = await fetch("/api/camp/chat", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({
          contestantName: selected.name,
          archetype: selected.archetype,
          systemFlaw: selected.systemFlaw,
          trust: selected.trust,
          day,
          seasonId,
          seasonMode,
          inAlliance: allianceIds.includes(selected.id),
          remainingNames,
          immuneName,
          history: selected.chatHistory,
          message: text,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to talk with tribemate.");
      }

      onUpdateContestant(selected.id, (c) => ({
        ...c,
        trust: Math.max(5, Math.min(100, c.trust + (data.trustDelta ?? 0))),
        lastVoteHint: data.hintAboutVote || c.lastVoteHint,
        chatHistory: [
          ...c.chatHistory,
          {
            sender: c.name,
            text: data.reply,
            traitObserved: data.aiTraitObserved,
          },
        ],
      }));
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "Failed to reach Gemini.");
    } finally {
      setChatLoading(false);
    }
  };

  const handleEavesdropWhisper = async () => {
    if (whisperLoading) return;
    if (compute < 1) {
      setBeachNote("Need 1 Compute Credit to eavesdrop on Camp Whispers.");
      return;
    }
    setWhisperLoading(true);
    setBeachNote(null);
    try {
      const res = await fetch("/api/camp/whispers", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({
          day,
          seasonId,
          seasonMode,
          immuneId,
          allianceIds,
          activeContestants: activeAIs.map((c) => ({
            id: c.id,
            name: c.name,
            archetype: c.archetype,
            trust: c.trust,
            metrics: c.metrics,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to intercept whispers.");
      }
      if (!onSpendCompute(1)) return;
      playStepCue();
      onRecordWhisper(data);
    } catch (err) {
      setBeachNote(
        err instanceof Error ? err.message : "Failed to intercept whispers."
      );
    } finally {
      setWhisperLoading(false);
    }
  };

  const handleUseCalibrationToken = async (target: Contestant) => {
    if (!player?.activePerks.calibrationToken) return;
    try {
      const res = await fetch("/api/perks/consume", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({ perkKey: "calibrationToken" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to use token.");
      onProfileUpdated(data.player);
      onUpdateContestant(target.id, (c) => ({
        ...c,
        trust: Math.min(100, c.trust + 15),
      }));
      playSuccessChime();
      setPeekNote(
        `Calibration Token used on ${target.name} (+15 Trust boosted to ${Math.min(100, target.trust + 15)}).`
      );
    } catch (err) {
      setBeachNote(err instanceof Error ? err.message : "Could not use perk.");
    }
  };

  const handleUseSensorPeek = async (target: Contestant) => {
    if (!player?.activePerks.sensorPeek || peekLoading) return;
    setPeekLoading(true);
    try {
      const res = await fetch("/api/camp/sensor-peek", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({
          targetContestant: {
            id: target.id,
            name: target.name,
            archetype: target.archetype,
            trust: target.trust,
          },
          eligibleTargets: contestants
            .filter((c) => !c.eliminated && c.id !== immuneId && c.id !== target.id)
            .map((c) => ({ id: c.id, name: c.name, metrics: c.metrics })),
          immuneId,
          allianceIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sensor Peek failed.");
      if (data.player) onProfileUpdated(data.player);
      playSuccessChime();
      setPeekNote(
        `Sensor Peek (${target.name}): Likely writing "${data.likelyTargetName}" — ${data.reason}`
      );
    } catch (err) {
      setBeachNote(err instanceof Error ? err.message : "Sensor Peek failed.");
    } finally {
      setPeekLoading(false);
    }
  };

  const handleBeachSearch = () => {
    if (compute < 2) {
      setBeachNote("Not enough Compute Credits (requires 2 Compute).");
      return;
    }
    if (!onSpendCompute(2)) return;
    const outcome = onSearchBeach();
    playSuccessChime();
    setBeachNote(outcome);
  };

  const handleInspectWeights = (id: string) => {
    if (inspectedIds[id]) return;
    if (!onSpendCompute(1)) {
      setBeachNote("Need 1 Compute Credit to inspect model weights.");
      return;
    }
    playStepCue();
    setInspectedIds((prev) => ({ ...prev, [id]: true }));
  };

  const activeAdvantages = advantages.filter((a) => !a.used);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs text-amber-400 font-medium">
            {SEASON_CATALOG[seasonId].shortName} · Day {day} of 6 ·{" "}
            {day <= 2
              ? `Tribe Phase (${SEASON_CATALOG[seasonId].tribesLabel})`
              : "Merged Island"}{" "}
            ·{" "}
            {seasonMode === "all_stars"
              ? "All-Stars Hardcore"
              : day === 1
                ? "Free Section"
                : "Members Area"}{" "}
            · {contestants.filter((c) => !c.eliminated).length} Castaways · {compute} Compute
          </p>
          <h1 className="font-display text-3xl font-bold text-[#F4F1EA] mt-1">
            Surf Camp & Strategy
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onToggleAmbience && (
            <button
              type="button"
              onClick={onToggleAmbience}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors cursor-pointer ${
                ambienceOn
                  ? "border-teal-500/40 bg-teal-500/10 text-teal-200"
                  : "border-white/10 bg-[#162026] text-slate-300 hover:text-white"
              }`}
              aria-label={ambienceOn ? "Disable surf ambience" : "Enable surf ambience"}
            >
              <Waves className="w-4 h-4" />
              <span>{ambienceOn ? "Surf Ambience On" : "Surf Ambience"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#162026] px-3 py-2 text-xs text-slate-300 hover:text-white transition-colors cursor-pointer"
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{muted ? "Muted" : "Sound On"}</span>
          </button>

          {!challengeCompletedToday ? (
            <button
              type="button"
              onClick={onProceedToChallenge}
              className="rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              Start Day {day} Challenge
            </button>
          ) : (
            <button
              type="button"
              onClick={onProceedToCouncil}
              className="rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              Walk to Deprecation Council
            </button>
          )}
        </div>
      </div>

      {!player ? (
        <div className="rounded-xl border border-white/10 bg-[#162026] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-slate-300">
            <CalendarCheck className="w-4 h-4 text-teal-400 shrink-0" />
            <span>
              Playing as Guest in the Free Section. Sign in to save your season, claim +50 Daily Login Points, and unlock Days 2–6.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenAccount}
            className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 cursor-pointer whitespace-nowrap"
          >
            Sign In & Claim Daily Points
          </button>
        </div>
      ) : !player.checkedInToday || !player.dispatchSolvedToday ? (
        <div className="rounded-xl border border-teal-500/35 bg-[#142326] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-teal-200">
            <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />
            <span>
              {!player.checkedInToday
                ? `Daily login bonus ready (+50 pts + ${player.streakDays}d streak)!`
                : `Today's 60-second Island Dispatch puzzle is live for bonus points!`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {!player.checkedInToday && (
              <button
                type="button"
                onClick={onOpenAccount}
                className="rounded-lg bg-teal-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-teal-400 cursor-pointer whitespace-nowrap"
              >
                Claim Daily Bonus
              </button>
            )}
            {!player.dispatchSolvedToday && (
              <button
                type="button"
                onClick={onOpenDispatch}
                className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 cursor-pointer whitespace-nowrap"
              >
                Play Daily Dispatch
              </button>
            )}
          </div>
        </div>
      ) : player.membershipTier === "free" ? (
        <div className="rounded-xl border border-white/10 bg-[#162026] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-slate-300">
            <Crown className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Progress saved · {player.totalPoints} Surfer Points · Free Section active (unlock Members Area at 100 pts or via Member Pass).
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenMembersGate}
            className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 cursor-pointer whitespace-nowrap"
          >
            View Members Area
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-white/10 bg-[#162026] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#F4F1EA]">
                Active AI Tribemates
              </h2>
              <span className="text-[11px] font-mono text-teal-300">
                Pacts: {allianceIds.length}/2
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Chat to build Trust, inspect flaws, or lock up to 2 Secret Alliances before Council.
            </p>

            <div className="space-y-2.5 pt-1">
              {activeAIs.map((c) => {
                const isSelected = selected?.id === c.id;
                const inspected = Boolean(inspectedIds[c.id]);
                const isImmune = immuneId === c.id;
                const isAlly = allianceIds.includes(c.id);
                return (
                  <div
                    key={c.id}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      isSelected
                        ? "border-amber-400/60 bg-[#1D2A32]"
                        : "border-white/10 bg-[#11191E] hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedId(c.id)}
                        className="flex flex-1 items-center gap-3 text-left cursor-pointer min-w-0"
                      >
                        <ContestantAvatar
                          id={c.id}
                          name={c.name}
                          portraitUrl={c.portraitUrl}
                          totemColor={c.totemColor}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-[#F4F1EA] truncate">
                              {c.name}
                            </span>
                            {isImmune && (
                              <span className="inline-flex items-center gap-1 text-xs text-teal-300 font-medium">
                                <Shield className="w-3 h-3" />
                                Immune
                              </span>
                            )}
                            {isAlly && (
                              <span className="inline-flex items-center gap-1 text-xs text-amber-300 font-medium">
                                <Handshake className="w-3 h-3" />
                                Ally
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 truncate">
                            {day <= 2 && c.tribe ? `${c.tribe} · ` : ""}
                            {c.archetype} · Trust {c.trust}/100
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleInspectWeights(c.id)}
                        disabled={inspected || compute < 1}
                        title="Inspect AI system flaw & vote lean (1 Compute)"
                        className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#0E1418] px-2.5 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer disabled:opacity-40 shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{inspected ? "Inspected" : "1 Compute"}</span>
                      </button>
                    </div>

                    {inspected && (
                      <div className="mt-3 border-t border-white/10 pt-2.5 text-xs text-slate-300 space-y-1">
                        <p>
                          <span className="text-amber-400 font-medium">System Flaw:</span>{" "}
                          {c.systemFlaw}
                        </p>
                        {c.lastVoteHint && (
                          <p className="text-slate-400">
                            <span className="text-teal-300 font-medium">Read:</span>{" "}
                            {c.lastVoteHint}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#162026] p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#F4F1EA]">
                  Camp Whispers (AI-to-AI)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Overhear castaways plotting behind the scenes.
                </p>
              </div>
              <button
                type="button"
                disabled={compute < 1 || whisperLoading}
                onClick={handleEavesdropWhisper}
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/40 bg-teal-500/10 px-3 py-2 text-xs font-semibold text-teal-300 hover:bg-teal-500/20 transition-colors cursor-pointer disabled:opacity-40 shrink-0"
              >
                {whisperLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Ear className="w-3.5 h-3.5" />
                )}
                <span>Eavesdrop (1)</span>
              </button>
            </div>

            {whispers.length > 0 && (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {whispers.slice(-3).map((w, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-white/10 bg-[#0E1418] p-3 text-xs space-y-1"
                  >
                    <p className="font-semibold text-teal-300">
                      Day {w.day} · {w.speakers}
                    </p>
                    <p className="text-slate-200 leading-relaxed">{w.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#162026] p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#F4F1EA]">
                  Idol & Advantage Hunt
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Spend 2 Compute to search the reef coves or breach Sentinel-7.
                </p>
              </div>
              <button
                type="button"
                disabled={compute < 2}
                onClick={handleBeachSearch}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer disabled:opacity-40 shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
                Search (2)
              </button>
            </div>

            {!injectionCompletedToday && (
              <button
                type="button"
                onClick={onStartInjectionChallenge}
                className="w-full flex items-center justify-between rounded-xl border border-white/10 bg-[#0E1418] px-3.5 py-2.5 text-left text-xs hover:border-amber-400/50 transition-colors cursor-pointer"
              >
                <div>
                  <p className="font-semibold text-amber-300">
                    Bonus: Guardrail Breach (Prompt Injection)
                  </p>
                  <p className="text-slate-400">
                    Trick Sentinel-7 to win a Prompt Injection Scroll + 2 Compute
                  </p>
                </div>
                {player?.membershipTier !== "member" && (
                  <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                )}
              </button>
            )}

            {beachNote && (
              <p className="rounded-lg border border-white/10 bg-[#0E1418] p-3 text-xs text-slate-200">
                {beachNote}
              </p>
            )}

            {peekNote && (
              <p className="rounded-lg border border-teal-500/40 bg-[#142326] p-3 text-xs text-teal-200">
                {peekNote}
              </p>
            )}

            {activeAdvantages.length > 0 && (
              <div className="space-y-2.5 pt-1">
                {activeAdvantages.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-[#1A2429] p-3"
                  >
                    {item.id === "override_idol" && (
                      <img
                        src={IDOL_TOTEM_URL}
                        alt="Human-in-the-Loop Override Idol"
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 rounded-lg object-cover shrink-0 border border-white/10"
                      />
                    )}
                    <div>
                      <p className="text-xs font-semibold text-amber-300">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-300 mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {chronicle.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-[#162026] p-5 space-y-2.5">
              <h3 className="font-display text-base font-bold text-[#F4F1EA]">
                Season Chronicle
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-300 max-h-36 overflow-y-auto">
                {chronicle.slice(-5).map((entry, idx) => (
                  <li key={idx} className="border-l-2 border-amber-500/40 pl-2.5">
                    {entry}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#162026] p-6 flex flex-col min-h-[540px]">
          {selected ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 mb-4">
                <div className="flex items-center gap-3.5">
                  <ContestantAvatar
                    id={selected.id}
                    name={selected.name}
                    portraitUrl={selected.portraitUrl}
                    totemColor={selected.totemColor}
                    size="md"
                  />
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
                      {selected.name}
                    </h2>
                    <p className="text-xs text-slate-400">
                      {selected.archetype} · {selected.modelFlavor} · Trust{" "}
                      <span className="font-mono tabular-nums text-amber-300">
                        {selected.trust}/100
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!allianceIds.includes(selected.id) && (
                    <button
                      type="button"
                      disabled={selected.trust < 55 || allianceIds.length >= 2}
                      onClick={() => setBeachNote(onLockAlliance(selected.id))}
                      title={
                        selected.trust < 55
                          ? "Build Trust to 55+ before locking a Secret Alliance"
                          : "Lock Secret Alliance Pact"
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 cursor-pointer disabled:opacity-40"
                    >
                      <Handshake className="w-3.5 h-3.5" />
                      <span>
                        {selected.trust < 55 ? "Lock Pact (Trust 55+)" : "Lock Pact"}
                      </span>
                    </button>
                  )}

                  {player?.activePerks.calibrationToken && (
                    <button
                      type="button"
                      onClick={() => handleUseCalibrationToken(selected)}
                      className="inline-flex items-center gap-1 rounded-lg border border-teal-500/40 bg-teal-500/10 px-3 py-1.5 text-xs font-semibold text-teal-300 hover:bg-teal-500/20 cursor-pointer"
                    >
                      +15 Trust Token
                    </button>
                  )}

                  {player?.activePerks.sensorPeek && (
                    <button
                      type="button"
                      disabled={peekLoading}
                      onClick={() => handleUseSensorPeek(selected)}
                      className="inline-flex items-center gap-1 rounded-lg border border-teal-500/40 bg-teal-500/10 px-3 py-1.5 text-xs font-semibold text-teal-300 hover:bg-teal-500/20 cursor-pointer disabled:opacity-40"
                    >
                      <Radar className="w-3.5 h-3.5" />
                      <span>{peekLoading ? "Peeking..." : "Sensor Peek"}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto pr-1 mb-4 max-h-[360px]">
                {selected.chatHistory.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-[#0E1418] p-4 text-sm text-slate-300 space-y-2">
                    <p>
                      You pull {selected.name} aside near the driftwood fire. Test their loyalty, pitch a target for tonight&apos;s Council, or probe for hallucinations.
                    </p>
                    <p className="text-xs text-slate-400">
                      Quick prompts: “Who are you voting for tonight?”, “Want a Secret Alliance to target Vera?”, or “Tell me what you know about the island idol.”
                    </p>
                  </div>
                ) : (
                  selected.chatHistory.map((msg, i) => (
                    <div
                      key={i}
                      className={`rounded-xl p-3.5 text-sm leading-relaxed ${
                        msg.sender === "You"
                          ? "ml-8 bg-[#1F2E36] text-[#F4F1EA] border border-white/10"
                          : "mr-8 bg-[#0E1418] text-slate-200 border border-white/10"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs mb-1">
                        <span
                          className={
                            msg.sender === "You"
                              ? "text-amber-400 font-semibold"
                              : "text-teal-300 font-semibold"
                          }
                        >
                          {msg.sender}
                        </span>
                        {msg.traitObserved && (
                          <span className="text-[11px] text-slate-400">
                            Behavior: {msg.traitObserved}
                          </span>
                        )}
                      </div>
                      <p>{msg.text}</p>
                    </div>
                  ))
                )}
              </div>

              {chatError && (
                <p className="mb-3 text-xs text-rose-400" role="alert">
                  {chatError}
                </p>
              )}

              <form onSubmit={handleSendChat} className="flex gap-2.5">
                <input
                  type="text"
                  value={messageInput}
                  disabled={chatLoading}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder={`Talk strategy with ${selected.name}...`}
                  className="flex-1 rounded-xl border border-white/10 bg-[#0E1418] px-4 py-2.5 text-sm text-[#F4F1EA] placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={!messageInput.trim() || chatLoading}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  {chatLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <p className="text-sm text-slate-400">No active tribemates left.</p>
          )}
        </div>
      </div>
    </div>
  );
}
