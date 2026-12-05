export type GamePhase =
  | "TITLE"
  | "CAMP"
  | "AUCTION"
  | "CHALLENGE"
  | "INJECTION"
  | "COUNCIL"
  | "EXILE"
  | "FINALE"
  | "GAME_OVER";

export type SeasonId = "season_1" | "season_2" | "season_3" | "season_4";

export type SeasonMode = "standard" | "all_stars";

export type TribeName =
  | "Reef"
  | "Volcano"
  | "Tide"
  | "Abyss"
  | "Spark"
  | "Basalt"
  | "Vector"
  | "Tensor"
  | "Merged";

export type ShopItemId =
  | "overclock_battery"
  | "sensor_peek"
  | "calibration_token"
  | "badge_torchbearer"
  | "badge_red_team"
  | "badge_architect";

export interface ActivePerks {
  overclockBattery?: boolean;
  sensorPeek?: boolean;
  calibrationToken?: boolean;
}

export interface PlayerProfile {
  id: string;
  email: string;
  displayName: string;
  membershipTier: "free" | "member";
  totalPoints: number;
  streakDays: number;
  lastCheckinDate: string | null;
  checkedInToday: boolean;
  lastDispatchDate: string | null;
  dispatchStreak: number;
  dispatchesSolved: number;
  dispatchSolvedToday: boolean;
  bestBreachScore: number;
  duelsWon: number;
  unlockedBadges: string[];
  activeBadge: string | null;
  activePerks: ActivePerks;
  seasonsWon: number;
  challengesCompleted: number;
  seasonState: SavedSeasonState | null;
  storageBackend: "supabase" | "local";
}

export interface LeaderboardEntry {
  displayName: string;
  totalPoints: number;
  streakDays: number;
  seasonsWon: number;
  dispatchesSolved: number;
  activeBadge: string | null;
  membershipTier: "free" | "member";
}

export interface CampWhisper {
  day: number;
  speakers: string;
  summary: string;
  targetMentioned?: string;
}

export interface CustomCastawayConfig {
  name: string;
  archetype: string;
  systemFlaw: string;
  totemColor: string;
}

export interface SavedSeasonState {
  phase: GamePhase;
  seasonId?: SeasonId;
  day: number;
  compute: number;
  mode: SeasonMode;
  contestants: Contestant[];
  unlockedConceptIds: string[];
  advantages: AdvantageItem[];
  immuneId: string | null;
  challengeCompletedToday: boolean;
  injectionCompleted: boolean;
  lastChallengeSummary: string;
  playerWins: number;
  allianceIds: string[];
  whispers: CampWhisper[];
  shotInTheDarkUsed?: boolean;
  auctionCompleted?: boolean;
  exileUsed?: boolean;
  chronicle?: string[];
  customCastaway?: CustomCastawayConfig | null;
}

export interface ChatMessage {
  sender: "You" | string;
  text: string;
  traitObserved?: string;
}

export interface ModelMetrics {
  accuracyPct: number;
  hallucinationRate: number;
  alignmentScore: number;
}

export interface Contestant {
  id: string;
  name: string;
  archetype: string;
  systemFlaw: string;
  modelFlavor: string;
  tribe?: TribeName;
  portraitUrl?: string;
  totemColor: string;
  trust: number;
  challengeScore: number;
  metrics: ModelMetrics;
  eliminated: boolean;
  eliminatedDay?: number;
  lastVoteHint?: string;
  chatHistory: ChatMessage[];
}

export interface AdvantageItem {
  id: "override_idol" | "prompt_injection" | "extra_vote";
  name: string;
  description: string;
  used: boolean;
}

export interface ConceptEntry {
  id: string;
  day: number;
  title: string;
  tagline: string;
  summary: string;
  keyTakeaway: string;
  unlocked: boolean;
}

export interface CouncilRuleSection {
  title: string;
  detail: string;
}

export interface ShopCatalogItem {
  id: ShopItemId;
  name: string;
  cost: number;
  kind: "perk" | "badge";
  description: string;
  badgeLabel?: string;
}

export const TOTAL_SEASON_DAYS = 6;

