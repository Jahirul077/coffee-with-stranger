"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  BellRing,
  Check,
  Coffee,
  Copy,
  LocateFixed,
  Lock,
  Navigation,
  Power,
  ShieldCheck,
  X,
} from "lucide-react";
import type { GeoPoint, Locale } from "@/types/coffee";
import type { DbRequest, LockedPeerPreview } from "@/lib/server/types";
import { COFFEE_LABELS, MOOD_LABELS, PRESET_SLOTS, getText } from "@/lib/i18n";

interface LiveRadarViewProps {
  locale: Locale;
  isOnline: boolean;
  sessionSecondsLeft: number;
  radiusKm: number;
  gpsMode: "real" | "manual";
  myLocation: GeoPoint | null;
  nearby: LockedPeerPreview[];
  incomingPendingCount: number;
  onlineUsersCount: number;
  onToggleOnline: () => void;
  onChangeRadius: (km: number) => void;
  onRequestRealGps: () => void;
  onSetManualLocation: (lat: number, lng: number) => void;
  onSendRequest: (peerId: string, slot: DbRequest["presetSlot"]) => void;
  onCancelRequest: (requestId: string) => void;
  onAcceptRequest: (requestId: string) => void;
  onGoRequests: () => void;
  onNotify: (msg: string) => void;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function LiveRadarView({
  locale,
  isOnline,
  sessionSecondsLeft,
  radiusKm,
  gpsMode,
  myLocation,
  nearby,
  incomingPendingCount,
  onlineUsersCount,
  onToggleOnline,
  onChangeRadius,
  onRequestRealGps,
  onSetManualLocation,
  onSendRequest,
  onCancelRequest,
  onAcceptRequest,
  onGoRequests,
  onNotify,
}: LiveRadarViewProps) {
  const t = getText(locale);
  const isEn = locale === "en";
  const [selectedSlot, setSelectedSlot] = useState<DbRequest["presetSlot"]>("now");
  const [showManual, setShowManual] = useState(false);
  const [manualLat, setManualLat] = useState(
    myLocation ? String(myLocation.lat.toFixed(5)) : "23.79370"
  );
  const [manualLng, setManualLng] = useState(
    myLocation ? String(myLocation.lng.toFixed(5)) : "90.40660"
  );

  const sliderPct = ((radiusKm - 1) / 49) * 100;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      onNotify(
        isEn
          ? "Invite link copied! Share it with your friend to test live."
          : "ইনভাইট লিংক কপি হয়েছে! বন্ধুকে পাঠিয়ে লাইভ টেস্ট করুন।"
      );
    } catch {
      onNotify(window.location.origin);
    }
  };

  return (
    <div className="space-y-6">
      {/* Incoming request banner */}
      {incomingPendingCount > 0 && (
        <motion.button
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={onGoRequests}
          className="flex w-full items-center justify-between rounded-2xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-5 py-3.5 text-left"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
              <BellRing className="h-4.5 w-4.5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[var(--fg)]">
                {t.radar.incomingAlert}
              </p>
              <p className="text-xs text-[var(--fg-muted)]">
                {incomingPendingCount}{" "}
                {isEn
                  ? "anonymous request(s) waiting — accept to unlock their profile & GPS"
                  : "টি রিকোয়েস্ট অপেক্ষায় — অ্যাক্সেপ্ট করলে প্রোফাইল ও GPS আনলক হবে"}
              </p>
            </div>
          </div>
          <span className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white">
            {t.radar.viewRequests}
          </span>
        </motion.button>
      )}

      {/* 2-Column Live Web Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[390px_1fr]">
        {/* Left Sticky Radar Studio */}
        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--radar-bg)] p-5 text-white shadow-lg">
            {/* Top GPS & Timer */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={onRequestRealGps}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-[11px] font-medium text-slate-200 transition hover:bg-white/16"
              >
                <LocateFixed
                  className={`h-3.5 w-3.5 ${
                    myLocation && gpsMode === "real"
                      ? "text-emerald-400"
                      : "text-orange-400"
                  }`}
                />
                <span>
                  {myLocation
                    ? gpsMode === "real"
                      ? isEn
                        ? "Live GPS Active"
                        : "লাইভ GPS চালু"
                      : isEn
                      ? "Manual Test Pin"
                      : "ম্যানুয়াল টেস্ট পিন"
                    : isEn
                    ? "Enable Real GPS"
                    : "আসল GPS চালু করুন"}
                </span>
              </button>

              {isOnline && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  <span>{formatTimer(sessionSecondsLeft)}</span>
                </div>
              )}
            </div>

            {!myLocation && (
              <div className="mb-3 rounded-xl border border-amber-400/25 bg-amber-500/12 px-3 py-2 text-[11px] text-amber-200">
                {isEn
                  ? "Allow browser location for exact distance & live tracking, or set a manual test pin below."
                  : "সঠিক দূরত্ব ও লাইভ লোকেশনের জন্য GPS পারমিশন দিন, অথবা নিচে ম্যানুয়াল পিন সেট করুন।"}
              </div>
            )}

            {/* Concentric Live Radar */}
            <div className="relative mx-auto my-2 flex aspect-square max-w-[280px] items-center justify-center">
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

              {/* LOCKED anonymous radar blips (NO avatar photo before accept!) */}
              {isOnline &&
                nearby.map((peer, idx) => {
                  const ratio = Math.min(
                    1,
                    peer.fuzzyDistanceKm / Math.max(radiusKm, 1)
                  );
                  const normalizedR = 0.64 + ratio * 0.26;
                  const angle = peer.bearing + (idx % 2 === 0 ? 0 : 0.06);
                  const xPct = Number(
                    (50 + Math.sin(angle) * normalizedR * 44).toFixed(2)
                  );
                  const yPct = Number(
                    (50 - Math.cos(angle) * normalizedR * 44).toFixed(2)
                  );
                  const isPending = Boolean(peer.request);

                  return (
                    <div
                      key={peer.id}
                      style={{ left: `${xPct}%`, top: `${yPct}%` }}
                      className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                      title={`${peer.alias} • ~${peer.fuzzyDistanceKm} km`}
                    >
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-full border-2 shadow-lg ${
                          isPending
                            ? "border-orange-300 bg-orange-500/35 ring-4 ring-orange-300/20"
                            : "border-emerald-300/80 bg-slate-800/90"
                        }`}
                      >
                        <Lock className="h-3.5 w-3.5 text-white" />
                      </span>
                      <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/80 px-2 py-0.5 text-[9px] font-medium text-white">
                        ~{peer.fuzzyDistanceKm} km
                      </span>
                    </div>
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

            <div className="mt-2 text-center">
              <h2 className="font-display text-xl font-semibold text-white">
                {isOnline ? t.radar.wantCoffee : t.radar.tapToActivate}
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                <span className="font-bold text-emerald-400">
                  {nearby.length}
                </span>{" "}
                {t.radar.nearbyFound} • {onlineUsersCount}{" "}
                {isEn ? "online total" : "জন অনলাইন"}
              </p>
            </div>

            {/* Radius Slider */}
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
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
                        : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/12"
                    }`}
                  >
                    {preset} {t.radar.km}
                  </button>
                ))}
              </div>
            </div>

            {/* Manual GPS fallback for desktop testers */}
            <div className="mt-3">
              <button
                type="button"
                onClick={() => setShowManual((prev) => !prev)}
                className="w-full text-center text-[11px] font-medium text-slate-400 hover:text-white"
              >
                {showManual
                  ? isEn
                    ? "Hide manual coordinates"
                    : "ম্যানুয়াল লোকেশন লুকান"
                  : isEn
                  ? "Testing on PC without GPS? Set manual test pin"
                  : "পিসিতে GPS নেই? ম্যানুয়াল টেস্ট পিন সেট করুন"}
              </button>
              {showManual && (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="0.0001"
                    value={manualLat}
                    onChange={(e) => setManualLat(e.target.value)}
                    placeholder="Latitude"
                    className="rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white outline-none"
                  />
                  <input
                    type="number"
                    step="0.0001"
                    value={manualLng}
                    onChange={(e) => setManualLng(e.target.value)}
                    placeholder="Longitude"
                    className="rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const lat = Number(manualLat);
                      const lng = Number(manualLng);
                      if (Number.isFinite(lat) && Number.isFinite(lng)) {
                        onSetManualLocation(lat, lng);
                        setShowManual(false);
                      }
                    }}
                    className="col-span-2 rounded-lg bg-white/15 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
                  >
                    {isEn ? "Save Manual Pin" : "পিন সেভ করুন"}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Privacy Guarantee */}
          <div className="flex items-start gap-3 rounded-2xl border border-[var(--emerald)]/25 bg-[var(--emerald-soft)] p-4 text-xs leading-relaxed text-[var(--emerald-ink)]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--emerald)]" />
            <p className="font-semibold">
              {isEn
                ? "Strict Privacy: Real names, photos (10–12), bio & exact GPS are NEVER sent by the server until a coffee request is mutually accepted."
                : "কঠোর প্রাইভেসি: রিকোয়েস্ট অ্যাক্সেপ্ট না হওয়া পর্যন্ত সার্ভার থেকেই নাম, ছবি, বায়ো বা আসল GPS লুকানো থাকে।"}
            </p>
          </div>
        </div>

        {/* Right Nearby LOCKED Teaser Cards */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--fg)]">
                {t.radar.nearbyTitle}
              </h1>
              <p className="mt-0.5 text-sm text-[var(--fg-muted)]">
                {isEn
                  ? "Profiles stay locked until accepted. Send a coffee request with your preferred time slot."
                  : "অ্যাক্সেপ্টের আগে প্রোফাইল লকড থাকে। পছন্দের সময় বেছে সরাসরি কফি রিকোয়েস্ট পাঠান।"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] shadow-xs transition hover:border-[var(--accent)]"
            >
              <Copy className="h-3.5 w-3.5 text-[var(--accent)]" />
              {isEn ? "Invite Friend" : "বন্ধুকে ইনভাইট"}
            </button>
          </div>

          {/* Preset slot selector for quick sending */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs">
            <span className="font-semibold text-[var(--fg-muted)]">
              {isEn ? "Coffee time:" : "কফির সময়:"}
            </span>
            {(Object.keys(PRESET_SLOTS) as Array<keyof typeof PRESET_SLOTS>).map(
              (key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedSlot(key)}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    selectedSlot === key
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {PRESET_SLOTS[key][locale]}
                </button>
              )
            )}
          </div>

          {nearby.length === 0 ? (
            <div className="web-card flex flex-col items-center justify-center rounded-3xl border-dashed p-14 text-center">
              <Coffee className="h-12 w-12 text-[var(--fg-soft)]" />
              <h3 className="mt-3 font-display text-lg font-bold text-[var(--fg)]">
                {isEn
                  ? "Waiting for someone nearby to turn on Radar"
                  : "আশেপাশে কেউ রাডার চালু করলে এখানে দেখাবে"}
              </h3>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--fg-muted)]">
                {isEn
                  ? "Share this URL with your friend (or open an incognito window), create a second account, and enable GPS within your chosen radius to test live requests, cancel alerts, and mutual maps!"
                  : "এই লিংকটি আপনার বন্ধুকে দিন (অথবা ইনকগনিটো উইন্ডোতে খুলুন), নতুন অ্যাকাউন্ট খুলে GPS চালু করুন—সাথে সাথে রিকোয়েস্ট, ক্যানসেল অ্যালার্ট ও লাইভ ম্যাপ টেস্ট করতে পারবেন!"}
              </p>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                <Copy className="h-3.5 w-3.5" />
                {isEn ? "Copy Live Test Link" : "টেস্ট লিংক কপি করুন"}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {nearby.map((peer) => {
                const coffee = COFFEE_LABELS[peer.coffeePreference];
                const isPendingOut = peer.request?.direction === "outgoing";
                const isPendingIn = peer.request?.direction === "incoming";

                return (
                  <motion.article
                    key={peer.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="web-card flex flex-col justify-between overflow-hidden rounded-3xl"
                  >
                    {/* LOCKED blurred privacy header */}
                    <div className="relative flex h-44 flex-col items-center justify-center bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#273449] p-5 text-center text-white">
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm">
                        <Navigation className="h-3 w-3 text-orange-400" />
                        ~{peer.fuzzyDistanceKm.toFixed(1)} {t.radar.km}
                      </span>
                      <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-[10px] font-semibold text-slate-200 backdrop-blur-sm">
                        {peer.photoCount} {t.radar.photosCount}
                      </span>

                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm">
                        <Lock className="h-6 w-6 text-orange-300" />
                      </div>
                      <h3 className="mt-3 font-display text-base font-bold">
                        {peer.alias}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-slate-300">
                        {isEn
                          ? "Photos & full profile unlock after accept"
                          : "অ্যাক্সেপ্টের পর ছবি ও ফুল প্রোফাইল আনলক হবে"}
                      </p>
                    </div>

                    {/* Minimal Safe Preview Body */}
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="rounded-lg bg-[var(--surface-subtle)] px-2.5 py-1 font-semibold text-[var(--fg)]">
                            {coffee.emoji} {coffee[locale]}
                          </span>
                          <span className="rounded-lg bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--fg-muted)]">
                            {MOOD_LABELS[peer.mood][locale]}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-[var(--fg-muted)]">
                          {peer.area} • {peer.availableMinutesLeft}m left
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {peer.hobbies.map((hobby) => (
                            <span
                              key={hobby}
                              className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--fg-muted)]"
                            >
                              {hobby}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 flex gap-2 border-t border-[var(--border)] pt-3">
                        {isPendingIn ? (
                          <button
                            type="button"
                            onClick={() => onAcceptRequest(peer.request!.id)}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--emerald)] py-2.5 text-xs font-semibold text-white transition hover:opacity-90"
                          >
                            <Check className="h-3.5 w-3.5" />
                            {isEn ? "Accept & Unlock" : "অ্যাক্সেপ্ট ও আনলক"}
                          </button>
                        ) : isPendingOut ? (
                          <button
                            type="button"
                            onClick={() => onCancelRequest(peer.request!.id)}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--danger-soft)] py-2.5 text-xs font-semibold text-[var(--danger)] transition hover:opacity-90"
                          >
                            <X className="h-3.5 w-3.5" />
                            {isEn ? "Cancel Request" : "রিকোয়েস্ট ক্যানসেল"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!isOnline}
                            onClick={() => onSendRequest(peer.id, selectedSlot)}
                            className="flex-1 rounded-xl bg-[var(--fg)] py-2.5 text-xs font-semibold text-[var(--surface)] transition hover:opacity-90 disabled:opacity-40"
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
