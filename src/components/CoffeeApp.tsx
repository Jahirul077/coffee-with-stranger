"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Coffee,
  Globe,
  MapPin,
  MessageSquareOff,
  Moon,
  Radar,
  Sun,
  User,
} from "lucide-react";
import type {
  AppTab,
  CoffeeOrder,
  CoffeeRequest,
  Locale,
  PhotoItem,
  PublicCafe,
  SafetyReport,
  ThemeMode,
  UserProfile,
} from "@/types/coffee";
import type { DbRequest, LiveStateResponse } from "@/lib/server/types";
import { getText } from "@/lib/i18n";
import { buildSafetyShareText } from "@/lib/security";
import { AuthGate } from "./AuthGate";
import { LiveRadarView } from "./LiveRadarView";
import { LiveRequestsView } from "./LiveRequestsView";
import { LiveMapView } from "./LiveMapView";
import { ProfileView } from "./ProfileView";
import { ProfileModal } from "./ProfileModal";

const UI_PREFS_KEY = "cws_ui_prefs_v1";

function loadUiPrefs(): { locale: Locale; theme: ThemeMode } {
  if (typeof window === "undefined") return { locale: "en", theme: "light" };
  try {
    const raw = window.localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return { locale: "en", theme: "light" };
    const parsed = JSON.parse(raw);
    return {
      locale: parsed.locale === "bn" ? "bn" : "en",
      theme: parsed.theme === "dark" ? "dark" : "light",
    };
  } catch {
    return { locale: "en", theme: "light" };
  }
}