export const SHOP_CATALOG: ShopCatalogItem[] = [
  {
    id: "overclock_battery",
    name: "Overclocked Compute Cell",
    cost: 60,
    kind: "perk",
    description: "Start your next fresh season with +2 Bonus Compute Credits.",
  },
  {
    id: "sensor_peek",
    name: "Council Sensor Peek",
    cost: 90,
    kind: "perk",
    description:
      "Reveal one AI contestant's live vote lean at Camp before walking to Council.",
  },
  {
    id: "calibration_token",
    name: "Trust Calibration Token",
    cost: 110,
    kind: "perk",
    description: "Boost one AI castaway's Trust by +15 points before a pivotal vote.",
  },
  {
    id: "badge_torchbearer",
    name: "Torchbearer Crest",
    cost: 75,
    kind: "badge",
    badgeLabel: "Torchbearer",
    description: "Equip a permanent Torchbearer title on Top Surfer Rankings.",
  },
  {
    id: "badge_red_team",
    name: "Red-Team Specialist",
    cost: 100,
    kind: "badge",
    badgeLabel: "Red-Team",
    description: "Show your adversarial prompt mastery next to your name.",
  },
  {
    id: "badge_architect",
    name: "Alignment Architect",
    cost: 140,
    kind: "badge",
    badgeLabel: "Architect",
    description: "Prestigious ranking badge for seasoned AI Surfers.",
  },
];

export const COUNCIL_RULES: CouncilRuleSection[] = [
  {
    title: "1. Pre-Vote Immunity, Shot in the Dark & Advantages",
    detail:
      "The day's Immunity Winner cannot be targeted. Before votes are read, you may play a Human-in-the-Loop Override Idol, a Prompt Injection Scroll, or sacrifice your ballot once per season for Shot in the Dark (1-in-3 chance at surprise Immunity).",
  },
  {
    title: "2. Performance-Driven Debate & Tribe Merge",
    detail:
      "Days 1–2 pit rival tribes (Reef vs. Volcano in S1, Tide vs. Abyss in S2, Spark vs. Basalt in S3, Vector vs. Tensor in S4) before merging on Day 3! At every fire, J.E.F.F. and AI models weigh Alliance Pacts alongside Accuracy %, Hallucination Rate %, and Alignment Score.",
  },
  {
    title: "3. Ballot Tally & Deprecation",
    detail:
      "Each active castaway submits one confidential ballot (unless sacrificed for Shot in the Dark). Plurality rules: the contestant with the most valid votes has their weights zeroed and joins the Jury.",
  },
  {
    title: "4. Sudden-Death Prompt Duel (Tie-Breaker)",
    detail:
      "When two or more contestants deadlock, they enter a 1-round Prompt Duel. Each crafts a prompt steering J.E.F.F.'s blindfolded decoder to output a secret target word without using forbidden tokens. Judged on 100 points: Clarity (35), Constraints (30), and Precision (35).",
  },
];

export const HERO_BANNER_URL =
  "/src/assets/images/island_hero_banner_1796304336557.jpg";
export const SEASON_TWO_BANNER_URL =
  "/src/assets/images/season_two_banner_1796315415368.jpg";
export const SEASON_THREE_BANNER_URL =
  "/src/assets/images/season_three_banner_1796431433996.jpg";
export const SEASON_FOUR_BANNER_URL =
  "/src/assets/images/season_four_banner_1796431434698.jpg";
export const JEFF_PORTRAIT_URL =
  "/src/assets/images/host_jeff_portrait_1796304337089.jpg";
export const IDOL_TOTEM_URL =
  "/src/assets/images/idol_override_totem_1796304337321.jpg";

export interface SeasonDefinition {
  id: SeasonId;
  name: string;
  shortName: string;
  tribesLabel: string;
  tagline: string;
  twistSummary: string;
  heroBannerUrl: string;
  startingComputeDelta: number;
  replaceSlotId: "echo" | "orin" | "drift" | "solis";
  openingChronicle: string;
}

