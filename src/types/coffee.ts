export type Locale = "en" | "bn";

export type ThemeMode = "light" | "dark";

export type AppTab = "radar" | "requests" | "map" | "profile";

export interface LocalizedText {
  en: string;
  bn: string;
}

export interface GeoPoint {
  lat: number;
  lng: number;
  accuracyMeters?: number;
  updatedAt: number;
}

export type CoffeeOrder =
  | "espresso"
  | "latte"
  | "cappuccino"
  | "cold_brew"
  | "pour_over"
  | "mocha"
  | "chai";

export interface PhotoItem {
  id: string;
  url: string;
  caption?: string;
  isUploaded?: boolean;
  exifStripped?: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  nameBn?: string;
  age: number;
  area: string;
  areaBn?: string;
  bio: string;
  bioBn?: string;
  coffeePreference: CoffeeOrder;
  hobbies: string[];
  hobbiesBn?: string[];
  photos: PhotoItem[];
  verified: boolean;
  isDemo?: boolean;
  availableMinutesLeft: number;
  /** Exact location stored locally / only disclosed after mutual match */
  location: GeoPoint;
  /** Visual movement heading for simulated live peer updates (radians) */
  demoBearing?: number;
  /** Distance from user's initial center (km) for demo seeding */
  demoDistanceKm?: number;
  /** Relative mood badge (no free-text chat!) */
  mood: "casual" | "work_break" | "new_in_town" | "deep_talks" | "quick_cup";
  lastActiveAt: number;
}

export type RequestDirection = "incoming" | "outgoing";

export type RequestStatus = "pending" | "accepted" | "declined" | "ended" | "cancelled";

export interface CoffeeRequest {
  id: string;
  peerId: string;
  direction: RequestDirection;
  status: RequestStatus;
  createdAt: number;
  updatedAt: number;
  /** Optional chosen public cafe ID after match */
  selectedCafeId?: string;
  /** Optional preset quick coffee slot label (never free-text chat) */
  presetSlot: "now" | "in_30m" | "in_1h" | "today_evening";
}

export interface PublicCafe {
  id: string;
  name: string;
  area: string;
  rating: number;
  openUntil: string;
  location: GeoPoint;
  tag: string;
}

export interface SafetyReport {
  id: string;
  peerId: string;
  peerName: string;
  reason: "fake_profile" | "uncomfortable" | "unsafe_location" | "spam" | "other";
  createdAt: number;
}

export interface AppState {
  locale: Locale;
  theme: ThemeMode;
  isOnline: boolean;
  /** Seconds remaining in the current auto-expiring coffee session */
  sessionSecondsLeft: number;
  /** Discovery radius in km (1 - 50, default 10) */
  radiusKm: number;
  /** Current user's profile (supports 10-12 photos) */
  myProfile: UserProfile;
  /** Whether real device GPS is actively locked */
  gpsMode: "real" | "demo";
  /** Nearby coffee seekers */
  peers: UserProfile[];
  /** Pending / accepted / ended requests */
  requests: CoffeeRequest[];
  /** Blocked peer IDs (hidden permanently until unblocked) */
  blockedIds: string[];
  /** Safety reports log */
  reports: SafetyReport[];
  /** Nearby safe public cafes generated around current center */
  cafes: PublicCafe[];
  /** Active matched peer ID for mutual live location map */
  activeMatchPeerId: string | null;
  /** Simulate live walking approach for demo matched peer */
  simulatePeerMove: boolean;
  /** Last timestamp when saved */
  updatedAt: number;
}
