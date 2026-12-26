import type {
  CoffeeOrder,
  GeoPoint,
  PhotoItem,
  PublicCafe,
  UserProfile,
} from "@/types/coffee";

export interface DbUser {
  id: string;
  email: string;
  passwordHash: string; // scrypt salt:hash
  name: string;
  age: number;
  area: string;
  bio: string;
  coffeePreference: CoffeeOrder;
  mood: UserProfile["mood"];
  hobbies: string[];
  photos: PhotoItem[];
  isOnline: boolean;
  sessionExpiresAt: number; // epoch ms
  radiusKm: number;
  location: GeoPoint | null;
  gpsMode: "real" | "manual";
  blockedIds: string[];
  createdAt: number;
  updatedAt: number;
  lastSeenAt: number;
}

export type DbRequestStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "cancelled"
  | "ended";

export interface DbRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  presetSlot: "now" | "in_30m" | "in_1h" | "today_evening";
  status: DbRequestStatus;
  selectedCafeId?: string;
  createdAt: number;
  updatedAt: number;
  /** Who triggered the last cancel/decline/end action */
  actedByUserId?: string;
}

export type NotificationKind =
  | "request_received"
  | "request_accepted"
  | "request_declined"
  | "request_cancelled"
  | "meetup_ended";

export interface DbNotification {
  id: string;
  userId: string;
  kind: NotificationKind;
  requestId?: string;
  titleEn: string;
  titleBn: string;
  messageEn: string;
  messageBn: string;
  read: boolean;
  createdAt: number;
}

export interface DbReport {
  id: string;
  reporterId: string;
  targetUserId: string;
  reason: "fake_profile" | "uncomfortable" | "unsafe_location" | "spam" | "other";
  createdAt: number;
}

export interface DatabaseSnapshot {
  users: DbUser[];
  requests: DbRequest[];
  notifications: DbNotification[];
  reports: DbReport[];
}

/**
 * STRICT PRIVACY TEASER returned BEFORE a mutual match ("accepted").
 * Deliberately omits name, age, bio, photos, and exact coordinates!
 */
export interface LockedPeerPreview {
  id: string;
  alias: string;
  area: string;
  coffeePreference: CoffeeOrder;
  mood: UserProfile["mood"];
  hobbies: string[];
  photoCount: number;
  fuzzyDistanceKm: number;
  bearing: number;
  availableMinutesLeft: number;
  isLocked: true;
  gpsMode: "real" | "manual";
  hasLocation: boolean;
  request?: {
    id: string;
    direction: "incoming" | "outgoing";
    status: "pending";
    presetSlot: DbRequest["presetSlot"];
    createdAt: number;
  };
}

/**
 * FULL PROFILE unlocked ONLY AFTER mutual match (status === "accepted").
 */
export interface MatchedPeerPayload {
  requestId: string;
  presetSlot: DbRequest["presetSlot"];
  selectedCafeId?: string;
  matchedAt: number;
  peer: {
    id: string;
    name: string;
    age: number;
    area: string;
    bio: string;
    coffeePreference: CoffeeOrder;
    mood: UserProfile["mood"];
    hobbies: string[];
    photos: PhotoItem[];
    location: GeoPoint | null;
    gpsMode: "real" | "manual";
    lastSeenAt: number;
  };
}

export interface LiveStateResponse {
  serverTime: number;
  me: {
    id: string;
    email: string;
    name: string;
    age: number;
    area: string;
    bio: string;
    coffeePreference: CoffeeOrder;
    mood: UserProfile["mood"];
    hobbies: string[];
    photos: PhotoItem[];
    isOnline: boolean;
    sessionSecondsLeft: number;
    radiusKm: number;
    location: GeoPoint | null;
    gpsMode: "real" | "manual";
    blockedUsers: Array<{ id: string; alias: string; name?: string }>;
  };
  nearby: LockedPeerPreview[];
  incomingRequests: Array<{
    id: string;
    peerId: string;
    alias: string;
    area: string;
    coffeePreference: CoffeeOrder;
    mood: UserProfile["mood"];
    hobbies: string[];
    photoCount: number;
    fuzzyDistanceKm: number | null;
    presetSlot: DbRequest["presetSlot"];
    createdAt: number;
  }>;
  sentRequests: Array<{
    id: string;
    peerId: string;
    alias: string;
    area: string;
    coffeePreference: CoffeeOrder;
    mood: UserProfile["mood"];
    photoCount: number;
    fuzzyDistanceKm: number | null;
    presetSlot: DbRequest["presetSlot"];
    createdAt: number;
  }>;
  matches: MatchedPeerPayload[];
  history: Array<{
    id: string;
    alias: string;
    direction: "incoming" | "outgoing";
    status: "declined" | "cancelled" | "ended";
    actedByMe: boolean;
    updatedAt: number;
  }>;
  notifications: DbNotification[];
  cafes: PublicCafe[];
  onlineUsersCount: number;
}
