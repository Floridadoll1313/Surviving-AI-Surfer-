import { useState } from "react";
import { Check, Crown, KeyRound, Loader2, Lock, X } from "lucide-react";
import { PlayerProfile } from "../types/game";
import { buildAuthHeaders } from "../utils/api";
import { playSuccessChime } from "../utils/sound";

interface MembersAreaGateProps {
  open: boolean;
  reason?: string;
  player: PlayerProfile | null;
  authToken: string | null;
  onClose: () => void;
  onRequireSignIn: () => void;
  onUnlocked: (updatedPlayer: PlayerProfile) => void;
}

export function MembersAreaGate({
  open,
  reason,
  player,
  authToken,
  onClose,
  onRequireSignIn,
  onUnlocked,
}: MembersAreaGateProps) {
  const [passCode, setPassCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const isMember = player?.membershipTier === "member";
  const canRedeemPoints = (player?.totalPoints ?? 0) >= 100;

  const unlockWith = async (
    method: "points" | "pass_code" | "trial",
    code?: string
  ) => {
    if (!player) {
      onClose();
      onRequireSignIn();
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/membership/unlock", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({ method, passCode: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to unlock Members Area.");
      }
      playSuccessChime();
      onUnlocked(data.player);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unlock failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Surviving AI Surfer Members Area"
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#121B20] p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <Crown className="w-5 h-5 text-amber-400" />
            <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
              Surviving AI Surfer Members Area
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 p-2 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close Members Area Modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {reason && (
          <p className="rounded-xl border border-amber-500/30 bg-[#1A2429] p-3.5 text-sm text-amber-200">
            {reason}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-white/10 bg-[#162026] p-4 space-y-2.5">
            <p className="text-xs font-semibold text-slate-400">
              Free Section (Included)
            </p>
            <ul className="space-y-2 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span>Day 1 Surf Camp, Whispers & Live AI Chat</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span>Day 1 Challenge: Gradient Descent Ridge</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span>Day 1 Deprecation Council & Prompt Duel</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span>Daily Check-In + Daily Dispatch Puzzles</span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-amber-500/35 bg-[#162026] p-4 space-y-2.5">
            <p className="text-xs font-semibold text-amber-400">
              Members Area (Days 2–6 & Replay Studio)
            </p>
            <ul className="space-y-2 text-xs text-slate-200">
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Days 2–3: Data Scramble, Merge Feast & Sampling Surf</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Days 4–6: Prompt Relay, Agentic Ops, RAG & Alignment</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Bonus: Sentinel-7 Prompt Injection Breach</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>All-Stars Hardcore Mode & Custom Castaways</span>
              </li>
            </ul>
          </div>
        </div>

        {isMember ? (
          <div className="rounded-xl border border-teal-500/40 bg-[#142326] p-4 flex items-center justify-between gap-4">
            <p className="text-sm font-semibold text-teal-300">
              Members Area Unlocked · Days 2–6, Guardrail Breach, and Cloud Saves are active.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-teal-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-400 cursor-pointer shrink-0"
            >
              Continue Playing
            </button>
          </div>
        ) : !player ? (
          <div className="rounded-xl border border-white/10 bg-[#162026] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#F4F1EA]">
                Sign in to unlock the Members Area
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Create a free account to claim +50 Daily Points and save your season across days.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequireSignIn();
              }}
              className="rounded-lg bg-amber-500 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              Sign In / Create Account
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={loading || !canRedeemPoints}
                onClick={() => unlockWith("points")}
                className="rounded-xl border border-teal-500/40 bg-[#142326] p-4 text-left hover:border-teal-400 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <p className="text-sm font-bold text-teal-300">
                  Redeem 100 Island Points
                </p>
                <p className="text-xs text-slate-300 mt-1">
                  {canRedeemPoints
                    ? `You have ${player.totalPoints} pts — unlock immediately!`
                    : `You have ${player.totalPoints}/100 pts (claim Daily Check-In + finish Day 1).`}
                </p>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => unlockWith("trial")}
                className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-left hover:bg-amber-500/20 transition-colors cursor-pointer disabled:opacity-50"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-amber-300">
                    Activate Member Pass
                  </p>
                  {loading && <Loader2 className="w-4 h-4 animate-spin text-amber-300" />}
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  Unlock all Days 2–6 challenges and cloud season saves on your account.
                </p>
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (passCode.trim()) unlockWith("pass_code", passCode.trim());
              }}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#162026] p-3"
            >
              <KeyRound className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={passCode}
                onChange={(e) => setPassCode(e.target.value)}
                placeholder="Optional Member Pass Code..."
                className="flex-1 bg-transparent text-xs text-[#F4F1EA] placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!passCode.trim() || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#F4F1EA] hover:border-white/30 cursor-pointer disabled:opacity-40"
              >
                <Lock className="w-3 h-3" />
                Redeem Code
              </button>
            </form>

            {error && (
              <p className="text-xs text-rose-400" role="alert">
                {error}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
