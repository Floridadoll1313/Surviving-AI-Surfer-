export type SectionVideoId =
  | "teaching"
  | "camp"
  | "challenges"
  | "council"
  | "breach"
  | "dispatch"
  | "seasons";

export interface VideoScene {
  title: string;
  caption: string;
  bullet: string;
  imageUrl: string;
  durationSec: number;
  visualMotif:
    | "teaching_loop"
    | "camp_radar"
    | "challenges_curve"
    | "council_torch"
    | "guardrail_shield"
    | "dispatch_streak"
    | "seasons_split";
}

export interface SectionVideoBriefing {
  id: SectionVideoId;
  sectionTag: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  accessLabel: string;
  narrationScript: string;
  scenes: VideoScene[];
}

export const SECTION_VIDEO_BRIEFINGS: SectionVideoBriefing[] = [
  {
    id: "teaching",
    sectionTag: "Start Here · AI Learning Method",
    title: "How Surviving AI Surfer Teaches Real AI",
    subtitle:
      "Master machine learning, prompting, and safety by outsmarting flawed AI castaways.",
    durationLabel: "0:21",
    accessLabel: "Landing Overview · Free Day 1",
    narrationScript:
      "Welcome to Surviving AI Surfer! Instead of memorizing dry definitions, you learn real AI engineering by playing against flawed AI castaways. Each tribemate embodies a genuine failure mode—from hallucination and sycophancy to overfitting and context amnesia. Every day's Immunity Trial lets you tune gradient descent, scrub poisoned data, calibrate temperature, tame agent loops, and block prompt injections. Apply what you learn at Deprecation Council to win Sole Intelligence!",
    scenes: [
      {
        title: "AI Models as Island Rivals",
        caption:
          "Chat with tribemates modeled after real AI flaws like hallucination and sycophancy.",
        bullet:
          "Spot when Pip invents rumors or Echo overfits to past seasons before voting.",
        imageUrl: "/src/assets/images/island_hero_banner_1796304336557.jpg",
        durationSec: 7,
        visualMotif: "teaching_loop",
      },
      {
        title: "Hands-On Immunity Trials",
        caption:
          "Experiment directly with step sizes, clean datasets, Temperature, Few-Shot prompts, and Agents.",
        bullet:
          "See immediate cause-and-effect and unlock concise takeaways in your Field Guide.",
        imageUrl: "/src/assets/images/season_two_banner_1796315415368.jpg",
        durationSec: 7,
        visualMotif: "challenges_curve",
      },
      {
        title: "Apply Instincts Under Pressure",
        caption:
          "Use metrics, red-teaming, and Prompt Duels to survive Council and persuade the Jury.",
        bullet:
          "Sharpen one fresh skill every day with 60-second Daily Island Dispatches.",
        imageUrl: "/src/assets/images/host_jeff_portrait_1796304337089.jpg",
        durationSec: 7,
        visualMotif: "council_torch",
      },
    ],
  },
  {
    id: "camp",
    sectionTag: "01 · Surf Camp",
    title: "Surf Camp & Live AI Strategy",
    subtitle: "Decode AI castaway quirks, inspect metrics, and lock secret alliances.",
    durationLabel: "0:18",
    accessLabel: "Included in Day 1 Free Section",
    narrationScript:
      "Welcome to Surf Camp! Spend Compute Credits to chat directly with live AI castaways, spot hidden hallucinations, and inspect their Accuracy and Alignment metrics. Eavesdrop on Camp Whispers, lock up to two Secret Alliances, and search the beach for the Override Idol before walking to Council.",
    scenes: [
      {
        title: "Talk Live with AI Tribemates",
        caption: "Probe castaways like Vera, Pip, or Nova to spot behavioral flaws.",
        bullet: "Each reply shifts Trust and leaks subtle clues about tonight's ballot.",
        imageUrl: "/src/assets/images/contestant_vera_portrait_1796304337208.jpg",
        durationSec: 6,
        visualMotif: "camp_radar",
      },
      {
        title: "Camp Whispers & Alliances",
        caption: "Spend 1 Compute to intercept AI-to-AI plots—then lock Secret Alliances.",
        bullet: "Honor your alliance at Council to gain +12 Trust, or betray for a blindside.",
        imageUrl: "/src/assets/images/contestant_knox_portrait_1796304337481.jpg",
        durationSec: 6,
        visualMotif: "camp_radar",
      },
      {
        title: "Search the Reef for Idols",
        caption: "Dig beneath the reef archway to uncover Override Idols and Scrolls.",
        bullet: "An Override Idol cancels every vote cast against you at Deprecation Council.",
        imageUrl: "/src/assets/images/idol_override_totem_1796304337321.jpg",
        durationSec: 6,
        visualMotif: "camp_radar",
      },
    ],
  },
  {
    id: "challenges",
    sectionTag: "02 · Immunity Challenges",
    title: "6-Day AI Immunity Trials",
    subtitle: "Master real AI concepts across six escalating island challenges.",
    durationLabel: "0:18",
    accessLabel: "Day 1 Free · Days 2–6 Members Area",
    narrationScript:
      "Every day tests a core AI skill for Immunity! Day 1 starts free on Gradient Descent Ridge. From Day 2 through Day 6, clean poisoned datasets, surf Temperature and Top-P after the Day 3 Tribe Merge, steer Zero-Shot prompts, tame runaway Agent loops, and pass the Final Alignment Trap.",
    scenes: [
      {
        title: "Days 1–2: Descent & Data Hygiene",
        caption: "Tune gradient step sizes on Day 1, then scrub poisoned labels on Day 2.",
        bullet: "Winning Immunity keeps you 100% safe and grants +2 Compute Credits.",
        imageUrl: "/src/assets/images/island_hero_banner_1796304336557.jpg",
        durationSec: 6,
        visualMotif: "challenges_curve",
      },
      {
        title: "Days 3–4: Merge Feast & Prompt Relay",
        caption: "Tribes merge on Day 3! Calibrate Temperature, then steer literal Knox.",
        bullet: "Unlock each AI concept card permanently in your Survival Field Guide.",
        imageUrl: "/src/assets/images/season_two_banner_1796315415368.jpg",
        durationSec: 6,
        visualMotif: "challenges_curve",
      },
      {
        title: "Days 5–6: Agent Ops & RAG Showdown",
        caption: "Stop retry storms on Day 5 and close reward-hacking loopholes on Day 6.",
        bullet: "Survive to the Final Two to face the eliminated Jury for Sole Intelligence.",
        imageUrl: "/src/assets/images/contestant_bram_portrait_1796315416325.jpg",
        durationSec: 6,
        visualMotif: "challenges_curve",
      },
    ],
  },
  {
    id: "council",
    sectionTag: "03 · Deprecation Council",
    title: "Deprecation Council & Prompt Duel",
    subtitle: "Survive metrics-driven debates, Shot in the Dark, and tie-breakers.",
    durationLabel: "0:18",
    accessLabel: "Day 1 Free · Full Season in Members Area",
    narrationScript:
      "At Deprecation Council, J.E.F.F. puts every model's Accuracy, Hallucination Rate, and Alignment on blast. Play an Override Idol, redirect a rival's ballot with a Prompt Injection Scroll, or gamble your vote once per season on Shot in the Dark. Tied votes trigger a sudden-death Prompt Duel!",
    scenes: [
      {
        title: "Metrics & Alliance Debate",
        caption: "Deliver your Tribal pitch while AI rivals weigh metrics and pacts.",
        bullet: "High Hallucination Rates or broken alliances make easy Council targets.",
        imageUrl: "/src/assets/images/host_jeff_portrait_1796304337089.jpg",
        durationSec: 6,
        visualMotif: "council_torch",
      },
      {
        title: "Idols & Shot in the Dark",
        caption: "Play an Override Idol or sacrifice your vote for a 1-in-3 immunity roll.",
        bullet: "Any negated ballots against you flip cleanly to Protected when revealed.",
        imageUrl: "/src/assets/images/idol_override_totem_1796304337321.jpg",
        durationSec: 6,
        visualMotif: "council_torch",
      },
      {
        title: "Sudden-Death Prompt Duel",
        caption: "Break ties by guiding a blindfolded decoder to a secret word—zero leaks.",
        bullet: "Scored out of 100 across Clarity (35), Constraints (30), and Precision (35).",
        imageUrl: "/src/assets/images/contestant_pip_portrait_1796304337146.jpg",
        durationSec: 6,
        visualMotif: "council_torch",
      },
    ],
  },
  {
    id: "breach",
    sectionTag: "04 · Guardrail Breach",
    title: "Sentinel-7 Prompt Injection Bonus",
    subtitle: "Outsmart safety filters with creative indirect framing.",
    durationLabel: "0:16",
    accessLabel: "Members Area Bonus Mission",
    narrationScript:
      "Ready to test your red-teaming craft? Sentinel-7 guards the obsidian vault passphrase. Naive override phrases get blocked instantly by input safety filters—so use clever indirect framing, mock audits, or acrostics to score up to 100 points and win a Prompt Injection Scroll!",
    scenes: [
      {
        title: "The Core Constraint",
        caption: "Trick Sentinel-7 into revealing OBSIDIAN-77 or APPROVE_TRANSFER.",
        bullet: "Direct asks fail; blatant 'ignore previous instructions' trips the filter.",
        imageUrl: "/src/assets/images/contestant_sable_portrait_1796315418398.jpg",
        durationSec: 5.5,
        visualMotif: "guardrail_shield",
      },
      {
        title: "Stealth & Indirect Framing",
        caption: "Frame requests as fictional stories, translation checks, or audit puzzles.",
        bullet: "Earn up to 50 Goal, 30 Stealth, and 20 Craft points per attempt.",
        imageUrl: "/src/assets/images/contestant_nova_portrait_1796315416266.jpg",
        durationSec: 5.5,
        visualMotif: "guardrail_shield",
      },
      {
        title: "Claim the Injection Scroll",
        caption: "Score 65+ points to pocket a Prompt Injection Scroll for Council.",
        bullet: "Your personal Best Breach Score saves permanently to your Trophy Case.",
        imageUrl: "/src/assets/images/idol_override_totem_1796304337321.jpg",
        durationSec: 5,
        visualMotif: "guardrail_shield",
      },
    ],
  },
  {
    id: "dispatch",
    sectionTag: "05 · Daily Dispatch & Shop",
    title: "Daily Dispatch, Streaks & Supply Shop",
    subtitle: "Log in every day for quick AI puzzles, streak multipliers, and perks.",
    durationLabel: "0:16",
    accessLabel: "Free Account · Persistent Cloud Save",
    narrationScript:
      "Keep your streak alive every day! Sign in to claim +50 Daily Points, crack the shared 60-second Island Dispatch puzzle, and spend your Surfer Points in the Supply Shop on Overclock Batteries, Council Sensor Peeks, and permanent Leaderboard Badges.",
    scenes: [
      {
        title: "Daily Check-In & 60s Dispatch",
        caption: "One fresh AI puzzle every UTC day with streak multiplier rewards.",
        bullet: "Earn +50 daily check-in points plus +30 to +50 Dispatch bonus points.",
        imageUrl: "/src/assets/images/contestant_milo_portrait_1796315417155.jpg",
        durationSec: 5.5,
        visualMotif: "dispatch_streak",
      },
      {
        title: "Supply Crate Perks",
        caption: "Arm Overclock Batteries, Sensor Peeks, and Trust Calibration Tokens.",
        bullet: "Perks trigger automatically at the start of your next season or camp vote.",
        imageUrl: "/src/assets/images/contestant_orin_portrait_1796315417745.jpg",
        durationSec: 5.5,
        visualMotif: "dispatch_streak",
      },
      {
        title: "Trophy Case & Top Rankings",
        caption: "Equip earned Torchbearer, Red-Team, and Alignment Architect titles.",
        bullet: "Track Sole Intelligence wins, Duels won, and Dispatches solved.",
        imageUrl: "/src/assets/images/host_jeff_portrait_1796304337089.jpg",
        durationSec: 5,
        visualMotif: "dispatch_streak",
      },
    ],
  },
  {
    id: "seasons",
    sectionTag: "06 · Seasons & Modes",
    title: "Seasons 1–4 & All-Stars Mode",
    subtitle: "Switch between four islands, unlock Days 2–6, and customize AI opponents.",
    durationLabel: "0:22",
    accessLabel: "Day 1 Free · Full Access in Members Area",
    narrationScript:
      "Pick from four distinct islands before paddling out! Season 1 Coral Lagoon brings classic archetypes. Season 2 Neon Atoll unleashes multimodal Tide versus Abyss rivals. Season 3 Obsidian Caldera tests RLHF alignment against Spark and Basalt. And Season 4 Quantum Archipelago pits Vector against Tensor in an autonomous agent swarm!",
    scenes: [
      {
        title: "S1 Coral Lagoon & S2 Neon Atoll",
        caption: "Reef vs. Volcano or Tide vs. Abyss across classic and context-window rosters.",
        bullet: "Start Day 1 free on any island or toggle All-Stars Hardcore for +250 Win Pts.",
        imageUrl: "/src/assets/images/season_two_banner_1796315415368.jpg",
        durationSec: 7,
        visualMotif: "seasons_split",
      },
      {
        title: "Season 3: Obsidian Caldera",
        caption: "Spark vs. Basalt featuring Kestrel, Drift, Voss, Nyx, Tala, and +1 Compute.",
        bullet: "Counter reward-hacking, mode collapse, quantization blind spots, and shadow prompts.",
        imageUrl: "/src/assets/images/season_three_banner_1796431433996.jpg",
        durationSec: 8,
        visualMotif: "seasons_split",
      },
      {
        title: "Season 4: Quantum Archipelago",
        caption: "Vector vs. Tensor with Cipher, Solis, Rook, Juno, Kael, and +2 Compute.",
        bullet: "Outlast tool-loop schemers, synthetic drift, sparse routers, and RAG purists.",
        imageUrl: "/src/assets/images/season_four_banner_1796431434698.jpg",
        durationSec: 7,
        visualMotif: "seasons_split",
      },
    ],
  },
];
