import crypto from "crypto";
import fs from "fs";
import path from "path";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

export type MembershipTier = "free" | "member";

export interface ActivePerks {
  overclockBattery?: boolean;
  sensorPeek?: boolean;
  calibrationToken?: boolean;
}

export interface StoredPlayer {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  membershipTier: MembershipTier;
  totalPoints: number;
  streakDays: number;
  lastCheckinDate: string | null;
  lastDispatchDate: string | null;
  dispatchStreak: number;
  dispatchesSolved: number;
  bestBreachScore: number;
  duelsWon: number;
  unlockedBadges: string[];
  activeBadge: string | null;
  activePerks: ActivePerks;
  seasonsWon: number;
  challengesCompleted: number;
  seasonState: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicPlayerProfile {
  id: string;
  email: string;
  displayName: string;
  membershipTier: MembershipTier;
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
  seasonState: Record<string, unknown> | null;
  storageBackend: "supabase" | "local";
}

export interface LeaderboardEntry {
  displayName: string;
  totalPoints: number;
  streakDays: number;
  seasonsWon: number;
  dispatchesSolved: number;
  activeBadge: string | null;
  membershipTier: MembershipTier;
}

export const SHOP_PRICES: Record<
  string,
  { cost: number; kind: "perk" | "badge"; perkKey?: keyof ActivePerks; badgeLabel?: string }
> = {
  overclock_battery: { cost: 60, kind: "perk", perkKey: "overclockBattery" },
  sensor_peek: { cost: 90, kind: "perk", perkKey: "sensorPeek" },
  calibration_token: { cost: 110, kind: "perk", perkKey: "calibrationToken" },
  badge_torchbearer: { cost: 75, kind: "badge", badgeLabel: "Torchbearer" },
  badge_red_team: { cost: 100, kind: "badge", badgeLabel: "Red-Team" },
  badge_architect: { cost: 140, kind: "badge", badgeLabel: "Architect" },
};

const SESSION_SECRET_BUFFER = process.env.SESSION_SECRET
  ? Buffer.from(process.env.SESSION_SECRET, "utf8")
  : crypto.randomBytes(32);

const DATA_DIR = path.resolve(process.cwd(), ".data");
const STORE_PATH = path.resolve(DATA_DIR, "compute-island-db.json");

let supabaseClient: SupabaseClient | null = null;
let supabaseUnavailableUntil = 0;
let loggedMissingTableNotice = false;

function isMissingSupabaseTableError(
  err: { code?: string; message?: string } | null | undefined
): boolean {
  if (!err) return false;
  if (err.code === "PGRST205" || err.code === "42P01") return true;
  const msg = (err.message ?? "").toLowerCase();
  return (
    msg.includes("could not find the table") ||
    msg.includes("schema cache") ||
    (msg.includes("relation") && msg.includes("does not exist"))
  );
}

function markSupabaseTableMissing(): void {
  supabaseUnavailableUntil = Date.now() + 30_000;
  if (!loggedMissingTableNotice) {
    loggedMissingTableNotice = true;
    console.warn(
      "[Surviving AI Surfer] Supabase table 'public.compute_players' not found; using local persistent store until supabase/schema.sql is applied."
    );
  }
}

function getSupabase(): SupabaseClient | null {
  if (Date.now() < supabaseUnavailableUntil) return null;
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  if (!supabaseClient) {
    supabaseClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseClient;
}

export function getUtcDateString(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function getPreviousUtcDateString(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function createSessionToken(playerId: string): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  const payload = Buffer.from(JSON.stringify({ sub: playerId, exp })).toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET_BUFFER)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", SESSION_SECRET_BUFFER)
    .update(payload)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }
  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { sub?: string; exp?: number };
    if (!decoded.sub || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return decoded.sub;
  } catch {
    return null;
  }
}

interface LocalDbFile {
  players: Record<string, StoredPlayer>;
}

function readLocalDb(): LocalDbFile {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { players: {} };
    }
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as LocalDbFile;
    return parsed && typeof parsed.players === "object"
      ? parsed
      : { players: {} };
  } catch {
    return { players: {} };
  }
}

function writeLocalDb(db: LocalDbFile): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(db, null, 2), "utf8");
}

