import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { CoffeeOrder, GeoPoint, PhotoItem, UserProfile } from "@/types/coffee";
import { bearingRadians, haversineDistanceKm, isValidGeoPoint } from "@/lib/geo";
import { buildCafesAround } from "@/lib/seed";
import type {
  DatabaseSnapshot,
  DbNotification,
  DbReport,
  DbRequest,
  DbUser,
  LiveStateResponse,
  LockedPeerPreview,
  MatchedPeerPayload,
} from "./types";

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

const ONLINE_TTL_MS = 60 * 60 * 1000; // 60 minutes auto-expiry
const MAX_PHOTOS = 12;
const MAX_PHOTO_DATA_URL_LEN = 380_000; // ~280 KB base64 each max

const VALID_COFFEE_ORDERS = new Set<CoffeeOrder>([
  "espresso",
  "latte",
  "cappuccino",
  "cold_brew",
  "pour_over",
  "mocha",
  "chai",
]);

const VALID_MOODS = new Set<UserProfile["mood"]>([
  "casual",
  "work_break",
  "new_in_town",
  "deep_talks",
  "quick_cup",
]);

const VALID_SLOTS = new Set<DbRequest["presetSlot"]>([
  "now",
  "in_30m",
  "in_1h",
  "today_evening",
]);

const globalForDb = globalThis as unknown as {
  __cwsDb?: DatabaseSnapshot;
  __cwsSaveTimer?: ReturnType<typeof setTimeout> | null;
};

function loadDbFromDisk(): DatabaseSnapshot {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, "utf8");
      const parsed = JSON.parse(raw) as Partial<DatabaseSnapshot>;
      if (parsed && Array.isArray(parsed.users)) {
        return {
          users: parsed.users,
          requests: Array.isArray(parsed.requests) ? parsed.requests : [],
          notifications: Array.isArray(parsed.notifications)
            ? parsed.notifications
            : [],
          reports: Array.isArray(parsed.reports) ? parsed.reports : [],
        };
      }
    }
  } catch (err) {
    console.error("Failed to read db.json, initializing fresh store:", err);
  }
  return {
    users: [],
    requests: [],
    notifications: [],
    reports: [],
  };
}

export function getDb(): DatabaseSnapshot {
  if (!globalForDb.__cwsDb) {
    globalForDb.__cwsDb = loadDbFromDisk();
  }
  return globalForDb.__cwsDb;
}

function flushDbNow(): void {
  if (!globalForDb.__cwsDb) return;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(globalForDb.__cwsDb), "utf8");
    fs.renameSync(tmpPath, DB_PATH);
  } catch (err) {
    console.error("Failed to persist db.json:", err);
  }
}

export function scheduleSave(): void {
  if (globalForDb.__cwsSaveTimer) return;
  globalForDb.__cwsSaveTimer = setTimeout(() => {
    globalForDb.__cwsSaveTimer = null;
    flushDbNow();
  }, 150);
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

/**
 * Deterministic anonymous alias shown BEFORE matching (never reveals real name!).
 */
export function makeAnonymousAlias(userId: string): string {
  const hash = crypto.createHash("sha256").update(userId).digest();
  const num = 1000 + (hash.readUInt16BE(0) % 9000);
  return `Coffee Seeker #${num}`;
}

export function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function sanitizePhotos(raw: unknown): PhotoItem[] {
  if (!Array.isArray(raw)) return [];
  const clean: PhotoItem[] = [];
  for (const item of raw.slice(0, MAX_PHOTOS)) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Partial<PhotoItem>;
    const url = typeof obj.url === "string" ? obj.url : "";
    const isAllowedDataUrl =
      url.startsWith("data:image/jpeg;base64,") ||
      url.startsWith("data:image/png;base64,") ||
      url.startsWith("data:image/webp;base64,");
    if (!isAllowedDataUrl) continue;
    if (url.length > MAX_PHOTO_DATA_URL_LEN) continue;

    clean.push({
      id: typeof obj.id === "string" && obj.id ? obj.id.slice(0, 40) : newId("ph"),
      url,
      caption: cleanText(obj.caption, 40),
      isUploaded: true,
      exifStripped: true,
    });
  }
  return clean;
}

