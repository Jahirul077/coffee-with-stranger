import type { AppState } from "@/types/coffee";
import { createInitialState } from "./seed";

const STORAGE_KEY = "cws_web_state_v2";
const CHANNEL_NAME = "cws_sync_channel_v2";

export function loadAppState(): AppState {
  if (typeof window === "undefined") {
    return createInitialState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== "object" || !parsed.myProfile || !Array.isArray(parsed.peers)) {
      return createInitialState();
    }
    const fallback = createInitialState();
    return {
      ...fallback,
      ...parsed,
      locale: parsed.locale === "bn" ? "bn" : "en",
      theme: parsed.theme === "dark" ? "dark" : "light",
      myProfile: {
        ...fallback.myProfile,
        ...parsed.myProfile,
        photos: Array.isArray(parsed.myProfile.photos)
          ? parsed.myProfile.photos.slice(0, 12)
          : fallback.myProfile.photos,
        hobbies: Array.isArray(parsed.myProfile.hobbies)
          ? parsed.myProfile.hobbies
          : fallback.myProfile.hobbies,
      },
      blockedIds: Array.isArray(parsed.blockedIds) ? parsed.blockedIds : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      requests: Array.isArray(parsed.requests) ? parsed.requests : fallback.requests,
    };
  } catch {
    return createInitialState();
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === "undefined") return;
  try {
    const payload = { ...state, updatedAt: Date.now() };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    try {
      const compact: AppState = {
        ...state,
        myProfile: {
          ...state.myProfile,
          photos: state.myProfile.photos.slice(0, 10),
        },
        updatedAt: Date.now(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // ignore if storage blocked
    }
  }
}

export function resetAppState(): AppState {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return createInitialState();
}

export type SyncMessage =
  | { type: "STATE_UPDATED"; at: number }
  | { type: "EMERGENCY_STOP"; at: number };

export function createSyncChannel(onMessage: (msg: SyncMessage) => void) {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return {
      post: () => {},
      close: () => {},
    };
  }
  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.onmessage = (event) => {
    const data = event.data as SyncMessage;
    if (data && typeof data === "object" && (data.type === "STATE_UPDATED" || data.type === "EMERGENCY_STOP")) {
      onMessage(data);
    }
  };
  return {
    post: (msg: SyncMessage) => {
      try {
        channel.postMessage(msg);
      } catch {
        // ignore closed channel
      }
    },
    close: () => channel.close(),
  };
}