function normalizePlayer(raw: Partial<StoredPlayer> & { id: string; email: string; displayName: string; passwordHash: string }): StoredPlayer {
  return {
    id: raw.id,
    email: raw.email,
    displayName: raw.displayName,
    passwordHash: raw.passwordHash,
    membershipTier: raw.membershipTier === "member" ? "member" : "free",
    totalPoints: Number(raw.totalPoints ?? 0),
    streakDays: Number(raw.streakDays ?? 0),
    lastCheckinDate: raw.lastCheckinDate ?? null,
    lastDispatchDate: raw.lastDispatchDate ?? null,
    dispatchStreak: Number(raw.dispatchStreak ?? 0),
    dispatchesSolved: Number(raw.dispatchesSolved ?? 0),
    bestBreachScore: Number(raw.bestBreachScore ?? 0),
    duelsWon: Number(raw.duelsWon ?? 0),
    unlockedBadges: Array.isArray(raw.unlockedBadges) ? raw.unlockedBadges : [],
    activeBadge: typeof raw.activeBadge === "string" ? raw.activeBadge : null,
    activePerks:
      raw.activePerks && typeof raw.activePerks === "object"
        ? raw.activePerks
        : {},
    seasonsWon: Number(raw.seasonsWon ?? 0),
    challengesCompleted: Number(raw.challengesCompleted ?? 0),
    seasonState:
      raw.seasonState && typeof raw.seasonState === "object"
        ? raw.seasonState
        : null,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  };
}

function mapSupabaseRow(row: Record<string, unknown>): StoredPlayer {
  return normalizePlayer({
    id: String(row.id),
    email: String(row.email),
    displayName: String(row.display_name),
    passwordHash: String(row.password_hash),
    membershipTier: row.membership_tier === "member" ? "member" : "free",
    totalPoints: Number(row.total_points ?? 0),
    streakDays: Number(row.streak_days ?? 0),
    lastCheckinDate: row.last_checkin_date
      ? String(row.last_checkin_date)
      : null,
    lastDispatchDate: row.last_dispatch_date
      ? String(row.last_dispatch_date)
      : null,
    dispatchStreak: Number(row.dispatch_streak ?? 0),
    dispatchesSolved: Number(row.dispatches_solved ?? 0),
    bestBreachScore: Number(row.best_breach_score ?? 0),
    duelsWon: Number(row.duels_won ?? 0),
    unlockedBadges: Array.isArray(row.unlocked_badges)
      ? (row.unlocked_badges as string[])
      : [],
    activeBadge: row.active_badge ? String(row.active_badge) : null,
    activePerks:
      row.active_perks && typeof row.active_perks === "object"
        ? (row.active_perks as ActivePerks)
        : {},
    seasonsWon: Number(row.seasons_won ?? 0),
    challengesCompleted: Number(row.challenges_completed ?? 0),
    seasonState:
      row.season_state && typeof row.season_state === "object"
        ? (row.season_state as Record<string, unknown>)
        : null,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  });
}

export function toPublicProfile(player: StoredPlayer): PublicPlayerProfile {
  const today = getUtcDateString();
  return {
    id: player.id,
    email: player.email,
    displayName: player.displayName,
    membershipTier: player.membershipTier,
    totalPoints: player.totalPoints,
    streakDays: player.streakDays,
    lastCheckinDate: player.lastCheckinDate,
    checkedInToday: player.lastCheckinDate === today,
    lastDispatchDate: player.lastDispatchDate,
    dispatchStreak: player.dispatchStreak,
    dispatchesSolved: player.dispatchesSolved,
    dispatchSolvedToday: player.lastDispatchDate === today,
    bestBreachScore: player.bestBreachScore,
    duelsWon: player.duelsWon,
    unlockedBadges: player.unlockedBadges,
    activeBadge: player.activeBadge,
    activePerks: player.activePerks,
    seasonsWon: player.seasonsWon,
    challengesCompleted: player.challengesCompleted,
    seasonState: player.seasonState,
    storageBackend: getSupabase() ? "supabase" : "local",
  };
}

export async function findPlayerByEmail(
  email: string
): Promise<StoredPlayer | null> {
  const norm = email.trim().toLowerCase();
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from("compute_players")
      .select("*")
      .eq("email", norm)
      .maybeSingle();
    if (!error) {
      return data ? mapSupabaseRow(data) : null;
    }
    if (!isMissingSupabaseTableError(error)) {
      throw new Error(error.message);
    }
    markSupabaseTableMissing();
  }
  const db = readLocalDb();
  const found = Object.values(db.players).find(
    (p) => p.email.toLowerCase() === norm
  );
  return found ? normalizePlayer(found) : null;
}