export function validateCoffeeOrder(val: unknown): CoffeeOrder {
  if (typeof val === "string" && VALID_COFFEE_ORDERS.has(val as CoffeeOrder)) {
    return val as CoffeeOrder;
  }
  return "latte";
}

export function validateMood(val: unknown): UserProfile["mood"] {
  if (typeof val === "string" && VALID_MOODS.has(val as UserProfile["mood"])) {
    return val as UserProfile["mood"];
  }
  return "casual";
}

export function validateSlot(val: unknown): DbRequest["presetSlot"] {
  if (typeof val === "string" && VALID_SLOTS.has(val as DbRequest["presetSlot"])) {
    return val as DbRequest["presetSlot"];
  }
  return "now";
}

export function findUserByEmail(email: string): DbUser | undefined {
  const normalized = email.trim().toLowerCase();
  return getDb().users.find((u) => u.email === normalized);
}

export function findUserById(userId: string): DbUser | undefined {
  return getDb().users.find((u) => u.id === userId);
}

function fuzzyRoundKm(km: number): number {
  if (km < 1) return Math.max(0.4, Math.round(km * 5) / 5);
  return Math.round(km * 10) / 10;
}

function expireOldSessions(now: number): void {
  const db = getDb();
  let changed = false;
  for (const user of db.users) {
    if (user.isOnline && user.sessionExpiresAt <= now) {
      user.isOnline = false;
      changed = true;
    }
  }
  if (changed) scheduleSave();
}

export function pushNotification(params: {
  userId: string;
  kind: DbNotification["kind"];
  requestId?: string;
  titleEn: string;
  titleBn: string;
  messageEn: string;
  messageBn: string;
}): DbNotification {
  const db = getDb();
  const note: DbNotification = {
    id: newId("ntf"),
    userId: params.userId,
    kind: params.kind,
    requestId: params.requestId,
    titleEn: params.titleEn,
    titleBn: params.titleBn,
    messageEn: params.messageEn,
    messageBn: params.messageBn,
    read: false,
    createdAt: Date.now(),
  };
  db.notifications.unshift(note);
  // Keep latest 150 notifications total so db.json stays compact
  if (db.notifications.length > 150) {
    db.notifications = db.notifications.slice(0, 150);
  }
  scheduleSave();
  return note;
}

function isBlockedEitherWay(a: DbUser, b: DbUser): boolean {
  return a.blockedIds.includes(b.id) || b.blockedIds.includes(a.id);
}

