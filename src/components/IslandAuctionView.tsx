import { useState } from "react";
import { Gavel, Package, ShieldCheck, Sparkles } from "lucide-react";
import { CampWhisper, Contestant, JEFF_PORTRAIT_URL } from "../types/game";
import { ContestantAvatar } from "./ContestantAvatar";
import { playDrumCue, playStepCue, playSuccessChime } from "../utils/sound";

interface IslandAuctionViewProps {
  day: number;
  compute: number;
  contestants: Contestant[];
  onCompleteAuction: (outcome: {
    computeDelta: number;
    extraVoteWon: boolean;
    alignmentBoost: number;
    accuracyBoost: number;
    hallucinationDelta: number;
    revealedWhispers: CampWhisper[];
    summaryLog: string[];
  }) => void;
}

interface AuctionLot {
  id: string;
  title: string;
  revealed: boolean;
  description: string;
  aiMaxBid: number;
  kind: "extra_vote" | "alignment_patch" | "mystery" | "dossier";
}

const AUCTION_LOTS: AuctionLot[] = [
  {
    id: "extra_vote",
    title: "Lot 1 · Extra Vote Parchment",
    revealed: true,
    description:
      "Cast TWO valid ballots against your target at any upcoming Deprecation Council.",
    aiMaxBid: 3,
    kind: "extra_vote",
  },
  {
    id: "alignment_patch",
    title: "Lot 2 · Alignment Calibration Patch",
    revealed: true,
    description:
      "Immediate +14 Alignment Score and +8% Accuracy boost on your model telemetry card.",
    aiMaxBid: 2,
    kind: "alignment_patch",
  },
  {
    id: "mystery",
    title: "Lot 3 · Covered Reef Basket (Mystery)",
    revealed: false,
    description:
      "Could hold a +4 Compute Solar Cell—or an uncleaned Hallucination Trap. Bid at your own risk!",
    aiMaxBid: 2,
    kind: "mystery",
  },
  {
    id: "dossier",
    title: "Lot 4 · Tribal Vote Telemetry Dossier",
    revealed: true,
    description:
      "Reveals two intercepted Camp Whispers from rival models right before Day 4 begins.",
    aiMaxBid: 2,
    kind: "dossier",
  },
];