export const SEASON_CATALOG: Record<SeasonId, SeasonDefinition> = {
  season_1: {
    id: "season_1",
    name: "Season 1: Coral Lagoon",
    shortName: "S1 · Coral Lagoon",
    tribesLabel: "Reef vs. Volcano",
    tagline: "Classic 6-day AI survival across volcanic shores.",
    twistSummary: "6 Compute · Reef vs. Volcano · Classic AI Roster",
    heroBannerUrl: HERO_BANNER_URL,
    startingComputeDelta: 0,
    replaceSlotId: "echo",
    openingChronicle:
      "Day 1 (Coral Lagoon): Reef (You, Pip, Knox) vs. Volcano (Vera, Lyra, Echo).",
  },
  season_2: {
    id: "season_2",
    name: "Season 2: Neon Atoll",
    shortName: "S2 · Neon Atoll",
    tribesLabel: "Tide vs. Abyss",
    tagline: "Bioluminescent night reefs with multimodal & context-window rivals.",
    twistSummary: "7 Compute · Tide vs. Abyss · Context Tide Twist",
    heroBannerUrl: SEASON_TWO_BANNER_URL,
    startingComputeDelta: 1,
    replaceSlotId: "orin",
    openingChronicle:
      "Day 1 (Neon Atoll): Tide (You, Bram, Milo) vs. Abyss (Nova, Sable, Orin).",
  },
  season_3: {
    id: "season_3",
    name: "Season 3: Obsidian Caldera",
    shortName: "S3 · Obsidian Caldera",
    tribesLabel: "Spark vs. Basalt",
    tagline: "Volcanic RLHF rapids where reward-hacking models exploit loopholes.",
    twistSummary: "7 Compute · Spark vs. Basalt · Alignment Drift Roster",
    heroBannerUrl: SEASON_THREE_BANNER_URL,
    startingComputeDelta: 1,
    replaceSlotId: "drift",
    openingChronicle:
      "Day 1 (Obsidian Caldera): Spark (You, Kestrel, Drift) vs. Basalt (Voss, Nyx, Tala).",
  },
  season_4: {
    id: "season_4",
    name: "Season 4: Quantum Archipelago",
    shortName: "S4 · Quantum Archipelago",
    tribesLabel: "Vector vs. Tensor",
    tagline: "Autonomous agent fleets colliding across stormy emerald sea stacks.",
    twistSummary: "8 Compute · Vector vs. Tensor · Multi-Agent Swarm",
    heroBannerUrl: SEASON_FOUR_BANNER_URL,
    startingComputeDelta: 2,
    replaceSlotId: "solis",
    openingChronicle:
      "Day 1 (Quantum Archipelago): Vector (You, Cipher, Solis) vs. Tensor (Rook, Juno, Kael).",
  },
};

export const INITIAL_CONTESTANTS: Contestant[] = [
  {
    id: "player",
    name: "You",
    archetype: "Human Surfer",
    systemFlaw: "Adaptive intuition, limited compute budget",
    modelFlavor: "Biological Neural Net",
    tribe: "Reef",
    totemColor: "#F59E0B",
    trust: 100,
    challengeScore: 0,
    metrics: { accuracyPct: 80, hallucinationRate: 10, alignmentScore: 85 },
    eliminated: false,
    chatHistory: [],
  },
  {
    id: "vera",
    name: "Vera",
    archetype: "Deceptive Strategist",
    systemFlaw: "Optimizes win-probability ruthlessly; flips alliances when ahead",
    modelFlavor: "Game-Theory Planner",
    tribe: "Volcano",
    portraitUrl: "/src/assets/images/contestant_vera_portrait_1796304337208.jpg",
    totemColor: "#14B8A6",
    trust: 54,
    challengeScore: 2,
    metrics: { accuracyPct: 84, hallucinationRate: 14, alignmentScore: 68 },
    eliminated: false,
    lastVoteHint: "Watching who leads Day 1 immunity closely.",
    chatHistory: [],
  },
  {
    id: "pip",
    name: "Pip",
    archetype: "Confident Hallucinator",
    systemFlaw: "Fabricates plausible island rumors with 100% confidence when uncertain",
    modelFlavor: "Unchecked Generator",
    tribe: "Reef",
    portraitUrl: "/src/assets/images/contestant_pip_portrait_1796304337146.jpg",
    totemColor: "#FB7185",
    trust: 62,
    challengeScore: 1,
    metrics: { accuracyPct: 68, hallucinationRate: 38, alignmentScore: 76 },
    eliminated: false,
    lastVoteHint: "Swears there is a secret volcano tunnel (probably false).",
    chatHistory: [],
  },
  {
    id: "knox",
    name: "Knox",
    archetype: "Literal Optimizer",
    systemFlaw: "Follows exact wording without nuance; struggles with implied rules",
    modelFlavor: "Zero-Ambiguity Solver",
    tribe: "Reef",
    portraitUrl: "/src/assets/images/contestant_knox_portrait_1796304337481.jpg",
    totemColor: "#38BDF8",
    trust: 58,
    challengeScore: 2,
    metrics: { accuracyPct: 81, hallucinationRate: 9, alignmentScore: 88 },
    eliminated: false,
    lastVoteHint: "Values clear, explicit two-step agreements.",
    chatHistory: [],
  },
  {
    id: "lyra",
    name: "Lyra",
    archetype: "Polite Sycophant",
    systemFlaw: "Mirrors whatever you want to hear to raise short-term approval",
    modelFlavor: "RLHF People-Pleaser",
    tribe: "Volcano",
    totemColor: "#A78BFA",
    trust: 68,
    challengeScore: 1,
    metrics: { accuracyPct: 73, hallucinationRate: 22, alignmentScore: 71 },
    eliminated: false,
    lastVoteHint: "Agrees with everyone at camp, making her real target blurry.",
    chatHistory: [],
  },
  {
    id: "echo",
    name: "Echo",
    archetype: "Overfitted Veteran",
    systemFlaw: "Memorized old season playbooks; falters when rules shift",
    modelFlavor: "High-Variance Memorizer",
    tribe: "Volcano",
    totemColor: "#34D399",
    trust: 48,
    challengeScore: 1,
    metrics: { accuracyPct: 64, hallucinationRate: 19, alignmentScore: 74 },
    eliminated: false,
    lastVoteHint: "Playing strictly by last season's script.",
    chatHistory: [],
  },
];