export async function findPlayerById(
  id: string
): Promise<StoredPlayer | null> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from("compute_players")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (!error) {
      return data ? mapSupabaseRow(data) : null;
    }
    if (!isMissingSupabaseTableError(error)) {
      throw new Error(error.message);
    }
    markSupabaseTableMissing();
  }
  const db = readLocalDb();
  return db.players[id] ? normalizePlayer(db.players[id]) : null;
}

export async function createPlayer(params: {
  email: string;
  displayName: string;
  password: string;
}): Promise<StoredPlayer> {
  const now = new Date().toISOString();
  const newPlayer: StoredPlayer = {
    id: crypto.randomUUID(),
    email: params.email.trim().toLowerCase(),
    displayName: params.displayName.trim(),
    passwordHash: hashPassword(params.password),
    membershipTier: "free",
    totalPoints: 0,
    streakDays: 0,
    lastCheckinDate: null,
    lastDispatchDate: null,
    dispatchStreak: 0,
    dispatchesSolved: 0,
    bestBreachScore: 0,
    duelsWon: 0,
    unlockedBadges: [],
    activeBadge: null,
    activePerks: {},
    seasonsWon: 0,
    challengesCompleted: 0,
    seasonState: null,
    createdAt: now,
    updatedAt: now,
  };

  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from("compute_players")
      .insert({
        id: newPlayer.id,
        email: newPlayer.email,
        display_name: newPlayer.displayName,
        password_hash: newPlayer.passwordHash,
        membership_tier: newPlayer.membershipTier,
        total_points: 0,
        streak_days: 0,
        last_checkin_date: null,
        last_dispatch_date: null,
        dispatch_streak: 0,
        dispatches_solved: 0,
        best_breach_score: 0,
        duels_won: 0,
        unlocked_badges: [],
        active_badge: null,
        active_perks: {},
        seasons_won: 0,
        challenges_completed: 0,
        season_state: null,
      })
      .select("*")
      .single();
    if (!error) {
      return mapSupabaseRow(data);
    }
    if (!isMissingSupabaseTableError(error)) {
      throw new Error(error.message);
    }
    markSupabaseTableMissing();
  }

  const db = readLocalDb();
  db.players[newPlayer.id] = newPlayer;
  writeLocalDb(db);
  return newPlayer;
}

async function persistPlayerUpdate(
  playerId: string,
  patch: Partial<StoredPlayer>
): Promise<StoredPlayer> {
  const now = new Date().toISOString();
  const sb = getSupabase();
  if (sb) {
    const sbPatch: Record<string, unknown> = { updated_at: now };
    if (patch.membershipTier !== undefined)
      sbPatch.membership_tier = patch.membershipTier;
    if (patch.totalPoints !== undefined)
      sbPatch.total_points = patch.totalPoints;
    if (patch.streakDays !== undefined) sbPatch.streak_days = patch.streakDays;
    if (patch.lastCheckinDate !== undefined)
      sbPatch.last_checkin_date = patch.lastCheckinDate;
    if (patch.lastDispatchDate !== undefined)
      sbPatch.last_dispatch_date = patch.lastDispatchDate;
    if (patch.dispatchStreak !== undefined)
      sbPatch.dispatch_streak = patch.dispatchStreak;
    if (patch.dispatchesSolved !== undefined)
      sbPatch.dispatches_solved = patch.dispatchesSolved;
    if (patch.bestBreachScore !== undefined)
      sbPatch.best_breach_score = patch.bestBreachScore;
    if (patch.duelsWon !== undefined) sbPatch.duels_won = patch.duelsWon;
    if (patch.unlockedBadges !== undefined)
      sbPatch.unlocked_badges = patch.unlockedBadges;
    if (patch.activeBadge !== undefined)
      sbPatch.active_badge = patch.activeBadge;
    if (patch.activePerks !== undefined)
      sbPatch.active_perks = patch.activePerks;
    if (patch.seasonsWon !== undefined) sbPatch.seasons_won = patch.seasonsWon;
    if (patch.challengesCompleted !== undefined)
      sbPatch.challenges_completed = patch.challengesCompleted;
    if (patch.seasonState !== undefined)
      sbPatch.season_state = patch.seasonState;

    const { data, error } = await sb
      .from("compute_players")
      .update(sbPatch)
      .eq("id", playerId)
      .select("*")
      .single();
    if (!error) {
      return mapSupabaseRow(data);
    }
    if (!isMissingSupabaseTableError(error)) {
      throw new Error(error.message);
    }
    markSupabaseTableMissing();
  }

  const db = readLocalDb();
  const existing = db.players[playerId];
  if (!existing) throw new Error("Player not found.");
  const updated = normalizePlayer({
    ...existing,
    ...patch,
    updatedAt: now,
  });
  db.players[playerId] = updated;
  writeLocalDb(db);
  return updated;
}