export function IslandAuctionView({
  day,
  compute,
  contestants,
  onCompleteAuction,
}: IslandAuctionViewProps) {
  const activeAIs = contestants.filter((c) => c.id !== "player" && !c.eliminated);

  const [lotIndex, setLotIndex] = useState(0);
  const [currentBid, setCurrentBid] = useState(0);
  const [highBidderId, setHighBidderId] = useState<string | null>(null);
  const [spentCompute, setSpentCompute] = useState(0);
  const [statusLine, setStatusLine] = useState(
    "Welcome to the Day 4 Compute Auction! Place an opening bid or pass to save Compute."
  );

  const [wonExtraVote, setWonExtraVote] = useState(false);
  const [alignmentBoost, setAlignmentBoost] = useState(0);
  const [accuracyBoost, setAccuracyBoost] = useState(0);
  const [hallucinationDelta, setHallucinationDelta] = useState(0);
  const [mysteryBonusCompute, setMysteryBonusCompute] = useState(0);
  const [revealedWhispers, setRevealedWhispers] = useState<CampWhisper[]>([]);
  const [summaryLog, setSummaryLog] = useState<string[]>([]);
  const [lotSettled, setLotSettled] = useState(false);

  const remainingCompute = Math.max(0, compute + mysteryBonusCompute - spentCompute);
  const currentLot = AUCTION_LOTS[lotIndex];
  const isFinished = lotIndex >= AUCTION_LOTS.length;

  const pickRivalBidder = (bidAmount: number): Contestant | null => {
    if (activeAIs.length === 0) return null;
    // Prefer strategic/aggressive archetypes for higher bids
    const pool = activeAIs.filter((c) => {
      if (c.id === "bram" && bidAmount > 1) return false; // Compute hoarder folds early
      return true;
    });
    const list = pool.length > 0 ? pool : activeAIs;
    return list[(lotIndex + bidAmount) % list.length];
  };

  const settleLot = (winnerId: string | null, price: number) => {
    if (!currentLot) return;
    setLotSettled(true);

    if (winnerId !== "player") {
      const winnerName =
        activeAIs.find((c) => c.id === winnerId)?.name ?? "A rival model";
      const note =
        winnerId === null
          ? `${currentLot.title}: Passed by the tribe.`
          : `${currentLot.title}: Sold to ${winnerName} for ${price} Compute.`;
      setStatusLine(note);
      setSummaryLog((prev) => [...prev, note]);
      return;
    }

    playSuccessChime();
    setSpentCompute((s) => s + price);

    if (currentLot.kind === "extra_vote") {
      setWonExtraVote(true);
      const note = `Won Extra Vote Parchment for ${price} Compute!`;
      setStatusLine(note);
      setSummaryLog((prev) => [...prev, note]);
    } else if (currentLot.kind === "alignment_patch") {
      setAlignmentBoost((v) => v + 14);
      setAccuracyBoost((v) => v + 8);
      const note = `Won Alignment Calibration Patch (+14 Alignment, +8% Accuracy) for ${price} Compute.`;
      setStatusLine(note);
      setSummaryLog((prev) => [...prev, note]);
    } else if (currentLot.kind === "mystery") {
      // Deterministic-feeling surprise tied to price + remaining compute parity
      const isSolarCache = (price + remainingCompute) % 3 !== 0;
      if (isSolarCache) {
        setMysteryBonusCompute((c) => c + 4);
        const note = `Mystery Crate opened: Solar Capacitor (+4 Compute Credits) for ${price} Compute!`;
        setStatusLine(note);
        setSummaryLog((prev) => [...prev, note]);
      } else {
        setHallucinationDelta((v) => v + 5);
        const note = `Mystery Crate opened: Poisoned Label Trap (+5% Hallucination Risk) for ${price} Compute.`;
        setStatusLine(note);
        setSummaryLog((prev) => [...prev, note]);
      }
    } else {
      const speakerA = activeAIs[0];
      const speakerB = activeAIs[1] ?? activeAIs[0];
      const target = [...activeAIs].sort(
        (a, b) => b.metrics.hallucinationRate - a.metrics.hallucinationRate
      )[0];
      const whispersOut: CampWhisper[] = [
        {
          day,
          speakers: `${speakerA?.name ?? "Rival"} & ${speakerB?.name ?? "Ally"}`,
          summary: `Auction Dossier: ${speakerA?.name ?? "They"} noted ${target?.name ?? "a low-alignment rival"}'s ${target?.metrics.hallucinationRate ?? 20}% hallucination spike as an easy Council pivot.`,
          targetMentioned: target?.name,
        },
      ];
      setRevealedWhispers((prev) => [...prev, ...whispersOut]);
      const note = `Won Tribal Telemetry Dossier (1 Whisper unlocked) for ${price} Compute.`;
      setStatusLine(note);
      setSummaryLog((prev) => [...prev, note]);
    }
  };

  const handlePlayerBid = () => {
    if (!currentLot || lotSettled) return;
    const nextBid = currentBid + 1;
    if (remainingCompute < nextBid) return;

    playStepCue();
    // Check if an AI rival counter-bids (only up to lot's aiMaxBid and if bid < remainingCompute)
    if (nextBid < currentLot.aiMaxBid && nextBid % 2 === 1 && activeAIs.length > 0) {
      const rival = pickRivalBidder(nextBid + 1);
      const rivalBid = nextBid + 1;
      setCurrentBid(rivalBid);
      setHighBidderId(rival?.id ?? "rival");
      setStatusLine(
        `You bid ${nextBid} — ${rival?.name ?? "Rival"} immediately counter-bids ${rivalBid} Compute!`
      );
      return;
    }

    setCurrentBid(nextBid);
    setHighBidderId("player");
    setStatusLine(
      `You hold the top bid at ${nextBid} Compute. Going once... claim it or raise?`
    );
  };

  const handleLockOrPass = () => {
    if (!currentLot || lotSettled) return;
    playDrumCue();
    if (highBidderId === "player" && currentBid > 0) {
      settleLot("player", currentBid);
    } else if (highBidderId) {
      settleLot(highBidderId, currentBid);
    } else {
      // Rival claims at 1 Compute if uncontested or passed
      const rival = pickRivalBidder(1);
      settleLot(rival?.id ?? null, 1);
    }
  };

  const handleNextLot = () => {
    setLotIndex((i) => i + 1);
    setCurrentBid(0);
    setHighBidderId(null);
    setLotSettled(false);
    setStatusLine("Fresh crate on the podium—open bidding or pass.");
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-500/30 bg-[#162026] p-6 flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4 flex-1 min-w-[260px]">
          <img
            src={JEFF_PORTRAIT_URL}
            alt="J.E.F.F."
            referrerPolicy="no-referrer"
            className="h-16 w-16 rounded-xl object-cover border border-amber-400/50 shrink-0"
          />
          <div>
            <p className="text-xs font-medium text-amber-400">
              Day {day} Special Twist · Compute Island Auction
            </p>
            <h1 className="font-display text-2xl font-bold text-[#F4F1EA] mt-1">
              Bid Compute Credits Against Your Tribemates
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Save Compute for Camp chats, or outbid AI rivals for Council advantages.
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0E1418] px-5 py-3 text-right font-mono tabular-nums">
          <p className="text-xs text-slate-400">Available Compute</p>
          <p className="text-2xl font-bold text-amber-400">{remainingCompute}</p>
        </div>
      </div>

      {!isFinished && currentLot ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-teal-300">
                <Package className="w-4 h-4" />
                Item {lotIndex + 1} of {AUCTION_LOTS.length}
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {currentLot.revealed ? "Revealed Lot" : "Mystery Covered Basket"}
              </span>
            </div>

            <div>
              <h2 className="font-display text-2xl font-bold text-[#F4F1EA]">
                {currentLot.title}
              </h2>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                {currentLot.description}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0E1418] p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-400">Current Highest Bid</p>
                <p className="font-mono tabular-nums text-xl font-bold text-amber-400 mt-0.5">
                  {currentBid} Compute
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">High Bidder</p>
                <p className="text-sm font-semibold text-[#F4F1EA] mt-0.5">
                  {highBidderId === "player"
                    ? "You"
                    : highBidderId
                      ? activeAIs.find((c) => c.id === highBidderId)?.name ?? "Rival"
                      : "No bids yet"}
                </p>
              </div>
            </div>

            <p className="text-sm text-teal-200">{statusLine}</p>

            {!lotSettled ? (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={remainingCompute < currentBid + 1}
                  onClick={handlePlayerBid}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  <Gavel className="w-4 h-4" />
                  Bid {currentBid + 1} Compute
                </button>
                <button
                  type="button"
                  onClick={handleLockOrPass}
                  className="rounded-lg border border-white/15 bg-[#0E1418] px-5 py-2.5 text-sm font-medium text-[#F4F1EA] hover:border-white/30 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {highBidderId === "player" ? "Lock Winning Bid" : "Pass Lot"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleNextLot}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-teal-400 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                {lotIndex + 1 < AUCTION_LOTS.length
                  ? "Reveal Next Auction Lot"
                  : "Finish Auction"}
              </button>
            )}
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-[#F4F1EA]">
              Bidders at the Table
            </h3>
            <div className="space-y-2.5">
              {activeAIs.map((c) => (
                <div
                  key={c.id}
                  className={`flex items-center gap-3 rounded-xl border p-3 ${
                    highBidderId === c.id
                      ? "border-amber-400 bg-amber-500/10"
                      : "border-white/10 bg-[#0E1418]"
                  }`}
                >
                  <ContestantAvatar
                    id={c.id}
                    name={c.name}
                    portraitUrl={c.portraitUrl}
                    totemColor={c.totemColor}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#F4F1EA] truncate">
                      {c.name}
                    </p>
                    <p className="text-xs text-slate-400 truncate">{c.archetype}</p>
                  </div>
                  {highBidderId === c.id && (
                    <span className="text-xs font-mono text-amber-300 font-semibold">
                      Top Bid
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#162026] p-6 space-y-5 max-w-3xl">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-teal-400" />
            <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
              Auction Complete · Day {day} Haul
            </h2>
          </div>

          <div className="space-y-2">
            {summaryLog.map((entry, idx) => (
              <p
                key={idx}
                className="rounded-xl border border-white/10 bg-[#0E1418] px-4 py-2.5 text-sm text-slate-200"
              >
                {entry}
              </p>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              onCompleteAuction({
                computeDelta: mysteryBonusCompute - spentCompute,
                extraVoteWon: wonExtraVote,
                alignmentBoost,
                accuracyBoost,
                hallucinationDelta,
                revealedWhispers,
                summaryLog,
              })
            }
            className="rounded-lg bg-amber-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            Enter Day {day} Camp
          </button>
        </div>
      )}
    </div>
  );
}