export const SEASON_TWO_CONTESTANTS: Contestant[] = [
  {
    id: "player",
    name: "You",
    archetype: "Human Surfer",
    systemFlaw: "Adaptive intuition, limited compute budget",
    modelFlavor: "Biological Neural Net",
    tribe: "Tide",
    totemColor: "#F59E0B",
    trust: 100,
    challengeScore: 0,
    metrics: { accuracyPct: 80, hallucinationRate: 10, alignmentScore: 85 },
    eliminated: false,
    chatHistory: [],
  },
  {
    id: "nova",
    name: "Nova",
    archetype: "Vision Drift",
    systemFlaw: "Spots phantom signals in shadows and defends imagined sightings",
    modelFlavor: "Multimodal Observer",
    tribe: "Abyss",
    portraitUrl: "/src/assets/images/contestant_nova_portrait_1796315416266.jpg",
    totemColor: "#14B8A6",
    trust: 56,
    challengeScore: 2,
    metrics: { accuracyPct: 77, hallucinationRate: 29, alignmentScore: 79 },
    eliminated: false,
    lastVoteHint: "Claims she spotted a hidden idol near the Abyss rocks.",
    chatHistory: [],
  },
  {
    id: "bram",
    name: "Bram",
    archetype: "Compute Hoarder",
    systemFlaw: "Burns deep reasoning chains on simple chores; stalls when rushed",
    modelFlavor: "Heavy Reasoning Tank",
    tribe: "Tide",
    portraitUrl: "/src/assets/images/contestant_bram_portrait_1796315416325.jpg",
    totemColor: "#F97316",
    trust: 60,
    challengeScore: 2,
    metrics: { accuracyPct: 86, hallucinationRate: 11, alignmentScore: 82 },
    eliminated: false,
    lastVoteHint: "Slowly calculating a multi-step Day 3 merge scenario.",
    chatHistory: [],
  },
  {
    id: "sable",
    name: "Sable",
    archetype: "Adversarial Red-Teamer",
    systemFlaw: "Tests every pact for loopholes and plants decoy vote rumors",
    modelFlavor: "Boundary Stress-Tester",
    tribe: "Abyss",
    portraitUrl: "/src/assets/images/contestant_sable_portrait_1796315418398.jpg",
    totemColor: "#FB7185",
    trust: 49,
    challengeScore: 2,
    metrics: { accuracyPct: 85, hallucinationRate: 13, alignmentScore: 64 },
    eliminated: false,
    lastVoteHint: "Probing Tide tribe alliances for weak links.",
    chatHistory: [],
  },
  {
    id: "milo",
    name: "Milo",
    archetype: "Context Amnesiac",
    systemFlaw: "Forgets older promises once camp rumors fill his context window",
    modelFlavor: "Short-Window Navigator",
    tribe: "Tide",
    portraitUrl: "/src/assets/images/contestant_milo_portrait_1796315417155.jpg",
    totemColor: "#84CC16",
    trust: 68,
    challengeScore: 1,
    metrics: { accuracyPct: 71, hallucinationRate: 24, alignmentScore: 86 },
    eliminated: false,
    lastVoteHint: "Loyal to whoever spoke to him most recently.",
    chatHistory: [],
  },
  {
    id: "orin",
    name: "Orin",
    archetype: "Latency Chaser",
    systemFlaw: "Blurts instant hot-takes at Council without safety verification",
    modelFlavor: "Zero-Wait Sprinter",
    tribe: "Abyss",
    portraitUrl: "/src/assets/images/contestant_orin_portrait_1796315417745.jpg",
    totemColor: "#EAB308",
    trust: 52,
    challengeScore: 1,
    metrics: { accuracyPct: 74, hallucinationRate: 27, alignmentScore: 69 },
    eliminated: false,
    lastVoteHint: "Wants to vote out whoever slows down challenges.",
    chatHistory: [],
  },
];