export function buildLiveStateForUser(userId: string): LiveStateResponse | null {
  const now = Date.now();
  expireOldSessions(now);
  const db = getDb();
  const me = db.users.find((u) => u.id === userId);
  if (!me) return null;

  me.lastSeenAt = now;

  const usersById = new Map(db.users.map((u) => [u.id, u]));
  const sessionSecondsLeft = me.isOnline
    ? Math.max(0, Math.round((me.sessionExpiresAt - now) / 1000))
    : 0;

  // All requests involving me
  const myRequests = db.requests.filter(
    (r) => r.fromUserId === me.id || r.toUserId === me.id
  );

  // Active request map by peerId
  const activeReqByPeer = new Map<string, DbRequest>();
  for (const r of myRequests) {
    if (r.status === "pending" || r.status === "accepted") {
      const peerId = r.fromUserId === me.id ? r.toUserId : r.fromUserId;
      activeReqByPeer.set(peerId, r);
    }
  }

  // Nearby LOCKED previews (only users who are online, not blocked, and within radius)
  const nearby: LockedPeerPreview[] = [];
  let onlineUsersCount = 0;

  for (const peer of db.users) {
    if (peer.isOnline) onlineUsersCount++;
    if (peer.id === me.id) continue;
    if (!peer.isOnline) continue;
    if (isBlockedEitherWay(me, peer)) continue;

    // If already accepted match, skip from locked radar list (it's in matches!)
    const existingReq = activeReqByPeer.get(peer.id);
    if (existingReq?.status === "accepted") continue;

    let distKm = 1.2;
    let bearing = (peer.id.charCodeAt(peer.id.length - 1) % 360) * (Math.PI / 180);
    const bothHaveLocation =
      me.location &&
      isValidGeoPoint(me.location) &&
      peer.location &&
      isValidGeoPoint(peer.location);

    if (bothHaveLocation && me.location && peer.location) {
      distKm = haversineDistanceKm(me.location, peer.location);
      if (distKm > me.radiusKm) continue;
      bearing = bearingRadians(me.location, peer.location);
    }

    const minsLeft = Math.max(
      1,
      Math.round((peer.sessionExpiresAt - now) / 60000)
    );

    nearby.push({
      id: peer.id,
      alias: makeAnonymousAlias(peer.id),
      area: peer.area || "Nearby",
      coffeePreference: peer.coffeePreference,
      mood: peer.mood,
      hobbies: peer.hobbies.slice(0, 4),
      photoCount: peer.photos.length,
      fuzzyDistanceKm: fuzzyRoundKm(distKm),
      bearing,
      availableMinutesLeft: minsLeft,
      isLocked: true,
      gpsMode: peer.gpsMode,
      hasLocation: Boolean(peer.location),
      request: existingReq
        ? {
            id: existingReq.id,
            direction: existingReq.fromUserId === me.id ? "outgoing" : "incoming",
            status: "pending",
            presetSlot: existingReq.presetSlot,
            createdAt: existingReq.createdAt,
          }
        : undefined,
    });
  }

  nearby.sort((a, b) => a.fuzzyDistanceKm - b.fuzzyDistanceKm);

  // Incoming & Sent requests — STRICTLY LOCKED (no name, no photos, no exact GPS!)
  const incomingRequests = myRequests
    .filter((r) => r.toUserId === me.id && r.status === "pending")
    .map((r) => {
      const peer = usersById.get(r.fromUserId);
      if (!peer || isBlockedEitherWay(me, peer)) return null;
      const dist =
        me.location && peer.location
          ? fuzzyRoundKm(haversineDistanceKm(me.location, peer.location))
          : null;
      return {
        id: r.id,
        peerId: peer.id,
        alias: makeAnonymousAlias(peer.id),
        area: peer.area || "Nearby",
        coffeePreference: peer.coffeePreference,
        mood: peer.mood,
        hobbies: peer.hobbies.slice(0, 4),
        photoCount: peer.photos.length,
        fuzzyDistanceKm: dist,
        presetSlot: r.presetSlot,
        createdAt: r.createdAt,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.createdAt - a.createdAt);

  const sentRequests = myRequests
    .filter((r) => r.fromUserId === me.id && r.status === "pending")
    .map((r) => {
      const peer = usersById.get(r.toUserId);
      if (!peer || isBlockedEitherWay(me, peer)) return null;
      const dist =
        me.location && peer.location
          ? fuzzyRoundKm(haversineDistanceKm(me.location, peer.location))
          : null;
      return {
        id: r.id,
        peerId: peer.id,
        alias: makeAnonymousAlias(peer.id),
        area: peer.area || "Nearby",
        coffeePreference: peer.coffeePreference,
        mood: peer.mood,
        photoCount: peer.photos.length,
        fuzzyDistanceKm: dist,
        presetSlot: r.presetSlot,
        createdAt: r.createdAt,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.createdAt - a.createdAt);

  // MATCHED peers — FULL PROFILE + EXACT LIVE GPS UNLOCKED!
  const matches: MatchedPeerPayload[] = myRequests
    .filter((r) => r.status === "accepted")
    .map((r) => {
      const peerId = r.fromUserId === me.id ? r.toUserId : r.fromUserId;
      const peer = usersById.get(peerId);
      if (!peer || isBlockedEitherWay(me, peer)) return null;
      return {
        requestId: r.id,
        presetSlot: r.presetSlot,
        selectedCafeId: r.selectedCafeId,
        matchedAt: r.updatedAt,
        peer: {
          id: peer.id,
          name: peer.name,
          age: peer.age,
          area: peer.area,
          bio: peer.bio,
          coffeePreference: peer.coffeePreference,
          mood: peer.mood,
          hobbies: peer.hobbies,
          photos: peer.photos,
          location: peer.location,
          gpsMode: peer.gpsMode,
          lastSeenAt: peer.lastSeenAt,
        },
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.matchedAt - a.matchedAt);

  // Recent cancelled / declined / ended history
  const history = myRequests
    .filter(
      (r) =>
        r.status === "declined" || r.status === "cancelled" || r.status === "ended"
    )
    .slice(0, 20)
    .map((r) => {
      const peerId = r.fromUserId === me.id ? r.toUserId : r.fromUserId;
      return {
        id: r.id,
        alias: makeAnonymousAlias(peerId),
        direction: (r.fromUserId === me.id ? "outgoing" : "incoming") as
          | "incoming"
          | "outgoing",
        status: r.status as "declined" | "cancelled" | "ended",
        actedByMe: r.actedByUserId === me.id,
        updatedAt: r.updatedAt,
      };
    })
    .sort((a, b) => b.updatedAt - a.updatedAt);

  const notifications = db.notifications
    .filter((n) => n.userId === me.id)
    .slice(0, 25);

  const blockedUsers = me.blockedIds.map((bid) => ({
    id: bid,
    alias: makeAnonymousAlias(bid),
  }));

  const cafeCenter: GeoPoint = me.location ?? {
    lat: 23.7937,
    lng: 90.4066,
    updatedAt: now,
  };

  return {
    serverTime: now,
    me: {
      id: me.id,
      email: me.email,
      name: me.name,
      age: me.age,
      area: me.area,
      bio: me.bio,
      coffeePreference: me.coffeePreference,
      mood: me.mood,
      hobbies: me.hobbies,
      photos: me.photos,
      isOnline: me.isOnline,
      sessionSecondsLeft,
      radiusKm: me.radiusKm,
      location: me.location,
      gpsMode: me.gpsMode,
      blockedUsers,
    },
    nearby,
    incomingRequests,
    sentRequests,
    matches,
    history,
    notifications,
    cafes: buildCafesAround(cafeCenter),
    onlineUsersCount,
  };
}

export function createUser(params: {
  email: string;
  passwordHash: string;
  name: string;
  age: number;
  area: string;
}): DbUser {
  const db = getDb();
  const now = Date.now();
  const user: DbUser = {
    id: newId("usr"),
    email: params.email.trim().toLowerCase(),
    passwordHash: params.passwordHash,
    name: cleanText(params.name, 40) || "Coffee Lover",
    age: Math.min(99, Math.max(18, Math.round(params.age) || 22)),
    area: cleanText(params.area, 48) || "City Center",
    bio: "",
    coffeePreference: "latte",
    mood: "casual",
    hobbies: ["Café Hopping", "Traveling"],
    photos: [],
    isOnline: true,
    sessionExpiresAt: now + ONLINE_TTL_MS,
    radiusKm: 10,
    location: null,
    gpsMode: "real",
    blockedIds: [],
    createdAt: now,
    updatedAt: now,
    lastSeenAt: now,
  };
  db.users.push(user);
  scheduleSave();
  return user;
}

export function addSafetyReport(params: {
  reporterId: string;
  targetUserId: string;
  reason: DbReport["reason"];
}): void {
  const db = getDb();
  db.reports.unshift({
    id: newId("rpt"),
    reporterId: params.reporterId,
    targetUserId: params.targetUserId,
    reason: params.reason,
    createdAt: Date.now(),
  });
  scheduleSave();
}

export { ONLINE_TTL_MS, MAX_PHOTOS };
