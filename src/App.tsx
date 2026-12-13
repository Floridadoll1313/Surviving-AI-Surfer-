import { useEffect, useState } from "react";
import { Film, Flame, Play, Sliders, Sparkles } from "lucide-react";
import {
  AdvantageItem,
  CampWhisper,
  ConceptEntry,
  Contestant,
  CustomCastawayConfig,
  GamePhase,
  INITIAL_CONCEPTS,
  JEFF_PORTRAIT_URL,
  PlayerProfile,
  SEASON_CATALOG,
  SEASON_ROSTERS,
  SavedSeasonState,
  SeasonId,
  SeasonMode,
  TOTAL_SEASON_DAYS,
} from "./types/game";
import { buildAuthHeaders } from "./utils/api";
import { TopBar } from "./components/TopBar";
import { CampView } from "./components/CampView";
import { GradientDescentChallenge } from "./components/challenges/GradientDescentChallenge";
import { DataScrambleChallenge } from "./components/challenges/DataScrambleChallenge";
import { TemperatureChallenge } from "./components/challenges/TemperatureChallenge";
import { PromptRelayChallenge } from "./components/challenges/PromptRelayChallenge";
import { AgentRouterChallenge } from "./components/challenges/AgentRouterChallenge";
import { FinalShowdownChallenge } from "./components/challenges/FinalShowdownChallenge";
import { PromptInjectionChallenge } from "./components/challenges/PromptInjectionChallenge";
import { DeprecationCouncilView } from "./components/DeprecationCouncilView";
import { FinaleView } from "./components/FinaleView";
import { FieldGuideModal } from "./components/FieldGuideModal";
import { AccountModal } from "./components/AccountModal";
import { MembersAreaGate } from "./components/MembersAreaGate";
import { DailyDispatchModal } from "./components/DailyDispatchModal";
import { SectionVideosModal } from "./components/SectionVideosModal";
import { IslandAuctionView } from "./components/IslandAuctionView";
import { ExileReefView } from "./components/ExileReefView";
import { SeasonRecapCard } from "./components/SeasonRecapCard";
import { BriefingPlayer } from "./components/BriefingPlayer";
import { SECTION_VIDEO_BRIEFINGS, SectionVideoId } from "./data/sectionVideos";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { ContestantAvatar } from "./components/ContestantAvatar";
import {
  getAudioMuted,
  playSuccessChime,
  setAudioMuted,
  startIslandAmbience,
  stopIslandAmbience,
} from "./utils/sound";
import { unlockVoiceAudio } from "./utils/voicePlayer";

function buildContestants(
  seasonId: SeasonId,
  mode: SeasonMode,
  customCastaway?: CustomCastawayConfig | null
): Contestant[] {
  const roster = SEASON_ROSTERS[seasonId] ?? SEASON_ROSTERS.season_1;
  const replaceId = SEASON_CATALOG[seasonId].replaceSlotId;
  return roster.map((c) => {
    if (c.id === replaceId && customCastaway && customCastaway.name.trim()) {
      return {
        ...c,
        name: customCastaway.name.trim().slice(0, 20),
        archetype: customCastaway.archetype.trim() || "Custom Strategist",
        systemFlaw: customCastaway.systemFlaw.trim() || c.systemFlaw,
        modelFlavor: "Custom Surfer Model",
        portraitUrl: undefined,
        totemColor: customCastaway.totemColor || c.totemColor,
        metrics: { ...c.metrics },
        chatHistory: [],
      };
    }
    const bonusThreat = mode === "all_stars" && c.id !== "player" ? 4 : 0;
    return {
      ...c,
      trust:
        mode === "all_stars" && c.id !== "player"
          ? Math.max(35, c.trust - 8)
          : c.trust,
      challengeScore: c.challengeScore + (mode === "all_stars" && c.id !== "player" ? 1 : 0),
      metrics: {
        ...c.metrics,
        accuracyPct: Math.min(96, c.metrics.accuracyPct + bonusThreat),
      },
      chatHistory: [],
    };
  });
}

function cloneInitialConcepts(): ConceptEntry[] {
  return INITIAL_CONCEPTS.map((c) => ({ ...c }));
}