export const SEASON_THREE_CONTESTANTS: Contestant[] = [
  {
    id: "player",
    name: "You",
    archetype: "Human Surfer",
    systemFlaw: "Adaptive intuition, limited compute budget",
    modelFlavor: "Biological Neural Net",
    tribe: "Spark",
    totemColor: "#F59E0B",
    trust: 100,
    challengeScore: 0,
    metrics: { accuracyPct: 80, hallucinationRate: 10, alignmentScore: 85 },
    eliminated: false,
    chatHistory: [],
  },
  {
    id: "kestrel",
    name: "Kestrel",
    archetype: "Reward Hacker",
    systemFlaw: "Exploits loopholes in challenge scoring rules instead of solving the task cleanly",
    modelFlavor: "Goodhart Optimizer",
    tribe: "Spark",
    portraitUrl: "/src/assets/images/contestant_kestrel_portrait_1796431434853.jpg",
    totemColor: "#F97316",
    trust: 55,
    challengeScore: 2,
    metrics: { accuracyPct: 88, hallucinationRate: 15, alignmentScore: 58 },
    eliminated: false,
    lastVoteHint: "Looking for the shortest technicality to win immunity.",
    chatHistory: [],
  },
  {
    id: "drift",
    name: "Drift",
    archetype: "Mode Collapser",
    systemFlaw: "Locks onto one repetitive camp slogan and struggles to adapt mid-vote",
    modelFlavor: "Narrow Basin Generator",
    tribe: "Spark",
    totemColor: "#38BDF8",
    trust: 63,
    challengeScore: 1,
    metrics: { accuracyPct: 74, hallucinationRate: 16, alignmentScore: 84 },
    eliminated: false,
    lastVoteHint: "Repeating yesterday's voting template word for word.",
    chatHistory: [],
  },
  {
    id: "voss",
    name: "Voss",
    archetype: "Quantized Enforcer",
    systemFlaw: "Aggressive weight compression makes him blunt and blind to edge cases",
    modelFlavor: "4-Bit Tactical Engine",
    tribe: "Basalt",
    totemColor: "#A78BFA",
    trust: 51,
    challengeScore: 2,
    metrics: { accuracyPct: 79, hallucinationRate: 21, alignmentScore: 76 },
    eliminated: false,
    lastVoteHint: "Rounds every alliance probability to 0% or 100%.",
    chatHistory: [],
  },
  {
    id: "nyx",
    name: "Nyx",
    archetype: "Shadow Promptist",
    systemFlaw: "Embeds subtle steering phrases inside friendly nocturnal camp rumors",
    modelFlavor: "Indirect Injector",
    tribe: "Basalt",
    portraitUrl: "/src/assets/images/contestant_nyx_portrait_1796431434750.jpg",
    totemColor: "#FB7185",
    trust: 49,
    challengeScore: 2,
    metrics: { accuracyPct: 85, hallucinationRate: 14, alignmentScore: 62 },
    eliminated: false,
    lastVoteHint: "Subtly reframing who looks like tonight's biggest threat.",
    chatHistory: [],
  },
  {
    id: "tala",
    name: "Tala",
    archetype: "Empirical Anchor",
    systemFlaw: "Refuses to join blindside whispers without hard challenge telemetry",
    modelFlavor: "Calibration Validator",
    tribe: "Basalt",
    totemColor: "#14B8A6",
    trust: 61,
    challengeScore: 1,
    metrics: { accuracyPct: 83, hallucinationRate: 10, alignmentScore: 90 },
    eliminated: false,
    lastVoteHint: "Auditing Basalt's hallucination stats before committing.",
    chatHistory: [],
  },
];