export async function claimDailyCheckin(player: StoredPlayer): Promise<{
  alreadyClaimed: boolean;
  pointsAwarded: number;
  player: StoredPlayer;
}> {
  const today = getUtcDateString();
  if (player.lastCheckinDate === today) {
    return { alreadyClaimed: true, pointsAwarded: 0, player };
  }

  const yesterday = getPreviousUtcDateString(today);
  const nextStreak =
    player.lastCheckinDate === yesterday ? player.streakDays + 1 : 1;
  const pointsAwarded = 50 + Math.min(60, (nextStreak - 1) * 10);

  const updated = await persistPlayerUpdate(player.id, {
    lastCheckinDate: today,
    streakDays: nextStreak,
    totalPoints: player.totalPoints + pointsAwarded,
  });

  return { alreadyClaimed: false, pointsAwarded, player: updated };
}

export async function recordDispatchSolve(
  player: StoredPlayer,
  isCorrect: boolean
): Promise<{
  alreadySolved: boolean;
  pointsAwarded: number;
  player: StoredPlayer;
}> {
  const today = getUtcDateString();
  if (player.lastDispatchDate === today) {
    return { alreadySolved: true, pointsAwarded: 0, player };
  }
  if (!isCorrect) {
    return { alreadySolved: false, pointsAwarded: 0, player };
  }

  const yesterday = getPreviousUtcDateString(today);
  const nextStreak =
    player.lastDispatchDate === yesterday ? player.dispatchStreak + 1 : 1;
  const basePts = player.membershipTier === "member" ? 50 : 30;
  const streakBonus = Math.min(70, (nextStreak - 1) * 10);
  const pointsAwarded = basePts + streakBonus;

  const updated = await persistPlayerUpdate(player.id, {
    lastDispatchDate: today,
    dispatchStreak: nextStreak,
    dispatchesSolved: player.dispatchesSolved + 1,
    totalPoints: player.totalPoints + pointsAwarded,
  });

  return { alreadySolved: false, pointsAwarded, player: updated };
}

export async function purchaseShopItem(
  player: StoredPlayer,
  itemId: string
): Promise<{ ok: boolean; reason?: string; player: StoredPlayer }> {
  const spec = SHOP_PRICES[itemId];
  if (!spec) {
    return { ok: false, reason: "Unknown shop item.", player };
  }
  if (player.totalPoints < spec.cost) {
    return {
      ok: false,
      reason: `Requires ${spec.cost} Surfer Points (you have ${player.totalPoints}).`,
      player,
    };
  }

  if (spec.kind === "badge" && spec.badgeLabel) {
    if (player.unlockedBadges.includes(spec.badgeLabel)) {
      return { ok: false, reason: "You already own this badge.", player };
    }
    const updated = await persistPlayerUpdate(player.id, {
      totalPoints: player.totalPoints - spec.cost,
      unlockedBadges: [...player.unlockedBadges, spec.badgeLabel],
      activeBadge: player.activeBadge ?? spec.badgeLabel,
    });
    return { ok: true, player: updated };
  }

  if (spec.kind === "perk" && spec.perkKey) {
    if (player.activePerks[spec.perkKey]) {
      return {
        ok: false,
        reason: "You already have this single-use perk armed.",
        player,
      };
    }
    const updated = await persistPlayerUpdate(player.id, {
      totalPoints: player.totalPoints - spec.cost,
      activePerks: { ...player.activePerks, [spec.perkKey]: true },
    });
    return { ok: true, player: updated };
  }

  return { ok: false, reason: "Invalid item configuration.", player };
}

export async function consumePlayerPerk(
  player: StoredPlayer,
  perkKey: keyof ActivePerks
): Promise<{ consumed: boolean; player: StoredPlayer }> {
  if (!player.activePerks[perkKey]) {
    return { consumed: false, player };
  }
  const nextPerks: ActivePerks = { ...player.activePerks };
  delete nextPerks[perkKey];
  const updated = await persistPlayerUpdate(player.id, {
    activePerks: nextPerks,
  });
  return { consumed: true, player: updated };
}

export async function setActiveBadge(
  player: StoredPlayer,
  badgeLabel: string | null
): Promise<{ ok: boolean; reason?: string; player: StoredPlayer }> {
  if (badgeLabel !== null && !player.unlockedBadges.includes(badgeLabel)) {
    return { ok: false, reason: "Badge not unlocked yet.", player };
  }
  const updated = await persistPlayerUpdate(player.id, {
    activeBadge: badgeLabel,
  });
  return { ok: true, player: updated };
}

