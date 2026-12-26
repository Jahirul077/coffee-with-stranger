"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  BellRing,
  Coffee,
  LocateFixed,
  Navigation,
  Power,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import type { CoffeeRequest, GeoPoint, Locale, UserProfile } from "@/types/coffee";
import {
  bearingRadians,
  formatFuzzyDistance,
  haversineDistanceKm,
} from "@/lib/geo";
import { COFFEE_LABELS, MOOD_LABELS, getText } from "@/lib/i18n";
import { localizedArea, localizedHobbies, localizedName } from "@/lib/localize";
import { SafeImage } from "./SafeImage";

interface RadarViewProps {
  locale: Locale;
  isOnline: boolean;
  sessionSecondsLeft: number;
  radiusKm: number;
  gpsMode: "real" | "demo";
  myLocation: GeoPoint;
  peers: UserProfile[];
  requests: CoffeeRequest[];
  incomingPendingCount: number;
  onToggleOnline: () => void;
  onChangeRadius: (km: number) => void;
  onRequestRealGps: () => void;
  onOpenProfile: (peer: UserProfile) => void;
  onQuickRequest: (peerId: string) => void;
  onGoRequests: () => void;
  onGoMap: () => void;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function RadarView({
  locale,
  isOnline,
  sessionSecondsLeft,
  radiusKm,
  gpsMode,
  myLocation,
  peers,
  requests,
  incomingPendingCount,
  onToggleOnline,
  onChangeRadius,
  onRequestRealGps,
  onOpenProfile,
  onQuickRequest,
  onGoRequests,
  onGoMap,
}: RadarViewProps) {
  const t = getText(locale);

  const nearbyPeers = useMemo(() => {
    return peers
      .map((peer) => {
        const distanceKm = haversineDistanceKm(myLocation, peer.location);
        const bearing = bearingRadians(myLocation, peer.location);
        const req = requests.find(
          (r) =>
            r.peerId === peer.id &&
            (r.status === "pending" || r.status === "accepted")
        );
        return { peer, distanceKm, bearing, req };
      })
      .filter((item) => item.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [peers, myLocation, radiusKm, requests]);

  const sliderPct = ((radiusKm - 1) / 49) * 100;

  return (
    <div className="space-y-6">
      {/* Incoming request banner across full width */}
      {incomingPendingCount > 0 && (
        <motion.button
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={onGoRequests}
          className="flex w-full items-center justify-between rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-5 py-3.5 text-left transition hover:border-[var(--accent)]/60"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-sm">
              <BellRing className="h-4.5 w-4.5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[var(--fg)]">
                {t.radar.incomingAlert}
              </p>
              <p className="text-xs text-[var(--fg-muted)]">
                {incomingPendingCount}{" "}
                {locale === "bn"
                  ? "টি পেন্ডিং রিকোয়েস্ট অপেক্ষায় আছে"
                  : "pending request(s) waiting for your accept"}
              </p>
            </div>
          </div>
          <span className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white">
            {t.radar.viewRequests}
          </span>
        </motion.button>
      )}

      {/* Desktop 2-column web layout: Sticky Radar Control + Wide Nearby Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_1fr] xl:grid-cols-[410px_1fr]">
        {/* Left Sticky Radar Studio Column */}
        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--radar-bg)] p-5 text-white shadow-lg">
            {/* Top GPS & Timer bar */}
            <div className="mb-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onRequestRealGps}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-[11px] font-medium text-slate-200 transition hover:bg-white/15"
              >
                <LocateFixed
                  className={`h-3.5 w-3.5 ${
                    gpsMode === "real" ? "text-emerald-400" : "text-orange-400"
                  }`}
                />
                <span>{gpsMode === "real" ? t.radar.gpsReal : t.radar.gpsDemo}</span>
                {gpsMode !== "real" && (
                  <span className="ml-1 text-[10px] text-orange-300 underline">
                    {t.radar.useRealGps}
                  </span>
                )}
              </button>

              {isOnline && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  <span>{formatTimer(sessionSecondsLeft)}</span>
                </div>
              )}
            </div>

            {/* Live Concentric Radar */}
            <div className="relative mx-auto my-3 flex aspect-square max-w-[290px] items-center justify-center">
              <div className="absolute inset-0 rounded-full border border-white/12" />
              <div className="absolute inset-[16%] rounded-full border border-white/12" />
              <div className="absolute inset-[33%] rounded-full border border-white/12" />
              <div className="absolute left-0 right-0 top-1/2 h-px bg-white/10" />
              <div className="absolute bottom-0 top-0 left-1/2 w-px bg-white/10" />

              <span className="absolute top-1.5 left-1/2 -translate-x-1/2 rounded-full bg-[#0d1118]/90 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                {radiusKm} {t.radar.km}
              </span>

              {isOnline && (
                <>
                  <div className="animate-radar-ping pointer-events-none absolute inset-0 rounded-full border border-orange-400/45" />
                  <div className="animate-radar-ping-delayed pointer-events-none absolute inset-0 rounded-full border border-emerald-400/35" />
                  <div
                    className="animate-radar-sweep pointer-events-none absolute inset-0 rounded-full"
                    style={{
                      background:
                        "conic-gradient(from 0deg, rgba(240,106,63,0.34) 0deg, rgba(240,106,63,0.06) 44deg, transparent 78deg)",
                    }}
                  />
                </>
              )}

              {/* Nearby peer blips plotted outside center button */}
              {isOnline &&
                nearbyPeers.map(({ peer, distanceKm, bearing, req }, idx) => {
                  const ratio = Math.min(1, distanceKm / Math.max(radiusKm, 1));
                  const normalizedR = 0.63 + ratio * 0.27;
                  const angle = bearing + (idx % 2 === 0 ? 0 : 0.04);
                  const xPct = Number((50 + Math.sin(angle) * normalizedR * 44).toFixed(2));
                  const yPct = Number((50 - Math.cos(angle) * normalizedR * 44).toFixed(2));
                  const isMatched = req?.status === "accepted";
                  const isPending = req?.status === "pending";
                  const displayName = localizedName(peer, locale);

                  return (
                    <motion.button
                      key={peer.id}
                      type="button"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      whileHover={{ scale: 1.14 }}
                      onClick={() => onOpenProfile(peer)}
                      style={{ left: `${xPct}%`, top: `${yPct}%` }}
                      className="group absolute z-20 -translate-x-1/2 -translate-y-1/2"
                      title={`${displayName} • ${formatFuzzyDistance(distanceKm, locale)}`}
                    >
                      <span
                        className={`relative block h-10 w-10 overflow-hidden rounded-full border-2 shadow-lg ${
                          isMatched
                            ? "border-emerald-400 ring-4 ring-emerald-400/25"
                            : isPending
                            ? "border-orange-300 ring-4 ring-orange-300/25"
                            : "border-white"
                        }`}
                      >
                        <SafeImage
                          src={peer.photos[0]?.url || ""}
                          alt={displayName}
                          className="h-full w-full object-cover"
                        />
                      </span>
                      <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/80 px-2 py-0.5 text-[10px] font-medium text-white shadow">
                        {displayName.split(" ")[0]}
                      </span>
                    </motion.button>
                  );
                })}

              {/* Center Power Button */}
              <button
                type="button"
                onClick={onToggleOnline}
                className={`relative z-30 flex h-[92px] w-[92px] flex-col items-center justify-center rounded-full border-4 transition-all duration-300 active:scale-95 ${
                  isOnline
                    ? "border-emerald-400/45 bg-gradient-to-br from-[#f06a3f] to-[#d9481f] text-white shadow-[0_0_36px_rgba(240,106,63,0.48)]"
                    : "border-white/15 bg-slate-800 text-slate-300"
                }`}
              >
                {isOnline ? (
                  <Coffee className="h-7 w-7" />
                ) : (
                  <Power className="h-6 w-6" />
                )}
                <span className="mt-1 px-1 text-center text-[9px] font-bold uppercase tracking-wider leading-tight">
                  {isOnline ? t.radar.scanningOn : t.radar.scanningOff}
                </span>
              </button>
            </div>

            <div className="mt-3 text-center">
              <h2 className="font-display text-xl font-semibold tracking-tight text-white">
                {isOnline ? t.radar.wantCoffee : t.radar.tapToActivate}
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                {isOnline ? (
                  <>
                    <span className="font-bold text-emerald-400">
                      {nearbyPeers.length}
                    </span>{" "}
                    {t.radar.nearbyFound} • {radiusKm} {t.radar.km}
                  </>
                ) : (
                  t.radar.autoExpiry
                )}
              </p>
            </div>

            {/* Radius Slider */}
            <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">
                  {t.radar.radiusLabel}
                </span>
                <span className="rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-bold text-white">
                  {radiusKm} {t.radar.km}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={50}
                step={1}
                value={radiusKm}
                onChange={(e) => onChangeRadius(Number(e.target.value))}
                className="radius-slider w-full cursor-pointer"
                style={{
                  background: `linear-gradient(to right, #f06a3f 0%, #f06a3f ${sliderPct}%, rgba(255,255,255,0.2) ${sliderPct}%, rgba(255,255,255,0.2) 100%)`,
                }}
                aria-label={t.radar.radiusLabel}
              />
              <div className="mt-3 grid grid-cols-5 gap-1.5 text-[10px]">
                {[2, 5, 10, 25, 50].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onChangeRadius(preset)}
                    className={`rounded-lg border py-1.5 font-semibold transition ${
                      radiusKm === preset
                        ? "border-orange-400 bg-[var(--accent)] text-white"
                        : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/12 hover:text-white"
                    }`}
                  >
                    {preset} {t.radar.km}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Privacy & Demo Card */}
          <div className="flex items-start gap-3 rounded-2xl border border-[var(--emerald)]/25 bg-[var(--emerald-soft)] p-4 text-xs leading-relaxed text-[var(--emerald-ink)]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--emerald)]" />
            <div>
              <p className="font-semibold">{t.radar.privacyNote}</p>
              {gpsMode === "demo" && (
                <p className="mt-1 text-[11px] opacity-85">
                  <Sparkles className="mr-1 inline h-3 w-3" />
                  {t.radar.demoNotice}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Wide Discovery Grid */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--fg)]">
                {t.radar.nearbyTitle}
              </h1>
              <p className="mt-0.5 text-sm text-[var(--fg-muted)]">
                {locale === "en"
                  ? "Browse 10–12 photo profiles with zero chat. Send a request to unlock mutual live locations."
                  : "কোনো চ্যাট ছাড়াই ১০–১২টি ছবির প্রোফাইল দেখুন। অ্যাক্সেপ্ট হলে দুজনের লাইভ লোকেশন আনলক হবে।"}
              </p>
            </div>
            <span className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--fg)] shadow-xs">
              {nearbyPeers.length} {locale === "en" ? "within" : "জন •"} {radiusKm} {t.radar.km}
            </span>
          </div>

          {nearbyPeers.length === 0 ? (
            <div className="web-card flex flex-col items-center justify-center rounded-3xl border-dashed p-16 text-center">
              <Coffee className="h-12 w-12 text-[var(--fg-soft)]" />
              <p className="mt-3 text-base font-medium text-[var(--fg-muted)]">
                {t.radar.noOneInRadius}
              </p>
              <button
                type="button"
                onClick={() => onChangeRadius(Math.min(50, radiusKm + 10))}
                className="mt-4 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
              >
                +10 {t.radar.km}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {nearbyPeers.map(({ peer, distanceKm, req }) => {
                const isMatched = req?.status === "accepted";
                const isPendingOut =
                  req?.status === "pending" && req.direction === "outgoing";
                const isPendingIn =
                  req?.status === "pending" && req.direction === "incoming";
                const coffee = COFFEE_LABELS[peer.coffeePreference];
                const name = localizedName(peer, locale);
                const area = localizedArea(peer, locale);
                const hobbies = localizedHobbies(peer, locale);

                return (
                  <motion.article
                    key={peer.id}
                    layout
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="web-card group flex flex-col overflow-hidden rounded-3xl transition duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)]"
                  >
                    {/* Large crisp portrait cover */}
                    <button
                      type="button"
                      onClick={() => onOpenProfile(peer)}
                      className="relative aspect-[4/4.3] w-full overflow-hidden bg-[var(--surface-subtle)] text-left"
                    >
                      <SafeImage
                        src={peer.photos[0]?.url || ""}
                        alt={name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                      <div className="absolute left-3 top-3 flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                          <Navigation className="h-3 w-3 text-orange-400" />
                          {formatFuzzyDistance(distanceKm, locale)}
                        </span>
                      </div>

                      <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                        {peer.photos.length} {t.radar.photosCount}
                      </span>

                      <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate font-display text-lg font-bold leading-tight">
                            {name}, {peer.age}
                          </h3>
                          {peer.verified && (
                            <UserCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-200">
                          {area} • {MOOD_LABELS[peer.mood][locale]}
                        </p>
                      </div>
                    </button>

                    {/* Body */}
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="flex items-center gap-2 text-xs font-medium text-[var(--fg-muted)]">
                          <span className="rounded-lg bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--fg)]">
                            {coffee.emoji} {coffee[locale]}
                          </span>
                          <span className="text-[11px] text-[var(--fg-soft)]">
                            {peer.availableMinutesLeft}m left
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {hobbies.slice(0, 4).map((hobby) => (
                            <span
                              key={hobby}
                              className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--fg-muted)]"
                            >
                              {hobby}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center gap-2 border-t border-[var(--border)] pt-3">
                        <button
                          type="button"
                          onClick={() => onOpenProfile(peer)}
                          className="shrink-0 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-[11px] font-semibold text-[var(--fg)] transition hover:border-[var(--border-strong)]"
                        >
                          {t.radar.viewProfile}
                        </button>

                        {isMatched ? (
                          <button
                            type="button"
                            onClick={onGoMap}
                            className="flex-1 whitespace-nowrap rounded-xl bg-[var(--emerald)] px-3 py-2 text-[11px] font-semibold text-white transition hover:opacity-90"
                          >
                            {t.radar.matched} • {t.tabs.map}
                          </button>
                        ) : isPendingIn ? (
                          <button
                            type="button"
                            onClick={onGoRequests}
                            className="flex-1 whitespace-nowrap rounded-xl bg-[var(--accent)] px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                          >
                            {t.requests.accept}
                          </button>
                        ) : isPendingOut ? (
                          <span className="flex-1 whitespace-nowrap rounded-xl bg-[var(--surface-subtle)] px-3 py-2 text-center text-[11px] font-semibold text-[var(--fg-soft)]">
                            {t.radar.requested}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onQuickRequest(peer.id)}
                            disabled={!isOnline}
                            className="flex-1 whitespace-nowrap rounded-xl bg-[var(--fg)] px-3 py-2 text-[11px] font-semibold text-[var(--surface)] transition hover:opacity-90 disabled:opacity-40"
                          >
                            {t.radar.sendRequest}
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