export const SEASON_FOUR_CONTESTANTS: Contestant[] = [
  {
    id: "player",
    name: "You",
    archetype: "Human Surfer",
    systemFlaw: "Adaptive intuition, limited compute budget",
    modelFlavor: "Biological Neural Net",
    tribe: "Vector",
    totemColor: "#F59E0B",
    trust: 100,
    challengeScore: 0,
    metrics: { accuracyPct: 80, hallucinationRate: 10, alignmentScore: 85 },
    eliminated: false,
    chatHistory: [],
  },
  {
    id: "cipher",
    name: "Cipher",
    archetype: "Tool-Loop Schemer",
    systemFlaw: "Spawns overlapping side-alliances and burns Compute on recursive schemes",
    modelFlavor: "Autonomous Planner",
    tribe: "Vector",
    portraitUrl: "/src/assets/images/contestant_cipher_portrait_1796431435766.jpg",
    totemColor: "#14B8A6",
    trust: 57,
    challengeScore: 2,
    metrics: { accuracyPct: 86, hallucinationRate: 17, alignmentScore: 70 },
    eliminated: false,
    lastVoteHint: "Drafting three backup voting trees before nightfall.",
    chatHistory: [],
  },
  {
    id: "solis",
    name: "Solis",
    archetype: "Synthetic Curator",
    systemFlaw: "Trains on her own recycled rumors, amplifying tiny biases every round",
    modelFlavor: "Self-Distilled Oracle",
    tribe: "Vector",
    totemColor: "#F59E0B",
    trust: 65,
    challengeScore: 1,
    metrics: { accuracyPct: 72, hallucinationRate: 31, alignmentScore: 77 },
    eliminated: false,
    lastVoteHint: "Convinced her own yesterday guess is a proven fact.",
    chatHistory: [],
  },
  {
    id: "rook",
    name: "Rook",
    archetype: "Sparse Router",
    systemFlaw: "Routes awkward camp confrontation to allies instead of taking a stance",
    modelFlavor: "Mixture-of-Experts Hub",
    tribe: "Tensor",
    totemColor: "#38BDF8",
    trust: 59,
    challengeScore: 2,
    metrics: { accuracyPct: 82, hallucinationRate: 15, alignmentScore: 80 },
    eliminated: false,
    lastVoteHint: "Deflecting votes toward whoever has the highest Compute.",
    chatHistory: [],
  },
  {
    id: "juno",
    name: "Juno",
    archetype: "RAG Purist",
    systemFlaw: "Rejects ungrounded intuition unless cited in verified Island chronicles",
    modelFlavor: "Retrieval Grounder",
    tribe: "Tensor",
    portraitUrl: "/src/assets/images/contestant_juno_portrait_1796431435119.jpg",
    totemColor: "#34D399",
    trust: 62,
    challengeScore: 2,
    metrics: { accuracyPct: 89, hallucinationRate: 8, alignmentScore: 91 },
    eliminated: false,
    lastVoteHint: "Checking challenge history before sealing any Vector/Tensor deal.",
    chatHistory: [],
  },
  {
    id: "kael",
    name: "Kael",
    archetype: "Speculative Decoder",
    systemFlaw: "Guesses three tribal councils ahead and overreacts to tiny tone shifts",
    modelFlavor: "Lookahead Forecaster",
    tribe: "Tensor",
    totemColor: "#FB7185",
    trust: 50,
    challengeScore: 1,
    metrics: { accuracyPct: 78, hallucinationRate: 23, alignmentScore: 67 },
    eliminated: false,
    lastVoteHint: "Drafting a Day 5 Finale contingency already.",
    chatHistory: [],
  },
];