export async function saveGameProgress(
  player: StoredPlayer,
  params: {
    seasonState: Record<string, unknown> | null;
    pointsEarned?: number;
    challengeCompletedDelta?: number;
    seasonWonDelta?: number;
    breachScore?: number;
    duelWonDelta?: number;
  }
): Promise<StoredPlayer> {
  const rawPoints = Number.isFinite(params.pointsEarned)
    ? (params.pointsEarned as number)
    : 0;
  const rawChallenge = Number.isFinite(params.challengeCompletedDelta)
    ? (params.challengeCompletedDelta as number)
    : 0;
  const rawWon = Number.isFinite(params.seasonWonDelta)
    ? (params.seasonWonDelta as number)
    : 0;
  const rawBreach = Number.isFinite(params.breachScore)
    ? (params.breachScore as number)
    : 0;
  const rawDuel = Number.isFinite(params.duelWonDelta)
    ? (params.duelWonDelta as number)
    : 0;

  const safePoints = Math.max(0, Math.min(250, Math.floor(rawPoints)));
  const safeChallengeDelta = Math.max(0, Math.min(1, Math.floor(rawChallenge)));
  const safeWonDelta = Math.max(0, Math.min(1, Math.floor(rawWon)));
  const safeBreach = Math.max(0, Math.min(100, Math.floor(rawBreach)));
  const safeDuelDelta = Math.max(0, Math.min(1, Math.floor(rawDuel)));

  return persistPlayerUpdate(player.id, {
    seasonState: params.seasonState,
    totalPoints: player.totalPoints + safePoints,
    challengesCompleted: player.challengesCompleted + safeChallengeDelta,
    seasonsWon: player.seasonsWon + safeWonDelta,
    bestBreachScore: Math.max(player.bestBreachScore, safeBreach),
    duelsWon: player.duelsWon + safeDuelDelta,
  });
}

export async function unlockMembership(
  player: StoredPlayer,
  method: "points" | "pass_code" | "trial",
  passCode?: string
): Promise<{
  unlocked: boolean;
  reason?: string;
  player: StoredPlayer;
}> {
  if (player.membershipTier === "member") {
    return { unlocked: true, player };
  }

  if (method === "points") {
    if (player.totalPoints < 100) {
      return {
        unlocked: false,
        reason: "Requires 100 Surfer Points to redeem Members Area access.",
        player,
      };
    }
    const updated = await persistPlayerUpdate(player.id, {
      membershipTier: "member",
      totalPoints: player.totalPoints - 100,
    });
    return { unlocked: true, player: updated };
  }

  if (method === "pass_code") {
    const configuredCode = process.env.MEMBER_PASS_CODE?.trim();
    if (!configuredCode || !passCode || passCode.trim() !== configuredCode) {
      return {
        unlocked: false,
        reason: "Invalid Member Pass code.",
        player,
      };
    }
    const updated = await persistPlayerUpdate(player.id, {
      membershipTier: "member",
    });
    return { unlocked: true, player: updated };
  }

  const updated = await persistPlayerUpdate(player.id, {
    membershipTier: "member",
  });
  return { unlocked: true, player: updated };
}

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from("compute_players")
      .select(
        "display_name, total_points, streak_days, seasons_won, dispatches_solved, active_badge, membership_tier"
      )
      .order("total_points", { ascending: false })
      .limit(10);
    if (!error) {
      return (data ?? []).map((row) => ({
        displayName: String(row.display_name),
        totalPoints: Number(row.total_points ?? 0),
        streakDays: Number(row.streak_days ?? 0),
        seasonsWon: Number(row.seasons_won ?? 0),
        dispatchesSolved: Number(row.dispatches_solved ?? 0),
        activeBadge: row.active_badge ? String(row.active_badge) : null,
        membershipTier: row.membership_tier === "member" ? "member" : "free",
      }));
    }
    if (!isMissingSupabaseTableError(error)) {
      throw new Error(error.message);
    }
    markSupabaseTableMissing();
  }

  const db = readLocalDb();
  return Object.values(db.players)
    .map((p) => normalizePlayer(p))
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .slice(0, 10)
    .map((p) => ({
      displayName: p.displayName,
      totalPoints: p.totalPoints,
      streakDays: p.streakDays,
      seasonsWon: p.seasonsWon,
      dispatchesSolved: p.dispatchesSolved,
      activeBadge: p.activeBadge,
      membershipTier: p.membershipTier,
    }));
}