export function CoffeeApp() {
  const [locale, setLocale] = useState<Locale>("en");
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [live, setLive] = useState<LiveStateResponse | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [tab, setTab] = useState<AppTab>("radar");
  const [activeMatchPeerId, setActiveMatchPeerId] = useState<string | null>(null);
  const [selectedMatchForModal, setSelectedMatchForModal] = useState<
    LiveStateResponse["matches"][number] | null
  >(null);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const firstSyncRef = useRef(true);
  const gpsWatchRef = useRef<number | null>(null);
  const lastGpsPushRef = useRef<number>(0);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 4200);
  }, []);

  // Load UI prefs & sync html attributes
  useEffect(() => {
    const prefs = loadUiPrefs();
    setLocale(prefs.locale);
    setTheme(prefs.theme);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.lang = locale;
    try {
      window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify({ locale, theme }));
    } catch {
      // ignore
    }
  }, [locale, theme]);

  // Apply fresh server state & fire real-time toast on new Cancel/Decline/Accept alerts
  const applyServerState = useCallback(
    (next: LiveStateResponse) => {
      if (firstSyncRef.current) {
        for (const n of next.notifications) {
          seenNotifIdsRef.current.add(n.id);
        }
        firstSyncRef.current = false;
      } else {
        const fresh = next.notifications.find(
          (n) => !n.read && !seenNotifIdsRef.current.has(n.id)
        );
        for (const n of next.notifications) {
          seenNotifIdsRef.current.add(n.id);
        }
        if (fresh) {
          notify(locale === "en" ? fresh.messageEn : fresh.messageBn);
        }
      }
      setLive(next);
    },
    [locale, notify]
  );

  // Initial session check
  useEffect(() => {
    let active = true;
    fetch("/api/state", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (data.authenticated && data.state) {
          applyServerState(data.state as LiveStateResponse);
        }
        setAuthChecked(true);
      })
      .catch(() => {
        if (active) setAuthChecked(true);
      });
    return () => {
      active = false;
      if (
        gpsWatchRef.current !== null &&
        typeof navigator !== "undefined" &&
        navigator.geolocation
      ) {
        navigator.geolocation.clearWatch(gpsWatchRef.current);
      }
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [applyServerState]);

  // Real-time polling every 2.5s while authenticated (syncs nearby, GPS, cancels & matches)
  useEffect(() => {
    if (!live) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        const data = await res.json();
        if (data.authenticated && data.state) {
          applyServerState(data.state as LiveStateResponse);
        } else if (data.authenticated === false) {
          setLive(null);
        }
      } catch {
        // transient network hiccup; retry on next tick
      }
    }, 2500);
    return () => clearInterval(interval);
  }, [live !== null, applyServerState]); // eslint-disable-line react-hooks/exhaustive-deps

  const pushPresence = useCallback(
    async (patch: {
      isOnline?: boolean;
      radiusKm?: number;
      location?: {
        lat: number;
        lng: number;
        accuracyMeters?: number;
        mode?: "real" | "manual";
      };
    }) => {
      try {
        const res = await fetch("/api/presence", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (res.ok && data.state) applyServerState(data.state);
      } catch {
        notify(locale === "en" ? "Connection issue." : "সংযোগ সমস্যা হয়েছে।");
      }
    },
    [applyServerState, locale, notify]
  );

  // Real device GPS watcher
  const handleRequestRealGps = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      notify(
        locale === "en"
          ? "Browser GPS not available — use the manual test pin."
          : "এই ব্রাউজারে GPS নেই — ম্যানুয়াল টেস্ট পিন ব্যবহার করুন।"
      );
      return;
    }

    if (gpsWatchRef.current !== null) {
      navigator.geolocation.clearWatch(gpsWatchRef.current);
    }

    gpsWatchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        if (now - lastGpsPushRef.current < 2500) return;
        lastGpsPushRef.current = now;
        void pushPresence({
          location: {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracyMeters: Math.round(pos.coords.accuracy),
            mode: "real",
          },
        });
      },
      () => {
        notify(
          locale === "en"
            ? "Location permission denied. Enable GPS or set a manual test pin."
            : "GPS পারমিশন বন্ধ আছে। পারমিশন দিন অথবা ম্যানুয়াল পিন সেট করুন।"
        );
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  }, [locale, notify, pushPresence]);

  const handleSetManualLocation = (lat: number, lng: number) => {
    void pushPresence({
      location: { lat, lng, accuracyMeters: 20, mode: "manual" },
    });
    notify(
      locale === "en" ? "Manual test pin updated!" : "ম্যানুয়াল টেস্ট পিন আপডেট হয়েছে!"
    );
  };

  const handleSendRequest = async (
    peerId: string,
    presetSlot: DbRequest["presetSlot"]
  ) => {
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ peerId, presetSlot }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Could not send request.");
        return;
      }
      if (data.state) applyServerState(data.state);
      notify(
        locale === "en"
          ? "Coffee request sent! Your profile stays locked until accept."
          : "রিকোয়েস্ট পাঠানো হয়েছে! অ্যাক্সেপ্টের আগে আপনার প্রোফাইল লকড থাকবে।"
      );
    } catch {
      notify(locale === "en" ? "Network error." : "নেটওয়ার্ক সমস্যা।");
    }
  };

  const handleRequestAction = async (
    requestId: string,
    action: "accept" | "decline" | "cancel" | "end" | "select_cafe",
    cafeId?: string
  ) => {
    try {
      const res = await fetch(`/api/requests/${requestId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, cafeId }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Action failed.");
        return;
      }
      if (data.state) {
        const next = data.state as LiveStateResponse;
        applyServerState(next);
        if (action === "accept") {
          const match = next.matches.find((m) => m.requestId === requestId);
          if (match) setActiveMatchPeerId(match.peer.id);
          setTab("map");
          notify(
            locale === "en"
              ? "Accepted! Full profile & live GPS unlocked."
              : "অ্যাক্সেপ্ট হয়েছে! ফুল প্রোফাইল ও লাইভ GPS আনলক হয়েছে।"
          );
        } else if (action === "cancel") {
          notify(
            locale === "en"
              ? "Request cancelled. They have been notified."
              : "রিকোয়েস্ট ক্যানসেল করা হয়েছে। অপরজনকে জানানো হয়েছে।"
          );
        } else if (action === "decline") {
          notify(
            locale === "en"
              ? "Request declined. Your profile remained private."
              : "রিকোয়েস্ট বাতিল হয়েছে। আপনার প্রোফাইল গোপন ছিল।"
          );
        } else if (action === "end") {
          notify(
            locale === "en"
              ? "Meetup ended & live location sharing stopped."
              : "মিটআপ শেষ হয়েছে ও লাইভ লোকেশন বন্ধ হয়েছে।"
          );
        }
      }
    } catch {
      notify(locale === "en" ? "Network error." : "নেটওয়ার্ক সমস্যা।");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch("/api/notifications/read", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.state) applyServerState(data.state);
    } catch {
      // ignore
    }
  };

  const handleSaveProfile = async (payload: {
    name: string;
    age: number;
    area: string;
    bio: string;
    coffeePreference: CoffeeOrder;
    mood: UserProfile["mood"];
    hobbies: string[];
    photos: PhotoItem[];
  }) => {
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok && data.state) {
      applyServerState(data.state);
    } else {
      notify(data.error || "Could not save profile.");
    }
  };

  const handleSafety = async (
    action: "block" | "unblock" | "report",
    peerId: string,
    reason?: SafetyReport["reason"]
  ) => {
    const res = await fetch("/api/safety", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, peerId, reason }),
    });
    const data = await res.json();
    if (res.ok && data.state) {
      applyServerState(data.state);
      if (action === "block" || action === "report") {
        notify(
          locale === "en"
            ? "User blocked & live location stopped."
            : "ইউজারকে ব্লক করা হয়েছে ও লোকেশন বন্ধ হয়েছে।"
        );
      }
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    firstSyncRef.current = true;
    seenNotifIdsRef.current.clear();
    setLive(null);
    setTab("radar");
  };

  const handleShareSafety = async (peer: UserProfile, cafe?: PublicCafe) => {
    if (!live?.me.location) return;
    const text = buildSafetyShareText({
      locale,
      myName: live.me.name,
      peerName: peer.name,
      myLocation: live.me.location,
      cafeName: cafe?.name,
    });
    try {
      if (navigator.share) {
        await navigator.share({ title: "Coffee with Stranger", text });
      } else {
        await navigator.clipboard.writeText(text);
        notify(
          locale === "en" ? "Safety check-in copied!" : "সেফটি লিংক কপি হয়েছে!"
        );
      }
    } catch {
      notify(
        locale === "en" ? "Safety check-in copied!" : "সেফটি লিংক কপি হয়েছে!"
      );
    }
  };

  // Convert matched server payloads for LiveMapView & ProfileModal compatibility
  const mappedMatchedPeers = useMemo(() => {
    if (!live) return [];
    const fallbackLoc = live.me.location ?? {
      lat: 23.7937,
      lng: 90.4066,
      updatedAt: live.serverTime,
    };
    return live.matches.map((m) => {
      const peer: UserProfile = {
        id: m.peer.id,
        name: m.peer.name,
        age: m.peer.age,
        area: m.peer.area,
        bio: m.peer.bio,
        coffeePreference: m.peer.coffeePreference,
        mood: m.peer.mood,
        hobbies: m.peer.hobbies,
        photos: m.peer.photos,
        verified: true,
        isDemo: false,
        availableMinutesLeft: 60,
        location: m.peer.location ?? fallbackLoc,
        lastActiveAt: m.peer.lastSeenAt,
      };
      const request: CoffeeRequest = {
        id: m.requestId,
        peerId: m.peer.id,
        direction: "incoming",
        status: "accepted",
        createdAt: m.matchedAt,
        updatedAt: m.matchedAt,
        selectedCafeId: m.selectedCafeId,
        presetSlot: m.presetSlot,
      };
      return { peer, request };
    });
  }, [live]);

  const t = getText(locale);

  if (!authChecked) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)] text-sm text-[var(--fg-muted)]">
        <Coffee className="mr-2 h-5 w-5 animate-pulse text-[var(--accent)]" />
        Loading Coffee with Stranger…
      </div>
    );
  }

  if (!live) {
    return (
      <AuthGate
        locale={locale}
        theme={theme}
        onToggleLocale={() => setLocale((l) => (l === "en" ? "bn" : "en"))}
        onToggleTheme={() => setTheme((th) => (th === "light" ? "dark" : "light"))}
        onAuthenticated={(state) => {
          firstSyncRef.current = true;
          applyServerState(state);
        }}
      />
    );
  }

  const unreadAlerts = live.notifications.filter((n) => !n.read).length;
  const navBadge = live.incomingRequests.length + unreadAlerts;

  const navItems: Array<{
    id: AppTab;
    label: string;
    icon: typeof Radar;
    badge?: number;
    liveDot?: boolean;
  }> = [
    { id: "radar", label: t.tabs.radar, icon: Radar },
    { id: "requests", label: t.tabs.requests, icon: Bell, badge: navBadge },
    {
      id: "map",
      label: t.tabs.map,
      icon: MapPin,
      liveDot: live.matches.length > 0,
    },
    { id: "profile", label: t.tabs.profile, icon: User },
  ];

  const myMapCenter = live.me.location ?? {
    lat: 23.7937,
    lng: 90.4066,
    updatedAt: live.serverTime,
  };

  const selectedModalEntry = selectedMatchForModal
    ? mappedMatchedPeers.find((x) => x.peer.id === selectedMatchForModal.peer.id)
    : null;

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg)] text-[var(--fg)] transition-colors duration-200">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-lg">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setTab("radar")}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-sm">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-bold tracking-tight">
                  {t.appName}
                </span>
                <span className="hidden items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)] sm:inline-flex">
                  <MessageSquareOff className="h-2.5 w-2.5 text-[var(--accent)]" />
                  {t.noChatBadge}
                </span>
              </div>
              <p className="hidden text-[11px] text-[var(--fg-muted)] sm:block">
                {locale === "en"
                  ? "Live server • Profiles locked until accept"
                  : "লাইভ সার্ভার • অ্যাক্সেপ্টের আগে প্রোফাইল লকড"}
              </p>
            </div>
          </button>

          <nav className="hidden items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-1 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-[var(--surface)] text-[var(--fg)] shadow-sm"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${active ? "text-[var(--accent)]" : ""}`}
                  />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                  {item.liveDot && (
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--emerald)]" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void pushPresence({ isOnline: !live.me.isOnline })}
              className={`hidden items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:inline-flex ${
                live.me.isOnline
                  ? "border-[var(--emerald)]/30 bg-[var(--emerald-soft)] text-[var(--emerald-ink)]"
                  : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  live.me.isOnline
                    ? "animate-pulse bg-[var(--emerald)]"
                    : "bg-[var(--fg-soft)]"
                }`}
              />
              <span>
                {live.me.isOnline ? t.radar.scanningOn : t.radar.scanningOff}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLocale((l) => (l === "en" ? "bn" : "en"))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold"
            >
              <Globe className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{locale === "en" ? "বাংলা" : "EN"}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setTheme((th) => (th === "light" ? "dark" : "light"))
              }
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]"
              aria-label="Toggle light and dark mode"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4 text-amber-400" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 pb-24 pt-6 sm:px-6 md:pb-12 lg:px-8">
        {tab === "radar" && (
          <LiveRadarView
            locale={locale}
            isOnline={live.me.isOnline}
            sessionSecondsLeft={live.me.sessionSecondsLeft}
            radiusKm={live.me.radiusKm}
            gpsMode={live.me.gpsMode}
            myLocation={live.me.location}
            nearby={live.nearby}
            incomingPendingCount={live.incomingRequests.length}
            onlineUsersCount={live.onlineUsersCount}
            onToggleOnline={() =>
              void pushPresence({ isOnline: !live.me.isOnline })
            }
            onChangeRadius={(km) => void pushPresence({ radiusKm: km })}
            onRequestRealGps={handleRequestRealGps}
            onSetManualLocation={handleSetManualLocation}
            onSendRequest={(peerId, slot) => void handleSendRequest(peerId, slot)}
            onCancelRequest={(id) => void handleRequestAction(id, "cancel")}
            onAcceptRequest={(id) => void handleRequestAction(id, "accept")}
            onGoRequests={() => setTab("requests")}
            onNotify={notify}
          />
        )}

        {tab === "requests" && (
          <LiveRequestsView
            locale={locale}
            myLocation={live.me.location}
            incomingRequests={live.incomingRequests}
            sentRequests={live.sentRequests}
            matches={live.matches}
            history={live.history}
            notifications={live.notifications}
            onAccept={(id) => void handleRequestAction(id, "accept")}
            onDecline={(id) => void handleRequestAction(id, "decline")}
            onCancel={(id) => void handleRequestAction(id, "cancel")}
            onEndMeetup={(id) => void handleRequestAction(id, "end")}
            onOpenMatchProfile={(match) => setSelectedMatchForModal(match)}
            onOpenLiveMap={(peerId) => {
              setActiveMatchPeerId(peerId);
              setTab("map");
            }}
            onMarkAllRead={() => void handleMarkAllRead()}
          />
        )}

        {tab === "map" && (
          <LiveMapView
            locale={locale}
            myLocation={myMapCenter}
            myPhotoUrl={live.me.photos[0]?.url}
            radiusKm={live.me.radiusKm}
            cafes={live.cafes}
            matchedPeers={mappedMatchedPeers}
            activeMatchPeerId={activeMatchPeerId}
            simulatePeerMove={false}
            onSelectActivePeer={(id) => setActiveMatchPeerId(id)}
            onToggleSimulateMove={() => {}}
            onSelectCafe={(reqId, cafeId) =>
              void handleRequestAction(reqId, "select_cafe", cafeId)
            }
            onEndMeetup={(reqId) => void handleRequestAction(reqId, "end")}
            onShareSafety={handleShareSafety}
            onBlockPeer={(peerId) => void handleSafety("block", peerId)}
            onGoRadar={() => setTab("radar")}
            onOpenProfile={(peer) => {
              const found = live.matches.find((m) => m.peer.id === peer.id);
              if (found) setSelectedMatchForModal(found);
            }}
          />
        )}

        {tab === "profile" && (
          <ProfileView
            locale={locale}
            profile={live.me}
            onSaveProfile={handleSaveProfile}
            onUnblock={(peerId) => void handleSafety("unblock", peerId)}
            onLogout={() => void handleLogout()}
            onNotify={notify}
          />
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-3 left-3 right-3 z-40 grid grid-cols-4 gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 p-1.5 shadow-xl backdrop-blur-md md:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative flex flex-col items-center justify-center rounded-xl py-2 transition ${
                active ? "bg-[var(--accent)] text-white" : "text-[var(--fg-muted)]"
              }`}
            >
              <span className="relative">
                <Icon className="h-[18px] w-[18px]" />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--fg)] px-1 text-[9px] font-bold text-[var(--surface)]">
                    {item.badge}
                  </span>
                )}
                {item.liveDot && (
                  <span className="absolute -right-1.5 -top-1 h-2.5 w-2.5 animate-pulse rounded-full border-2 border-[var(--surface)] bg-[var(--emerald)]" />
                )}
              </span>
              <span className="mt-1 text-[10px] font-semibold leading-none">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Live Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="pointer-events-none fixed bottom-20 left-1/2 z-[120] w-[calc(100%-32px)] max-w-md -translate-x-1/2 rounded-xl border border-white/15 bg-[#0d1117] px-4 py-3 text-center text-xs font-semibold text-white shadow-2xl md:bottom-8"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Profile Modal — ONLY accessible for MUTUALLY MATCHED peers! */}
      <ProfileModal
        peer={selectedModalEntry?.peer ?? null}
        locale={locale}
        myLocation={myMapCenter}
        existingRequest={selectedModalEntry?.request}
        onClose={() => setSelectedMatchForModal(null)}
        onSendRequest={() => {}}
        onAcceptRequest={() => {}}
        onOpenLiveMap={(peerId) => {
          setActiveMatchPeerId(peerId);
          setTab("map");
        }}
        onBlock={(peerId) => void handleSafety("block", peerId)}
        onReport={(peer, reason) => void handleSafety("report", peer.id, reason)}
      />
    </div>
  );
}