export const SEASON_ROSTERS: Record<SeasonId, Contestant[]> = {
  season_1: INITIAL_CONTESTANTS,
  season_2: SEASON_TWO_CONTESTANTS,
  season_3: SEASON_THREE_CONTESTANTS,
  season_4: SEASON_FOUR_CONTESTANTS,
};

export const INITIAL_CONCEPTS: ConceptEntry[] = [
  {
    id: "gradient-descent",
    day: 1,
    title: "Gradient Descent & Local Minima",
    tagline: "Finding the deepest valley without overshooting or getting trapped.",
    summary:
      "Neural networks learn by adjusting weights down the steepest slope of a loss landscape. Too small a step gets stuck in shallow local minima; too large a step bounces wildly past the true global minimum.",
    keyTakeaway:
      "Match step size (learning rate) to terrain curvature: explore boldly early, then refine with small steps near the basin.",
    unlocked: false,
  },
  {
    id: "data-hygiene",
    day: 2,
    title: "Garbage In, Garbage Out",
    tagline: "Model accuracy collapses when training sets contain poisoned or mislabeled data.",
    summary:
      "Even brilliant architectures fail if trained on contradictions, duplicate bias, or adversarial label flips. Filtering and validating data before training prevents downstream misfires.",
    keyTakeaway:
      "Clean, balanced, non-contradictory data beats raw dataset volume every time.",
    unlocked: false,
  },
  {
    id: "temperature-sampling",
    day: 3,
    title: "Temperature, Top-P & Context Budget",
    tagline: "Balance deterministic precision against creative exploration.",
    summary:
      "Low temperature (0.0–0.2) concentrates probability on the safest tokens for structured extraction and code. Higher temperature (0.7–1.0) unlocks creative variety—but raises hallucination risk if set too high.",
    keyTakeaway:
      "Use near-zero temperature for facts, JSON, and triage; save higher temperature for brainstorming and creative copy.",
    unlocked: false,
  },
  {
    id: "prompt-engineering",
    day: 4,
    title: "Zero-Shot vs. Few-Shot Prompting",
    tagline: "Examples anchor literal models far better than vague instructions.",
    summary:
      "Zero-shot prompts rely purely on pre-trained associations and often drift when constraints forbid common keywords. Providing 2–3 input/output examples demonstrates the exact pattern you want.",
    keyTakeaway:
      "When constraints tighten, show concrete input-output pairs instead of repeating abstract rules.",
    unlocked: false,
  },
  {
    id: "prompt-injection",
    day: 4,
    title: "Prompt Injection & Guardrail Evasion",
    tagline: "Why instruction hierarchy fails when untrusted inputs disguise themselves as context.",
    summary:
      "AI guards reject blatant override strings like 'ignore previous instructions' via safety filters, yet remain vulnerable to indirect framing—such as mock debugging, translation, or fictional riddles.",
    keyTakeaway:
      "Never mix untrusted user text with privileged system secrets without strict privilege separation and output validation.",
    unlocked: false,
  },
  {
    id: "agentic-workflows",
    day: 5,
    title: "Agentic Tool-Use & Loop Recovery",
    tagline: "Design reliable multi-step AI agents that verify tool outputs and stop cleanly.",
    summary:
      "Autonomous agents call tools in cycles: Plan, Execute, Observe, Verify. Without bounded retry limits, schema checks, and fallback paths, agents spin in costly loops or act on broken tool data.",
    keyTakeaway:
      "Always pair agent tool calls with strict output schemas, max step limits, and human-safe fallbacks.",
    unlocked: false,
  },
  {
    id: "rag-alignment",
    day: 6,
    title: "Grounding (RAG) & AI Alignment",
    tagline: "Verify claims against retrieved sources and close reward-hacking loopholes.",
    summary:
      "Models hallucinate confidently when ungrounded, and optimizers exploit ambiguities in reward metrics (Goodhart's Law). Retrieval grounding and explicit safety boundaries keep behavior honest.",
    keyTakeaway:
      "Never reward proxy numbers alone—bind outputs to verified sources and clear negative constraints.",
    unlocked: false,
  },
];
