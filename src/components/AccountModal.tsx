import { useEffect, useState } from "react";
import {
  Award,
  CalendarCheck,
  Check,
  Crown,
  Loader2,
  LogOut,
  ShoppingBag,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { LeaderboardEntry, PlayerProfile, SHOP_CATALOG } from "../types/game";
import { buildAuthHeaders } from "../utils/api";
import { playStepCue, playSuccessChime } from "../utils/sound";

interface AccountModalProps {
  open: boolean;
  player: PlayerProfile | null;
  authToken: string | null;
  onClose: () => void;
  onAuthenticated: (token: string, player: PlayerProfile) => void;
  onProfileUpdated: (player: PlayerProfile) => void;
  onDailyBonusClaimed: (pointsAwarded: number, updatedPlayer: PlayerProfile) => void;
  onSignOut: () => void;
  onOpenMembersGate: () => void;
  onOpenDispatch: () => void;
}

export function AccountModal({
  open,
  player,
  authToken,
  onClose,
  onAuthenticated,
  onProfileUpdated,
  onDailyBonusClaimed,
  onSignOut,
  onOpenMembersGate,
  onOpenDispatch,
}: AccountModalProps) {
  const [tab, setTab] = useState<"pass" | "shop" | "trophies">("pass");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [shopLoadingId, setShopLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkinNote, setCheckinNote] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    if (!open) return;
    fetch("/api/leaderboard")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.entries)) setLeaderboard(d.entries);
      })
      .catch(() => {});
  }, [open, player?.totalPoints, player?.activeBadge]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const body =
        mode === "register"
          ? { email, displayName, password }
          : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed.");
      }
      playSuccessChime();
      onAuthenticated(data.token, data.player);
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setLoading(false);
    }
  };

  const handleClaimCheckin = async () => {
    if (!player || checkinLoading) return;
    setCheckinLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/game/checkin", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Check-in failed.");
      }
      if (data.alreadyClaimed) {
        if (data.player) onProfileUpdated(data.player);
        setCheckinNote("You already claimed today's daily login bonus.");
      } else {
        playSuccessChime();
        setCheckinNote(
          `Claimed +${data.pointsAwarded} Surfer Points and +2 Compute Credits!`
        );
        onDailyBonusClaimed(data.pointsAwarded, data.player);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check-in failed.");
    } finally {
      setCheckinLoading(false);
    }
  };

  const handleBuyItem = async (itemId: string) => {
    if (!player || shopLoadingId) return;
    setShopLoadingId(itemId);
    setError(null);
    setCheckinNote(null);
    try {
      const res = await fetch("/api/shop/buy", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({ itemId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Purchase failed.");
      }
      playSuccessChime();
      onProfileUpdated(data.player);
      setCheckinNote("Supply Crate item added to your Surfer Pass!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Purchase failed.");
    } finally {
      setShopLoadingId(null);
    }
  };

  const handleEquipBadge = async (badgeLabel: string | null) => {
    if (!player) return;
    setError(null);
    try {
      const res = await fetch("/api/shop/equip-badge", {
        method: "POST",
        headers: buildAuthHeaders(authToken),
        body: JSON.stringify({ badgeLabel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to equip badge.");
      playStepCue();
      onProfileUpdated(data.player);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update badge.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Surfer Account, Supply Shop, and Trophy Case"
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#121B20] p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
              {player
                ? `${player.displayName}'s Surfer Pass`
                : "Save Progress & Earn Daily Points"}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {player
                ? `${player.email} · ${
                    player.membershipTier === "member"
                      ? "Members Area Active"
                      : "Free Section"
                  }${player.activeBadge ? ` · ${player.activeBadge}` : ""}`
                : "Sign in or create a free account to stay logged in, solve Daily Dispatches, and save seasons."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 p-2 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close Account Modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!player ? (
          <div className="space-y-5">
            <div className="inline-flex gap-1 rounded-xl border border-white/10 bg-[#0E1418] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                  mode === "login"
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError(null);
                }}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                  mode === "register"
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Create Free Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-semibold text-slate-300 mb-1.5"
                  >
                    Surfer Display Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={32}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g., Kai"
                    className="w-full rounded-xl border border-white/10 bg-[#0E1418] px-3.5 py-2.5 text-sm text-[#F4F1EA]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-semibold text-slate-300 mb-1.5"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-white/10 bg-[#0E1418] px-3.5 py-2.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold text-slate-300 mb-1.5"
                >
                  Password (6+ characters)
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0E1418] px-3.5 py-2.5 text-sm text-[#F4F1EA]"
                />
              </div>

              {error && (
                <p className="text-xs text-rose-400" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 py-2.5 px-4 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-40"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {mode === "register" ? "Create Account & Save" : "Sign In"}
                </span>
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="inline-flex gap-1 rounded-xl border border-white/10 bg-[#0E1418] p-1">
              <button
                type="button"
                onClick={() => {
                  setTab("pass");
                  setError(null);
                }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === "pass"
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Daily Pass
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("shop");
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === "shop"
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Supply Shop ({player.totalPoints} pts)
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("trophies");
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === "trophies"
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                Trophy Case
              </button>
            </div>

            {tab === "pass" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
                  <div className="rounded-xl border border-white/10 bg-[#162026] p-3.5">
                    <p className="text-[11px] text-slate-400 font-sans">Surfer Points</p>
                    <p className="text-xl font-bold text-amber-400 mt-1">
                      {player.totalPoints}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#162026] p-3.5">
                    <p className="text-[11px] text-slate-400 font-sans">Login Streak</p>
                    <p className="text-xl font-bold text-teal-300 mt-1">
                      {player.streakDays}d
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#162026] p-3.5">
                    <p className="text-[11px] text-slate-400 font-sans">Dispatches</p>
                    <p className="text-xl font-bold text-[#F4F1EA] mt-1">
                      {player.dispatchesSolved}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#162026] p-3.5">
                    <p className="text-[11px] text-slate-400 font-sans">Seasons Won</p>
                    <p className="text-xl font-bold text-[#F4F1EA] mt-1">
                      {player.seasonsWon}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#162026] p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <CalendarCheck className="w-5 h-5 text-teal-400 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-[#F4F1EA]">
                        Daily Check-In Bonus
                      </p>
                      <p className="text-xs text-slate-400">
                        {player.checkedInToday
                          ? "Today's check-in claimed. Come back tomorrow to extend your streak!"
                          : "Claim +50 Surfer Points + Streak Bonus + 2 Compute Credits."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={player.checkedInToday || checkinLoading}
                    onClick={handleClaimCheckin}
                    className="rounded-lg bg-teal-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-400 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap"
                  >
                    {player.checkedInToday
                      ? "Checked In Today"
                      : checkinLoading
                        ? "Claiming..."
                        : "Claim Daily Points"}
                  </button>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#162026] p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-[#F4F1EA]">
                        Daily 60-Second Island Dispatch
                      </p>
                      <p className="text-xs text-slate-400">
                        {player.dispatchSolvedToday
                          ? `Solved today (${player.dispatchStreak}d dispatch streak).`
                          : "Solve today's shared AI puzzle for +30–50 pts + streak multiplier!"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDispatch();
                    }}
                    className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 cursor-pointer whitespace-nowrap"
                  >
                    {player.dispatchSolvedToday ? "View Today's Puzzle" : "Play Dispatch"}
                  </button>
                </div>

                {player.membershipTier === "free" && (
                  <div className="rounded-xl border border-amber-500/30 bg-[#1A2429] p-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Crown className="w-5 h-5 text-amber-400 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-amber-300">
                          Free Section Active (Day 1)
                        </p>
                        <p className="text-xs text-slate-300">
                          Unlock the Members Area for Days 2–6, Guardrail Breach, and All-Stars Mode.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenMembersGate();
                      }}
                      className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Open Members Area
                    </button>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3.5 py-2 text-xs text-slate-300 hover:text-white cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}

            {tab === "shop" && (
              <div className="space-y-4">
                <p className="text-xs text-slate-300">
                  Spend Surfer Points on strategic season perks and permanent ranking badges.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SHOP_CATALOG.map((item) => {
                    const ownedBadge =
                      item.kind === "badge" &&
                      item.badgeLabel &&
                      player.unlockedBadges.includes(item.badgeLabel);
                    const armedPerk =
                      (item.id === "overclock_battery" &&
                        player.activePerks.overclockBattery) ||
                      (item.id === "sensor_peek" && player.activePerks.sensorPeek) ||
                      (item.id === "calibration_token" &&
                        player.activePerks.calibrationToken);
                    const equipped =
                      item.badgeLabel && player.activeBadge === item.badgeLabel;

                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-white/10 bg-[#162026] p-4 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-bold text-[#F4F1EA]">
                              {item.name}
                            </p>
                            <span className="font-mono text-xs text-amber-300 tabular-nums">
                              {item.cost} pts
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                            {item.description}
                          </p>
                        </div>

                        {ownedBadge ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleEquipBadge(equipped ? null : item.badgeLabel!)
                            }
                            className={`w-full rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
                              equipped
                                ? "border border-teal-400/40 bg-teal-500/10 text-teal-300"
                                : "border border-white/15 bg-[#0E1418] text-slate-200 hover:border-white/30"
                            }`}
                          >
                            {equipped ? "Equipped (Click to Unequip)" : "Equip Badge"}
                          </button>
                        ) : armedPerk ? (
                          <span className="inline-flex items-center justify-center gap-1 rounded-lg border border-teal-500/30 bg-[#142326] py-1.5 text-xs font-semibold text-teal-300">
                            <Check className="w-3.5 h-3.5" />
                            Armed for Use
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={
                              player.totalPoints < item.cost ||
                              shopLoadingId === item.id
                            }
                            onClick={() => handleBuyItem(item.id)}
                            className="w-full rounded-lg bg-amber-500 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-40"
                          >
                            {shopLoadingId === item.id
                              ? "Purchasing..."
                              : player.totalPoints < item.cost
                                ? `Need ${item.cost - player.totalPoints} more pts`
                                : "Redeem Item"}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === "trophies" && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono tabular-nums">
                <div className="rounded-xl border border-white/10 bg-[#162026] p-4">
                  <p className="text-xs text-slate-400 font-sans">Sole Intelligence</p>
                  <p className="text-2xl font-bold text-amber-400 mt-1">
                    {player.seasonsWon}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#162026] p-4">
                  <p className="text-xs text-slate-400 font-sans">Prompt Duels Won</p>
                  <p className="text-2xl font-bold text-teal-300 mt-1">
                    {player.duelsWon}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#162026] p-4">
                  <p className="text-xs text-slate-400 font-sans">Best Breach Score</p>
                  <p className="text-2xl font-bold text-[#F4F1EA] mt-1">
                    {player.bestBreachScore}/100
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#162026] p-4">
                  <p className="text-xs text-slate-400 font-sans">Dispatches Solved</p>
                  <p className="text-2xl font-bold text-teal-300 mt-1">
                    {player.dispatchesSolved}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#162026] p-4">
                  <p className="text-xs text-slate-400 font-sans">Dispatch Streak</p>
                  <p className="text-2xl font-bold text-amber-300 mt-1">
                    {player.dispatchStreak}d
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#162026] p-4">
                  <p className="text-xs text-slate-400 font-sans">Challenges Cleared</p>
                  <p className="text-2xl font-bold text-[#F4F1EA] mt-1">
                    {player.challengesCompleted}
                  </p>
                </div>
              </div>
            )}

            {checkinNote && (
              <p className="text-xs text-teal-300">{checkinNote}</p>
            )}
            {error && <p className="text-xs text-rose-400">{error}</p>}
          </div>
        )}

        <div className="border-t border-white/10 pt-5 space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h3 className="font-display text-sm font-bold text-[#F4F1EA]">
              Top Surfer Rankings
            </h3>
          </div>
          {leaderboard.length === 0 ? (
            <p className="text-xs text-slate-400">
              No saved surfers on the board yet—be the first to log points!
            </p>
          ) : (
            <div className="space-y-2">
              {leaderboard.slice(0, 5).map((entry, idx) => (
                <div
                  key={`${entry.displayName}-${idx}`}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-[#162026] px-3.5 py-2 text-xs"
                >
                  <span className="font-medium text-[#F4F1EA]">
                    {idx + 1}. {entry.displayName}
                    {entry.activeBadge ? (
                      <span className="ml-1.5 text-teal-300 font-semibold">
                        [{entry.activeBadge}]
                      </span>
                    ) : null}{" "}
                    ·{" "}
                    <span className="text-slate-400">
                      {entry.membershipTier === "member" ? "Member" : "Free"}
                    </span>
                  </span>
                  <span className="font-mono tabular-nums text-amber-300">
                    {entry.totalPoints} pts · {entry.streakDays}d streak
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