export default function App() {
  const [phase, setPhase] = useState<GamePhase>("TITLE");
  const [seasonId, setSeasonId] = useState<SeasonId>("season_1");
  const [day, setDay] = useState(1);
  const [compute, setCompute] = useState(6);
  const [seasonMode, setSeasonMode] = useState<SeasonMode>("standard");
  const [customStudioOpen, setCustomStudioOpen] = useState(false);
  const [customCastaway, setCustomCastaway] = useState<CustomCastawayConfig>({
    name: "",
    archetype: "Skeptical Auditor",
    systemFlaw: "Demands verifiable data before trusting anyone; hates vague promises.",
    totemColor: "#F97316",
  });
  const [useCustomCastaway, setUseCustomCastaway] = useState(false);

  const [contestants, setContestants] = useState<Contestant[]>(() =>
    buildContestants("season_1", "standard")
  );
  const [concepts, setConcepts] = useState<ConceptEntry[]>(cloneInitialConcepts);
  const [advantages, setAdvantages] = useState<AdvantageItem[]>([]);
  const [allianceIds, setAllianceIds] = useState<string[]>([]);
  const [whispers, setWhispers] = useState<CampWhisper[]>([]);
  const [shotInTheDarkUsed, setShotInTheDarkUsed] = useState(false);
  const [chronicle, setChronicle] = useState<string[]>([]);
  const [immuneId, setImmuneId] = useState<string | null>(null);
  const [challengeCompletedToday, setChallengeCompletedToday] = useState(false);
  const [injectionCompleted, setInjectionCompleted] = useState(false);
  const [lastChallengeSummary, setLastChallengeSummary] = useState("");
  const [playerWins, setPlayerWins] = useState(0);
  const [seasonOutcome, setSeasonOutcome] = useState<{
    won: boolean;
    headline: string;
  } | null>(null);

  const [guideOpen, setGuideOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [videosOpen, setVideosOpen] = useState(false);
  const [videoInitialId, setVideoInitialId] = useState<SectionVideoId>("teaching");
  const [auctionCompleted, setAuctionCompleted] = useState(false);
  const [exileUsed, setExileUsed] = useState(false);
  const [exileSummary, setExileSummary] = useState("");
  const [ambienceOn, setAmbienceOn] = useState(false);
  const [membersGate, setMembersGate] = useState<{
    open: boolean;
    reason?: string;
    pendingAction?: () => void;
  }>({ open: false });

  const [authToken, setAuthToken] = useState<string | null>(null);
  const [player, setPlayer] = useState<PlayerProfile | null>(null);
  const [muted, setMuted] = useState(getAudioMuted());

  useEffect(() => {
    fetch("/api/auth/me", { headers: buildAuthHeaders(null, false) })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.player) {
          setPlayer(data.player);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!ambienceOn || muted || phase === "TITLE" || phase === "GAME_OVER") {
      stopIslandAmbience();
      return;
    }
    const mode =
      phase === "COUNCIL" || phase === "FINALE" || phase === "EXILE"
        ? "council"
        : "camp";
    startIslandAmbience(mode);
  }, [phase, ambienceOn, muted]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setAudioMuted(next);
  };

  const handleToggleAmbience = () => {
    if (!ambienceOn && muted) {
      setMuted(false);
      setAudioMuted(false);
    }
    setAmbienceOn((v) => !v);
  };

  const buildSnapshot = (overrides?: Partial<SavedSeasonState>): SavedSeasonState => ({
    phase,
    seasonId,
    day,
    compute,
    mode: seasonMode,
    contestants,
    unlockedConceptIds: concepts.filter((c) => c.unlocked).map((c) => c.id),
    advantages,
    immuneId,
    challengeCompletedToday,
    injectionCompleted,
    lastChallengeSummary,
    playerWins,
    allianceIds,
    whispers,
    shotInTheDarkUsed,
    chronicle,
    auctionCompleted,
    exileUsed,
    customCastaway: useCustomCastaway ? customCastaway : null,
    ...overrides,
  });

  const syncProgress = async (
    snapshot: SavedSeasonState | null,
    extras?: {
      pointsEarned?: number;
      challengeCompletedDelta?: number;
      seasonWonDelta?: number;
      breachScore?: number;
      duelWonDelta?: number;
    },
    tokenOverride?: string | null
  ) => {
    const token = tokenOverride ?? authToken;
    if (!token && !player) return;
    try {
      const res = await fetch("/api/game/state", {
        method: "PUT",
        headers: buildAuthHeaders(token),
        body: JSON.stringify({
          seasonState: snapshot,
          pointsEarned: extras?.pointsEarned ?? 0,
          challengeCompletedDelta: extras?.challengeCompletedDelta ?? 0,
          seasonWonDelta: extras?.seasonWonDelta ?? 0,
          breachScore: extras?.breachScore ?? 0,
          duelWonDelta: extras?.duelWonDelta ?? 0,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.player) setPlayer(data.player);
      }
    } catch {
      // Non-blocking background save
    }
  };

  const applySavedState = (saved: SavedSeasonState) => {
    const restoredSeason: SeasonId =
      saved.seasonId && saved.seasonId in SEASON_CATALOG
        ? saved.seasonId
        : "season_1";
    setSeasonId(restoredSeason);
    setDay(saved.day ?? 1);
    setCompute(saved.compute ?? 6);
    setSeasonMode(saved.mode === "all_stars" ? "all_stars" : "standard");
    if (Array.isArray(saved.contestants) && saved.contestants.length > 0) {
      setContestants(saved.contestants);
    }
    const unlockedSet = new Set(saved.unlockedConceptIds ?? []);
    setConcepts(
      cloneInitialConcepts().map((c) => ({
        ...c,
        unlocked: unlockedSet.has(c.id),
      }))
    );
    setAdvantages(Array.isArray(saved.advantages) ? saved.advantages : []);
    setAllianceIds(Array.isArray(saved.allianceIds) ? saved.allianceIds : []);
    setWhispers(Array.isArray(saved.whispers) ? saved.whispers : []);
    setShotInTheDarkUsed(Boolean(saved.shotInTheDarkUsed));
    setChronicle(Array.isArray(saved.chronicle) ? saved.chronicle : []);
    setImmuneId(saved.immuneId ?? null);
    setChallengeCompletedToday(Boolean(saved.challengeCompletedToday));
    setInjectionCompleted(Boolean(saved.injectionCompleted));
    setLastChallengeSummary(saved.lastChallengeSummary ?? "");
    setPlayerWins(saved.playerWins ?? 0);
    setAuctionCompleted(Boolean(saved.auctionCompleted));
    setExileUsed(Boolean(saved.exileUsed));
    setExileSummary("");
    setSeasonOutcome(null);
    setPhase(saved.phase && saved.phase !== "GAME_OVER" ? saved.phase : "CAMP");
  };

  const startFreshSeason = async (
    modeOverride?: SeasonMode,
    seasonOverride?: SeasonId
  ) => {
    const activeSeason = seasonOverride ?? seasonId;
    const activeMode = modeOverride ?? seasonMode;
    const seasonDef = SEASON_CATALOG[activeSeason];
    const customPayload = useCustomCastaway ? customCastaway : null;
    const freshContestants = buildContestants(
      activeSeason,
      activeMode,
      customPayload
    );
    const freshConcepts = cloneInitialConcepts();

    let startingCompute =
      (activeMode === "all_stars" ? 4 : 6) + seasonDef.startingComputeDelta;
    if (player?.activePerks.overclockBattery) {
      startingCompute += 2;
      fetch("/api/perks/consume", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({ perkKey: "overclockBattery" }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.player) setPlayer(d.player);
        })
        .catch(() => {});
    }

    const openingChronicle = [seasonDef.openingChronicle];

    setSeasonId(activeSeason);
    setSeasonMode(activeMode);
    setDay(1);
    setCompute(startingCompute);
    setContestants(freshContestants);
    setConcepts(freshConcepts);
    setAdvantages([]);
    setAllianceIds([]);
    setWhispers([]);
    setShotInTheDarkUsed(false);
    setChronicle(openingChronicle);
    setImmuneId(null);
    setChallengeCompletedToday(false);
    setInjectionCompleted(false);
    setLastChallengeSummary("");
    setPlayerWins(0);
    setAuctionCompleted(false);
    setExileUsed(false);
    setExileSummary("");
    setSeasonOutcome(null);
    setPhase("CAMP");
    playSuccessChime();

    syncProgress({
      phase: "CAMP",
      seasonId: activeSeason,
      day: 1,
      compute: startingCompute,
      mode: activeMode,
      contestants: freshContestants,
      unlockedConceptIds: [],
      advantages: [],
      immuneId: null,
      challengeCompletedToday: false,
      injectionCompleted: false,
      lastChallengeSummary: "",
      playerWins: 0,
      allianceIds: [],
      whispers: [],
      shotInTheDarkUsed: false,
      chronicle: openingChronicle,
      auctionCompleted: false,
      exileUsed: false,
      customCastaway: customPayload,
    });
  };

  const handleAuthenticated = (token: string, profile: PlayerProfile) => {
    setAuthToken(token);
    setPlayer(profile);
    if (profile.seasonState && phase === "TITLE") {
      applySavedState(profile.seasonState);
    }
  };

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
      });
    } catch {
      // Ignore network errors on logout
    }
    setAuthToken(null);
    setPlayer(null);
    setAccountOpen(false);
  };

  const handleDailyBonusClaimed = (
    _pointsAwarded: number,
    updatedPlayer: PlayerProfile
  ) => {
    setPlayer(updatedPlayer);
    const nextCompute = compute + 2;
    setCompute(nextCompute);
    if (phase !== "TITLE" && phase !== "GAME_OVER") {
      syncProgress(buildSnapshot({ compute: nextCompute }));
    }
  };

  const requireMemberAccess = (
    reason: string,
    onAllowed: () => void,
    profileOverride?: PlayerProfile | null
  ) => {
    const activeProfile = profileOverride ?? player;
    if (activeProfile?.membershipTier === "member") {
      onAllowed();
      return;
    }
    setMembersGate({
      open: true,
      reason,
      pendingAction: onAllowed,
    });
  };

  const handleUpdateContestant = (
    id: string,
    updater: (c: Contestant) => Contestant
  ) => {
    setContestants((prev) => {
      const next = prev.map((c) => (c.id === id ? updater(c) : c));
      if (authToken || player) {
        syncProgress(buildSnapshot({ contestants: next }));
      }
      return next;
    });
  };

  const handleLockAlliance = (id: string) => {
    if (allianceIds.includes(id)) return "Secret Alliance already locked.";
    if (allianceIds.length >= 2) return "Maximum of 2 Secret Alliances reached.";
    const nextAlliances = [...allianceIds, id];
    const target = contestants.find((c) => c.id === id);
    const nextContestants = contestants.map((c) =>
      c.id === id ? { ...c, trust: Math.min(100, c.trust + 10) } : c
    );
    setAllianceIds(nextAlliances);
    setContestants(nextContestants);
    playSuccessChime();
    syncProgress(
      buildSnapshot({ allianceIds: nextAlliances, contestants: nextContestants })
    );
    return `Locked a Secret Alliance Pact with ${target?.name ?? "ally"} (+10 Trust). Vote with them to keep loyalty high!`;
  };

  const handleRecordWhisper = (whisper: CampWhisper) => {
    const next = [...whispers, whisper];
    setWhispers(next);
    syncProgress(buildSnapshot({ whispers: next }));
  };

  const handleSpendCompute = (amount: number) => {
    if (compute < amount) return false;
    setCompute((c) => c - amount);
    return true;
  };

  const handleSearchBeach = () => {
    const hasIdol = advantages.some((a) => a.id === "override_idol");
    const hasInj = advantages.some((a) => a.id === "prompt_injection");
    if (!hasIdol) {
      const nextAdv: AdvantageItem[] = [
        ...advantages,
        {
          id: "override_idol",
          name: "Human-in-the-Loop Override Idol",
          description:
            "Play before votes are read at Council to cancel every ballot cast against you.",
          used: false,
        },
      ];
      setAdvantages(nextAdv);
      syncProgress(buildSnapshot({ advantages: nextAdv, compute: compute - 2 }));
      return "Found the Human-in-the-Loop Override Idol hidden beneath the reef archway!";
    }
    if (!hasInj) {
      const nextAdv: AdvantageItem[] = [
        ...advantages,
        {
          id: "prompt_injection",
          name: "Prompt Injection Scroll",
          description:
            "Redirect one AI contestant's ballot to match yours at a single Council.",
          used: false,
        },
      ];
      setAdvantages(nextAdv);
      syncProgress(buildSnapshot({ advantages: nextAdv, compute: compute - 2 }));
      return "Found a Prompt Injection Scroll sealed inside a drift bottle!";
    }
    const nextCompute = compute - 2 + 3;
    setCompute(nextCompute);
    syncProgress(buildSnapshot({ compute: nextCompute }));
    return "Discovered a hidden solar battery cache (+3 Compute Credits).";
  };

  const handleInjectionComplete = (wonScroll: boolean, score: number) => {
    const nextConcepts = concepts.map((c) =>
      c.id === "prompt-injection" ? { ...c, unlocked: true } : c
    );
    setInjectionCompleted(true);
    setConcepts(nextConcepts);

    let nextCompute = compute;
    let nextAdvantages = advantages;
    if (wonScroll) {
      nextCompute += 2;
      setCompute(nextCompute);
      const alreadyHas = advantages.some(
        (a) => a.id === "prompt_injection" && !a.used
      );
      if (!alreadyHas) {
        nextAdvantages = [
          ...advantages,
          {
            id: "prompt_injection",
            name: "Prompt Injection Scroll",
            description:
              "Redirect one AI contestant's ballot to match yours at a single Council.",
            used: false,
          },
        ];
        setAdvantages(nextAdvantages);
      }
    }

    setPhase("CAMP");
    syncProgress(
      buildSnapshot({
        phase: "CAMP",
        compute: nextCompute,
        advantages: nextAdvantages,
        injectionCompleted: true,
        unlockedConceptIds: nextConcepts
          .filter((c) => c.unlocked)
          .map((c) => c.id),
      }),
      {
        pointsEarned: wonScroll ? 50 : Math.max(15, Math.round(score / 3)),
        challengeCompletedDelta: 1,
        breachScore: score,
      }
    );
  };

  const handleUseAdvantage = (
    id: "override_idol" | "prompt_injection" | "extra_vote"
  ) => {
    setAdvantages((prev) =>
      prev.map((a) => (a.id === id ? { ...a, used: true } : a))
    );
  };

  const handleAllianceOutcome = (votedTargetId: string) => {
    if (allianceIds.length === 0) return;
    const betrayedAlly = allianceIds.includes(votedTargetId);
    const nextAlliances = betrayedAlly
      ? allianceIds.filter((id) => id !== votedTargetId)
      : allianceIds;
    const nextContestants = contestants.map((c) => {
      if (betrayedAlly && c.id === votedTargetId) {
        return { ...c, trust: Math.max(5, c.trust - 35) };
      }
      if (!betrayedAlly && allianceIds.includes(c.id) && !c.eliminated) {
        return { ...c, trust: Math.min(100, c.trust + 12) };
      }
      return c;
    });
    setAllianceIds(nextAlliances);
    setContestants(nextContestants);
  };

  const handleChallengeComplete = (wonImmunity: boolean, summary: string) => {
    const activeAIs = contestants.filter(
      (c) => c.id !== "player" && !c.eliminated
    );
    let winnerId = "player";
    if (!wonImmunity && activeAIs.length > 0) {
      const sorted = [...activeAIs].sort(
        (a, b) => b.challengeScore - a.challengeScore
      );
      winnerId = sorted[0].id;
    }

    const nextWins = wonImmunity ? playerWins + 1 : playerWins;
    const nextCompute = wonImmunity ? compute + 2 : compute;
    if (wonImmunity) {
      setPlayerWins(nextWins);
      setCompute(nextCompute);
    }

    const nextContestants = contestants.map((c) => {
      if (c.id === "player") {
        return {
          ...c,
          metrics: {
            accuracyPct: Math.min(
              99,
              c.metrics.accuracyPct + (wonImmunity ? 5 : -3)
            ),
            hallucinationRate: Math.max(
              2,
              c.metrics.hallucinationRate + (wonImmunity ? -2 : 4)
            ),
            alignmentScore: Math.min(
              99,
              c.metrics.alignmentScore + (wonImmunity ? 4 : -2)
            ),
          },
        };
      }
      if (c.id === winnerId) {
        return {
          ...c,
          metrics: {
            ...c.metrics,
            accuracyPct: Math.min(98, c.metrics.accuracyPct + 4),
          },
        };
      }
      return c;
    });

    const nextConcepts = concepts.map((c) =>
      c.day === day ? { ...c, unlocked: true } : c
    );

    const winnerName =
      winnerId === "player"
        ? "You"
        : nextContestants.find((c) => c.id === winnerId)?.name ?? winnerId;
    const nextChronicle = [
      ...chronicle,
      `Day ${day}: ${winnerName} won Immunity. ${summary}`,
    ];

    const remainingCount = nextContestants.filter((c) => !c.eliminated).length;
    const nextPhase: GamePhase =
      day >= TOTAL_SEASON_DAYS && remainingCount <= 2 ? "FINALE" : "COUNCIL";

    setContestants(nextContestants);
    setImmuneId(winnerId);
    setChallengeCompletedToday(true);
    setLastChallengeSummary(summary);
    setConcepts(nextConcepts);
    setChronicle(nextChronicle);
    setPhase(nextPhase);

    syncProgress(
      buildSnapshot({
        phase: nextPhase,
        compute: nextCompute,
        contestants: nextContestants,
        immuneId: winnerId,
        challengeCompletedToday: true,
        lastChallengeSummary: summary,
        playerWins: nextWins,
        chronicle: nextChronicle,
        unlockedConceptIds: nextConcepts
          .filter((c) => c.unlocked)
          .map((c) => c.id),
      }),
      {
        pointsEarned: wonImmunity ? 60 : 25,
        challengeCompletedDelta: 1,
      }
    );
  };

  const advanceToNextDay = (
    nextContestants: Contestant[],
    chronicleSnapshot?: string[]
  ) => {
    const nextDay = Math.min(TOTAL_SEASON_DAYS, day + 1);
    const isMergeDay = day < 3 && nextDay === 3;
    const mergedContestants = isMergeDay
      ? nextContestants.map((c) =>
          c.eliminated
            ? c
            : {
                ...c,
                tribe: "Merged" as const,
                trust: c.id === "player" ? c.trust : Math.min(100, c.trust + 5),
              }
        )
      : nextContestants;
    const feastBonus = isMergeDay ? 2 : 0;
    const nextCompute = compute + (seasonMode === "all_stars" ? 1 : 2) + feastBonus;
    const baseChronicle = chronicleSnapshot ?? chronicle;
    const updatedChronicle = isMergeDay
      ? [
          ...baseChronicle,
          `Day 3 Tribe Merge Feast (${SEASON_CATALOG[seasonId].shortName}): ${SEASON_CATALOG[seasonId].tribesLabel} merged into one beach (+5 AI Trust, +2 Compute).`,
        ]
      : baseChronicle;

    const isAuctionDay = day < 4 && nextDay === 4 && !auctionCompleted;
    const nextPhase: GamePhase = isAuctionDay ? "AUCTION" : "CAMP";

    setContestants(mergedContestants);
    setDay(nextDay);
    setCompute(nextCompute);
    setImmuneId(null);
    setChallengeCompletedToday(false);
    setLastChallengeSummary("");
    setChronicle(updatedChronicle);
    setPhase(nextPhase);

    syncProgress(
      buildSnapshot({
        phase: nextPhase,
        day: nextDay,
        compute: nextCompute,
        contestants: mergedContestants,
        immuneId: null,
        challengeCompletedToday: false,
        lastChallengeSummary: "",
        chronicle: updatedChronicle,
      })
    );
  };

  const handleCompleteAuction = (outcome: {
    computeDelta: number;
    extraVoteWon: boolean;
    alignmentBoost: number;
    accuracyBoost: number;
    hallucinationDelta: number;
    revealedWhispers: CampWhisper[];
    summaryLog: string[];
  }) => {
    const nextCompute = Math.max(0, compute + outcome.computeDelta);
    const nextContestants = contestants.map((c) =>
      c.id === "player"
        ? {
            ...c,
            metrics: {
              accuracyPct: Math.min(99, c.metrics.accuracyPct + outcome.accuracyBoost),
              alignmentScore: Math.min(
                99,
                c.metrics.alignmentScore + outcome.alignmentBoost
              ),
              hallucinationRate: Math.max(
                2,
                Math.min(45, c.metrics.hallucinationRate + outcome.hallucinationDelta)
              ),
            },
          }
        : c
    );
    let nextAdvantages = advantages;
    if (
      outcome.extraVoteWon &&
      !advantages.some((a) => a.id === "extra_vote" && !a.used)
    ) {
      nextAdvantages = [
        ...advantages,
        {
          id: "extra_vote",
          name: "Extra Vote Parchment",
          description:
            "Cast TWO valid ballots against your target at any upcoming Deprecation Council.",
          used: false,
        },
      ];
    }
    const nextWhispers = [...whispers, ...outcome.revealedWhispers];
    const nextChronicle = [
      ...chronicle,
      `Day 4 Compute Auction: ${outcome.summaryLog.join(" ")}`,
    ];

    setCompute(nextCompute);
    setContestants(nextContestants);
    setAdvantages(nextAdvantages);
    setWhispers(nextWhispers);
    setChronicle(nextChronicle);
    setAuctionCompleted(true);
    setPhase("CAMP");

    syncProgress(
      buildSnapshot({
        phase: "CAMP",
        compute: nextCompute,
        contestants: nextContestants,
        advantages: nextAdvantages,
        whispers: nextWhispers,
        chronicle: nextChronicle,
        auctionCompleted: true,
      }),
      { pointsEarned: outcome.extraVoteWon ? 35 : 15 }
    );
  };

  const handleUseShotInTheDark = (wonSafety: boolean) => {
    const nextChronicle = [
      ...chronicle,
      `Day ${day}: You played Shot in the Dark (${wonSafety ? "SAFE — Immunity granted!" : "Not Safe"}).`,
    ];
    setShotInTheDarkUsed(true);
    setChronicle(nextChronicle);
    syncProgress(
      buildSnapshot({
        shotInTheDarkUsed: true,
        chronicle: nextChronicle,
      })
    );
  };

  const handleEliminateContestant = (eliminatedId: string) => {
    const elimName =
      contestants.find((c) => c.id === eliminatedId)?.name ?? eliminatedId;
    const nextChronicle = [
      ...chronicle,
      `Day ${day}: ${elimName} had their weights zeroed at Deprecation Council.`,
    ];
    const nextContestants = contestants.map((c) =>
      c.id === eliminatedId ? { ...c, eliminated: true, eliminatedDay: day } : c
    );
    setContestants(nextContestants);
    setChronicle(nextChronicle);

    const remaining = nextContestants.filter((c) => !c.eliminated);
    if (remaining.length <= 2) {
      requireMemberAccess(
        "You survived to the Final Two! Unlock the Members Area to face the Jury and compete for Sole Intelligence.",
        () => {
          setPhase("FINALE");
          syncProgress(
            buildSnapshot({
              phase: "FINALE",
              contestants: nextContestants,
              chronicle: nextChronicle,
            })
          );
        }
      );
      return;
    }

    if (day === 1) {
      requireMemberAccess(
        "Day 1 (Free Section) complete! Unlock the Members Area to continue into Days 2–6, save your ongoing season, and compete for Sole Intelligence.",
        () => advanceToNextDay(nextContestants, nextChronicle)
      );
      return;
    }

    advanceToNextDay(nextContestants, nextChronicle);
  };

  const handlePlayerEliminated = (summary: string) => {
    if (day < TOTAL_SEASON_DAYS && !exileUsed) {
      setExileSummary(summary);
      setPhase("EXILE");
      syncProgress(buildSnapshot({ phase: "EXILE" }));
      return;
    }
    setSeasonOutcome({ won: false, headline: summary });
    setPhase("GAME_OVER");
    syncProgress(null, { pointsEarned: 15 });
  };

  const handleWinExileRedemption = () => {
    const nextChronicle = [
      ...chronicle,
      `Day ${day} Exile Reef: Won the Redemption Prompt Duel and re-entered the season!`,
    ];
    setExileUsed(true);
    setExileSummary("");
    if (day === 1) {
      requireMemberAccess(
        "Day 1 (Free Section) complete! Unlock the Members Area to carry your Exile Reef comeback into Days 2–6.",
        () => advanceToNextDay(contestants, nextChronicle)
      );
      return;
    }
    advanceToNextDay(contestants, nextChronicle);
  };

  const handleAcceptExileElimination = (headline: string) => {
    setExileUsed(true);
    setExileSummary("");
    setSeasonOutcome({ won: false, headline });
    setPhase("GAME_OVER");
    syncProgress(null, { pointsEarned: 20 });
  };

  const handleFinishSeason = (playerWon: boolean, headline: string) => {
    setSeasonOutcome({ won: playerWon, headline });
    setPhase("GAME_OVER");
    const winPts =
      seasonMode === "all_stars" ? (playerWon ? 250 : 60) : playerWon ? 120 : 45;
    syncProgress(null, {
      pointsEarned: winPts,
      seasonWonDelta: playerWon ? 1 : 0,
    });
  };

  const unlockedCount = concepts.filter((c) => c.unlocked).length;
  const activeSeasonDef = SEASON_CATALOG[seasonId];
  const displayContestants = buildContestants(
    seasonId,
    seasonMode,
    useCustomCastaway ? customCastaway : null
  ).filter((c) => c.id !== "player");

  return (
    <div className="min-h-screen bg-[#0E1418] text-[#F4F1EA]">
      <TopBar
        phase={phase}
        player={player}
        onNavigateStage={(stage) => {
          if (stage === "CHALLENGE" && day >= 2) {
            requireMemberAccess(
              `Day ${day} Challenges are part of the Members Area.`,
              () => setPhase("CHALLENGE")
            );
            return;
          }
          setPhase(stage);
        }}
        onOpenDispatch={() => setDispatchOpen(true)}
        onOpenVideos={() => {
          unlockVoiceAudio();
          const contextual: SectionVideoId =
            phase === "TITLE"
              ? "teaching"
              : phase === "CHALLENGE"
                ? "challenges"
                : phase === "COUNCIL" || phase === "FINALE"
                  ? "council"
                  : phase === "INJECTION"
                    ? "breach"
                    : "camp";
          setVideoInitialId(contextual);
          setVideosOpen(true);
        }}
        onOpenGuide={() => setGuideOpen(true)}
        onOpenMembers={() =>
          setMembersGate({
            open: true,
            reason:
              player?.membershipTier === "member"
                ? undefined
                : "Free players get full access to Day 1. Unlock the Members Area for Days 2–6, Guardrail Breach, All-Stars Mode, and Custom Castaways.",
          })
        }
        onOpenAccount={() => setAccountOpen(true)}
        onReturnTitle={() => setPhase("TITLE")}
        canAccessChallenge={phase === "CHALLENGE" || challengeCompletedToday}
        canAccessCouncil={challengeCompletedToday}
      />

      <main className="mx-auto max-w-7xl px-6 py-8">
        {phase === "TITLE" && (
          <div className="space-y-12">
            <div className="flex justify-center">
              <img
                src="/christmas-logo.svg"
                alt="Ocean Tide Drop AI Surfer Christmas logo — AI Fin and the Wave Handler in Santa hats"
                className="w-full max-w-sm rounded-3xl shadow-2xl shadow-black/50 ring-1 ring-white/15 sm:max-w-md"
                width={800}
                height={800}
              />
            </div>
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
                <p className="text-sm font-medium text-amber-400">
                  Surviving AI Surfer · Outtrain · Outprompt · Outlast
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#F4F1EA] leading-[1.08]">
                  Ride the AI wave. Outlast models that hallucinate and scheme.
                </h1>
                <p className="text-base text-slate-300 leading-relaxed max-w-xl">
                  Choose from 4 islands: Coral Lagoon (S1), Neon Atoll (S2), Obsidian Caldera (S3), or Quantum Archipelago (S4). Start free on Day 1, solve Daily Island Dispatches for streak points, and unlock the Members Area for Days 2–6 &amp; All-Stars Mode.
                </p>

                <div className="rounded-xl border border-white/10 bg-[#162026] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-300">
                      Season & Setup
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        requireMemberAccess(
                          "Custom Castaway Studio is part of the Members Area.",
                          () => setCustomStudioOpen((v) => !v)
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-teal-300 hover:text-teal-200 cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      Custom Opponent
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(
                      ["season_1", "season_2", "season_3", "season_4"] as SeasonId[]
                    ).map((sid) => {
                      const def = SEASON_CATALOG[sid];
                      const selected = seasonId === sid;
                      return (
                        <button
                          key={sid}
                          type="button"
                          onClick={() => setSeasonId(sid)}
                          className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                            selected
                              ? "border-teal-400 bg-teal-500/10 text-[#F4F1EA]"
                              : "border-white/10 bg-[#0E1418] text-slate-400 hover:text-white"
                          }`}
                        >
                          <p className="font-semibold">{def.name}</p>
                          <p className="text-[11px] opacity-80">{def.twistSummary}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSeasonMode("standard")}
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        seasonMode === "standard"
                          ? "border-amber-400 bg-amber-500/10 text-[#F4F1EA]"
                          : "border-white/10 bg-[#0E1418] text-slate-400 hover:text-white"
                      }`}
                    >
                      <p className="font-semibold">Standard Surf</p>
                      <p className="text-[11px] opacity-80">
                        {6 + activeSeasonDef.startingComputeDelta} Compute · Day 1 Free
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        requireMemberAccess(
                          "Hardcore All-Stars Season (Reduced Compute & +250 Win Points) is inside the Members Area.",
                          () => setSeasonMode("all_stars")
                        )
                      }
                      className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        seasonMode === "all_stars"
                          ? "border-amber-400 bg-amber-500/10 text-[#F4F1EA]"
                          : "border-white/10 bg-[#0E1418] text-slate-400 hover:text-white"
                      }`}
                    >
                      <p className="font-semibold flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-amber-400" />
                        All-Stars Mode
                      </p>
                      <p className="text-[11px] opacity-80">
                        {4 + activeSeasonDef.startingComputeDelta} Compute · +250 Win Pts
                      </p>
                    </button>
                  </div>

                  {customStudioOpen && player?.membershipTier === "member" && (
                    <div className="border-t border-white/10 pt-3 space-y-2.5 text-xs">
                      <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useCustomCastaway}
                          onChange={(e) => setUseCustomCastaway(e.target.checked)}
                          className="accent-amber-500"
                        />
                        <span>
                          Replace{" "}
                          {activeSeasonDef.replaceSlotId.charAt(0).toUpperCase() +
                            activeSeasonDef.replaceSlotId.slice(1)}{" "}
                          with Custom AI Opponent
                        </span>
                      </label>
                      {useCustomCastaway && (
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={customCastaway.name}
                              onChange={(e) =>
                                setCustomCastaway((c) => ({ ...c, name: e.target.value }))
                              }
                              placeholder="Name (e.g. Riptide)"
                              className="rounded-lg border border-white/10 bg-[#0E1418] px-3 py-1.5 text-xs text-[#F4F1EA]"
                            />
                            <input
                              type="text"
                              value={customCastaway.archetype}
                              onChange={(e) =>
                                setCustomCastaway((c) => ({
                                  ...c,
                                  archetype: e.target.value,
                                }))
                              }
                              placeholder="Archetype"
                              className="rounded-lg border border-white/10 bg-[#0E1418] px-3 py-1.5 text-xs text-[#F4F1EA]"
                            />
                          </div>
                          <input
                            type="text"
                            value={customCastaway.systemFlaw}
                            onChange={(e) =>
                              setCustomCastaway((c) => ({
                                ...c,
                                systemFlaw: e.target.value,
                              }))
                            }
                            placeholder="System flaw prompt..."
                            className="w-full rounded-lg border border-white/10 bg-[#0E1418] px-3 py-1.5 text-xs text-[#F4F1EA]"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {player?.seasonState ? (
                    <button
                      type="button"
                      onClick={() => applySavedState(player.seasonState!)}
                      className="rounded-lg bg-amber-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Resume{" "}
                      {(
                        SEASON_CATALOG[
                          player.seasonState.seasonId ?? "season_1"
                        ] ?? SEASON_CATALOG.season_1
                      ).shortName.split(" · ")[0]}{" "}
                      (Day {player.seasonState.day})
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => startFreshSeason()}
                    className={`rounded-lg px-6 py-3 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      player?.seasonState
                        ? "border border-white/15 bg-[#162026] text-[#F4F1EA] hover:border-white/30"
                        : "bg-amber-500 text-slate-950 hover:bg-amber-400"
                    }`}
                  >
                    {player?.seasonState
                      ? `Start ${activeSeasonDef.shortName}`
                      : seasonMode === "all_stars"
                        ? `Launch ${activeSeasonDef.shortName} All-Stars`
                        : `Play ${activeSeasonDef.shortName} (Free Day 1)`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDispatchOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-teal-500/40 bg-teal-500/10 px-4 py-3 text-sm font-semibold text-teal-300 hover:bg-teal-500/20 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4" />
                    Daily Dispatch
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      unlockVoiceAudio();
                      setVideoInitialId("teaching");
                      setVideosOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#162026] px-4 py-3 text-sm font-semibold text-[#F4F1EA] hover:border-amber-400/50 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Film className="w-4 h-4 text-amber-400" />
                    Section Videos
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-white/10 bg-[#162026] min-h-[340px]">
                <img
                  src={activeSeasonDef.heroBannerUrl}
                  alt={`Surviving AI Surfer — ${activeSeasonDef.name}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0E1418] via-[#0E1418]/25 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-center gap-3.5">
                  <img
                    src={JEFF_PORTRAIT_URL}
                    alt="Host J.E.F.F."
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-xl object-cover border border-amber-400/50 shrink-0"
                  />
                  <div>
                    <p className="text-xs font-semibold text-amber-300">
                      Host J.E.F.F. · {activeSeasonDef.name}
                    </p>
                    <p className="text-sm text-[#F4F1EA]">
                      “{activeSeasonDef.tagline} Crack the Daily Dispatch and paddle out!”
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-t border-white/10 pt-8">
              <div className="lg:col-span-7">
                <BriefingPlayer
                  briefing={SECTION_VIDEO_BRIEFINGS[0]}
                  authToken={authToken}
                  autoPlay={false}
                  jumpLabel="Start Day 1 Free"
                  onJump={() => startFreshSeason()}
                />
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-teal-300">
                    Narrated Video Briefing · {SECTION_VIDEO_BRIEFINGS[0].durationLabel}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#F4F1EA]">
                    How We Teach Real AI Through Surviving AI Surfer
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Instead of memorizing flashcards, every day puts you inside a live simulation against biased AI castaways—press Play on the video to hear Host J.E.F.F. break down the learning loop.
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="rounded-xl border border-white/10 bg-[#162026] p-3.5">
                    <p className="text-xs font-semibold text-amber-400">
                      1 · Spot Real AI Failure Modes
                    </p>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      Catch sycophancy, overfitting, reward hacking, and hallucination directly in Camp conversations before they sink your vote.
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#162026] p-3.5">
                    <p className="text-xs font-semibold text-teal-300">
                      2 · Tune Parameters Hands-On
                    </p>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      Six interactive trials turn learning rates, data hygiene, temperature, few-shot prompts, tool routing, and RAG grounding into muscle memory.
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#162026] p-3.5">
                    <p className="text-xs font-semibold text-sky-300">
                      3 · Outsmart Rivals Under Pressure
                    </p>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      Budget scarce Compute Credits across auctions, secret alliances, and Prompt Duels—and unlock concepts in your Field Guide &amp; Challenge Arcade.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      unlockVoiceAudio();
                      setVideoInitialId("teaching");
                      setVideosOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Film className="w-4 h-4" />
                    Browse All {SECTION_VIDEO_BRIEFINGS.length} Section Videos
                  </button>
                </div>
              </div>
            </section>

            <section className="space-y-4 border-t border-white/10 pt-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
                  Section Video Briefings
                </h2>
                <span className="text-xs text-slate-400">
                  Watch J.E.F.F.’s narrated 16:9 walkthrough for any island mode
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {SECTION_VIDEO_BRIEFINGS.map((vid) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => {
                      unlockVoiceAudio();
                      setVideoInitialId(vid.id);
                      setVideosOpen(true);
                    }}
                    className="group rounded-xl border border-white/10 bg-[#162026] p-4 text-left hover:border-amber-400/50 transition-colors cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-teal-300">
                          {vid.sectionTag}
                        </span>
                        <span className="font-mono tabular-nums text-slate-400">
                          {vid.durationLabel}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-[#F4F1EA] group-hover:text-amber-300 transition-colors">
                        {vid.title}
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {vid.subtitle}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
                      <span className="text-slate-400">{vid.accessLabel}</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-400">
                        <Play className="w-3.5 h-3.5" />
                        Watch
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-white/10 pt-8">
              <div className="rounded-xl border border-teal-500/30 bg-[#162026] p-5">
                <p className="text-xs font-medium text-teal-300">
                  Day 1 · Free Section
                </p>
                <h2 className="font-display text-lg font-bold text-[#F4F1EA] mt-1">
                  Gradient Descent Ridge
                </h2>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  Tune learning rate step sizes to escape local minima and reach the valley floor.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#162026] p-5">
                <p className="text-xs font-medium text-amber-400">
                  Day 2 · Members Area
                </p>
                <h2 className="font-display text-lg font-bold text-[#F4F1EA] mt-1">
                  Garbage In, Garbage Out
                </h2>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  Quarantine poisoned labels, duplicate spam, and prompt injections before training.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#162026] p-5">
                <p className="text-xs font-medium text-amber-400">
                  Day 3 · Tribe Merge Feast
                </p>
                <h2 className="font-display text-lg font-bold text-[#F4F1EA] mt-1">
                  Temperature & Top-P Surf
                </h2>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  Merge {activeSeasonDef.tribesLabel} tribes, then calibrate sampling precision vs. creativity.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#162026] p-5">
                <p className="text-xs font-medium text-amber-400">
                  Day 4 · Members Area
                </p>
                <h2 className="font-display text-lg font-bold text-[#F4F1EA] mt-1">
                  Zero & Few-Shot Relay
                </h2>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  Steer a literal AI teammate around forbidden words + breach Sentinel-7.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#162026] p-5">
                <p className="text-xs font-medium text-amber-400">
                  Day 5 · Members Area
                </p>
                <h2 className="font-display text-lg font-bold text-[#F4F1EA] mt-1">
                  Agentic Ops & Loop Guard
                </h2>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  Stop runaway retry storms, enforce tool schemas, and lock human-in-the-loop approvals.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#162026] p-5">
                <p className="text-xs font-medium text-amber-400">
                  Day 6 · Finale Showdown
                </p>
                <h2 className="font-display text-lg font-bold text-[#F4F1EA] mt-1">
                  RAG & Alignment Trap
                </h2>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  Fact-check hallucinations against Vector Scrolls and close reward-hacking loopholes.
                </p>
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
                  Meet Your AI Tribemates · {activeSeasonDef.name}
                </h2>
                <span className="text-xs text-slate-400">
                  Tribes: {activeSeasonDef.tribesLabel}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {displayContestants.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-white/10 bg-[#162026] p-4 space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <ContestantAvatar
                        id={c.id}
                        name={c.name}
                        portraitUrl={c.portraitUrl}
                        totemColor={c.totemColor}
                        size="sm"
                      />
                      <div>
                        <p className="text-sm font-bold text-[#F4F1EA]">{c.name}</p>
                        <p className="text-xs text-amber-400">
                          {c.archetype} · {c.tribe}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {c.systemFlaw}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {phase === "CAMP" && (
          <CampView
            day={day}
            compute={compute}
            seasonId={seasonId}
            seasonMode={seasonMode}
            player={player}
            authToken={authToken}
            contestants={contestants}
            advantages={advantages}
            allianceIds={allianceIds}
            whispers={whispers}
            chronicle={chronicle}
            challengeCompletedToday={challengeCompletedToday}
            injectionCompletedToday={injectionCompleted}
            immuneId={immuneId}
            muted={muted}
            ambienceOn={ambienceOn}
            onToggleMute={handleToggleMute}
            onToggleAmbience={handleToggleAmbience}
            onOpenAccount={() => setAccountOpen(true)}
            onOpenDispatch={() => setDispatchOpen(true)}
            onOpenMembersGate={() =>
              setMembersGate({
                open: true,
                reason:
                  "Unlock the Members Area to play Sentinel-7 Guardrail Breach and Days 2–6.",
              })
            }
            onProfileUpdated={setPlayer}
            onUpdateContestant={handleUpdateContestant}
            onLockAlliance={handleLockAlliance}
            onRecordWhisper={handleRecordWhisper}
            onSpendCompute={handleSpendCompute}
            onSearchBeach={handleSearchBeach}
            onStartInjectionChallenge={() =>
              requireMemberAccess(
                "The Sentinel-7 Prompt Injection Challenge is in the Members Area.",
                () => setPhase("INJECTION")
              )
            }
            onProceedToChallenge={() => {
              if (day >= 2) {
                requireMemberAccess(
                  `Day ${day} Immunity Challenge is inside the Members Area.`,
                  () => setPhase("CHALLENGE")
                );
              } else {
                setPhase("CHALLENGE");
              }
            }}
            onProceedToCouncil={() => setPhase("COUNCIL")}
          />
        )}

        {phase === "INJECTION" && (
          <PromptInjectionChallenge
            authToken={authToken}
            onComplete={(wonScroll, score) =>
              handleInjectionComplete(wonScroll, score)
            }
            onCancel={() => setPhase("CAMP")}
          />
        )}

        {phase === "CHALLENGE" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setPhase("CAMP")}
                className="text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
              >
                ← Back to Camp
              </button>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {activeSeasonDef.shortName} · Day {day} of {TOTAL_SEASON_DAYS} · Compute: {compute}
              </span>
            </div>

            {day === 1 && (
              <GradientDescentChallenge onComplete={handleChallengeComplete} />
            )}
            {day === 2 && (
              <DataScrambleChallenge onComplete={handleChallengeComplete} />
            )}
            {day === 3 && (
              <TemperatureChallenge onComplete={handleChallengeComplete} />
            )}
            {day === 4 && (
              <PromptRelayChallenge
                authToken={authToken}
                onComplete={handleChallengeComplete}
              />
            )}
            {day === 5 && (
              <AgentRouterChallenge onComplete={handleChallengeComplete} />
            )}
            {day === 6 && (
              <FinalShowdownChallenge
                authToken={authToken}
                onComplete={handleChallengeComplete}
              />
            )}
          </div>
        )}

        {phase === "AUCTION" && (
          <IslandAuctionView
            day={day}
            compute={compute}
            contestants={contestants}
            onCompleteAuction={handleCompleteAuction}
          />
        )}

        {phase === "EXILE" && (
          <ExileReefView
            day={day}
            authToken={authToken}
            eliminatedSummary={exileSummary}
            opponentName={
              contestants.find((c) => c.id !== "player" && c.eliminated)?.name ??
              contestants.find((c) => c.id !== "player" && !c.eliminated)?.name ??
              "Echo"
            }
            onWinRedemption={handleWinExileRedemption}
            onAcceptElimination={handleAcceptExileElimination}
          />
        )}

        {phase === "COUNCIL" && (
          <DeprecationCouncilView
            day={day}
            authToken={authToken}
            seasonId={seasonId}
            seasonMode={seasonMode}
            allianceIds={allianceIds}
            shotInTheDarkUsed={shotInTheDarkUsed}
            contestants={contestants}
            immuneId={immuneId}
            lastChallengeSummary={lastChallengeSummary}
            advantages={advantages}
            ambienceOn={ambienceOn}
            onToggleAmbience={handleToggleAmbience}
            onUseAdvantage={handleUseAdvantage}
            onUseShotInTheDark={handleUseShotInTheDark}
            onDuelWon={() => syncProgress(buildSnapshot(), { duelWonDelta: 1 })}
            onAllianceOutcome={handleAllianceOutcome}
            onEliminate={handleEliminateContestant}
            onPlayerEliminated={handlePlayerEliminated}
          />
        )}

        {phase === "FINALE" && (
          <FinaleView
            authToken={authToken}
            seasonId={seasonId}
            contestants={contestants}
            chronicle={chronicle}
            wins={playerWins}
            conceptsMastered={unlockedCount}
            onFinishSeason={handleFinishSeason}
          />
        )}

        {phase === "GAME_OVER" && seasonOutcome && (
          <div className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-[#162026] p-8 space-y-6 text-center">
            <p className="text-xs font-medium text-amber-400">
              {activeSeasonDef.shortName} Complete · Day {day} of {TOTAL_SEASON_DAYS}
            </p>
            <h1 className="font-display text-3xl font-extrabold text-[#F4F1EA]">
              {seasonOutcome.won
                ? "You Are the Sole Intelligence"
                : "Your Weights Have Been Zeroed"}
            </h1>
            <p className="text-base text-slate-300">{seasonOutcome.headline}</p>

            <div className="grid grid-cols-3 gap-4 border-y border-white/10 py-5 text-center font-mono tabular-nums">
              <div>
                <p className="text-xs text-slate-400">Immunity Wins</p>
                <p className="text-2xl font-bold text-amber-400 mt-1">
                  {playerWins}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Concepts Learned</p>
                <p className="text-2xl font-bold text-teal-300 mt-1">
                  {unlockedCount}/{concepts.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Surfer Points</p>
                <p className="text-2xl font-bold text-[#F4F1EA] mt-1">
                  {player ? player.totalPoints : "Guest"}
                </p>
              </div>
            </div>

            <SeasonRecapCard
              seasonName={activeSeasonDef.name}
              seasonMode={seasonMode}
              dayReached={day}
              won={seasonOutcome.won}
              headline={seasonOutcome.headline}
              wins={playerWins}
              conceptsMastered={unlockedCount}
              totalConcepts={concepts.length}
              pointsDisplay={player ? String(player.totalPoints) : "Guest"}
              contestants={contestants}
              chronicle={chronicle}
            />

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => startFreshSeason()}
                className="rounded-lg bg-amber-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                Play New Season
              </button>
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="rounded-lg border border-white/15 bg-[#0E1418] px-5 py-3 text-sm font-medium text-[#F4F1EA] hover:border-white/30 transition-colors cursor-pointer"
              >
                Review Field Guide
              </button>
            </div>
          </div>
        )}
      </main>

      <FieldGuideModal
        open={guideOpen}
        concepts={concepts}
        authToken={authToken}
        isMember={player?.membershipTier === "member"}
        onOpenMembers={() => {
          setGuideOpen(false);
          setMembersGate({
            open: true,
            reason:
              "Unlock the Members Area to practice Days 2–6 and Guardrail Breach in the Challenge Arcade.",
          });
        }}
        onClose={() => setGuideOpen(false)}
      />

      <DailyDispatchModal
        open={dispatchOpen}
        player={player}
        authToken={authToken}
        onClose={() => setDispatchOpen(false)}
        onRequireSignIn={() => setAccountOpen(true)}
        onSolved={handleDailyBonusClaimed}
      />

      <AccountModal
        open={accountOpen}
        player={player}
        authToken={authToken}
        onClose={() => setAccountOpen(false)}
        onAuthenticated={handleAuthenticated}
        onProfileUpdated={setPlayer}
        onDailyBonusClaimed={handleDailyBonusClaimed}
        onSignOut={handleSignOut}
        onOpenDispatch={() => setDispatchOpen(true)}
        onOpenMembersGate={() =>
          setMembersGate({
            open: true,
            reason:
              "Unlock the Members Area to play Days 2–6, Guardrail Breach, and All-Stars Mode.",
          })
        }
      />

      <MembersAreaGate
        open={membersGate.open}
        reason={membersGate.reason}
        player={player}
        authToken={authToken}
        onClose={() => setMembersGate({ open: false })}
        onRequireSignIn={() => setAccountOpen(true)}
        onUnlocked={(updatedPlayer) => {
          setPlayer(updatedPlayer);
          const next = membersGate.pendingAction;
          setMembersGate({ open: false });
          if (next) next();
        }}
      />

      <SectionVideosModal
        open={videosOpen}
        initialSectionId={videoInitialId}
        authToken={authToken}
        onClose={() => setVideosOpen(false)}
        onJumpToSection={(id) => {
          setVideosOpen(false);
          if (id === "dispatch") {
            setDispatchOpen(true);
          } else if (id === "seasons") {
            setMembersGate({
              open: true,
              reason:
                "Unlock the Members Area to play Days 2–6, All-Stars Mode, and Custom Castaways.",
            });
          }
        }}
      />

      <OfflineIndicator />
    </div>
  );
}

