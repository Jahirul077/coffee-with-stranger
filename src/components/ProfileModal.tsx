"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Flag,
  MapPin,
  MessageSquareOff,
  Navigation,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import type {
  CoffeeRequest,
  GeoPoint,
  Locale,
  SafetyReport,
  UserProfile,
} from "@/types/coffee";
import { formatExactDistance, formatFuzzyDistance, haversineDistanceKm } from "@/lib/geo";
import { COFFEE_LABELS, MOOD_LABELS, PRESET_SLOTS, getText } from "@/lib/i18n";
import {
  localizedArea,
  localizedBio,
  localizedHobbies,
  localizedName,
} from "@/lib/localize";
import { SafeImage } from "./SafeImage";

interface ProfileModalProps {
  peer: UserProfile | null;
  locale: Locale;
  myLocation: GeoPoint;
  existingRequest?: CoffeeRequest;
  onClose: () => void;
  onSendRequest: (peerId: string, slot: CoffeeRequest["presetSlot"]) => void;
  onAcceptRequest: (requestId: string) => void;
  onOpenLiveMap: (peerId: string) => void;
  onBlock: (peerId: string) => void;
  onReport: (peer: UserProfile, reason: SafetyReport["reason"]) => void;
}

export function ProfileModal({
  peer,
  locale,
  myLocation,
  existingRequest,
  onClose,
  onSendRequest,
  onAcceptRequest,
  onOpenLiveMap,
  onBlock,
  onReport,
}: ProfileModalProps) {
  const t = getText(locale);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [slot, setSlot] = useState<CoffeeRequest["presetSlot"]>("now");
  const [showReportMenu, setShowReportMenu] = useState(false);

  if (!peer) return null;

  const photos = peer.photos;
  const safeIndex = Math.min(photoIdx, Math.max(0, photos.length - 1));
  const currentPhoto = photos[safeIndex];
  const distanceKm = haversineDistanceKm(myLocation, peer.location);
  const isMatched = existingRequest?.status === "accepted";
  const isPendingIn =
    existingRequest?.status === "pending" && existingRequest.direction === "incoming";
  const isPendingOut =
    existingRequest?.status === "pending" && existingRequest.direction === "outgoing";

  const goPrev = () => setPhotoIdx((prev) => (prev > 0 ? prev - 1 : photos.length - 1));
  const goNext = () => setPhotoIdx((prev) => (prev < photos.length - 1 ? prev + 1 : 0));

  const coffee = COFFEE_LABELS[peer.coffeePreference];
  const name = localizedName(peer, locale);
  const area = localizedArea(peer, locale);
  const bio = localizedBio(peer, locale);
  const hobbies = localizedHobbies(peer, locale);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-0 backdrop-blur-sm md:p-6"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: 24, opacity: 0, scale: 0.98 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 24, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="relative grid max-h-[100dvh] w-full max-w-4xl grid-cols-1 overflow-hidden border border-[var(--border)] bg-[var(--surface)] shadow-2xl md:max-h-[88vh] md:grid-cols-[1.15fr_1fr] md:rounded-3xl"
        >
          {/* Left: Photo Gallery Stage + 12 Thumbnails */}
          <div className="flex flex-col bg-[#0c0e12]">
            <div className="relative h-[380px] w-full overflow-hidden md:h-[480px]">
              <SafeImage
                src={currentPhoto?.url || ""}
                alt={currentPhoto?.caption || name}
                fallbackLabel={currentPhoto?.caption}
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/65 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 to-transparent" />

              {/* Progress bars */}
              <div className="absolute left-3 right-3 top-3 flex gap-1">
                {photos.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPhotoIdx(idx)}
                    aria-label={`Photo ${idx + 1}`}
                    className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
                  >
                    <span
                      className={`block h-full rounded-full bg-white transition-all ${
                        idx <= safeIndex ? "w-full" : "w-0"
                      }`}
                    />
                  </button>
                ))}
              </div>

              <div className="absolute left-3 right-3 top-6 flex items-center justify-between">
                <span className="rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                  {safeIndex + 1} / {photos.length}
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/80 md:hidden"
                  aria-label={t.modal.close}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={goPrev}
                className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs transition hover:bg-black/75"
                aria-label="Previous photo"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs transition hover:bg-black/75"
                aria-label="Next photo"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              {currentPhoto?.caption && (
                <div className="absolute bottom-3 left-4">
                  <span className="rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                    {currentPhoto.caption}
                  </span>
                </div>
              )}
            </div>

            {/* Thumbnail Strip */}
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-white/10 bg-[#12161f] p-2.5">
              {photos.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPhotoIdx(idx)}
                  className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    idx === safeIndex
                      ? "border-[var(--accent)] opacity-100"
                      : "border-transparent opacity-55 hover:opacity-100"
                  }`}
                >
                  <SafeImage
                    src={p.url}
                    alt={p.caption || `thumb ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Right: Profile Details, Slot Picker & Actions */}
          <div className="flex max-h-[60vh] flex-col bg-[var(--surface)] md:max-h-[88vh]">
            <div className="flex items-start justify-between border-b border-[var(--border)] p-5">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-2xl font-bold text-[var(--fg)]">
                    {name}, {peer.age}
                  </h2>
                  {peer.verified && (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--emerald)]">
                      <UserCheck className="h-3 w-3 text-white" />
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--fg-muted)]">
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--fg)]">
                    <Navigation className="h-3.5 w-3.5 text-[var(--accent)]" />
                    {isMatched
                      ? formatExactDistance(distanceKm, locale)
                      : formatFuzzyDistance(distanceKm, locale)}
                  </span>
                  <span>•</span>
                  <span>{area}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="hidden h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--fg-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] md:flex"
                aria-label={t.modal.close}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="no-scrollbar flex-1 space-y-5 overflow-y-auto p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-xl bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)]">
                  {coffee.emoji} {coffee[locale]}
                </span>
                <span className="rounded-xl bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--fg-muted)]">
                  {MOOD_LABELS[peer.mood][locale]}
                </span>
                <span className="inline-flex items-center gap-1 rounded-xl bg-[var(--emerald-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--emerald-ink)]">
                  <MessageSquareOff className="h-3 w-3" />
                  {t.noChatBadge}
                </span>
              </div>

              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-soft)]">
                  {t.modal.about}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
                  {bio}
                </p>
              </div>

              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-soft)]">
                  {t.modal.hobbies}
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {hobbies.map((hobby) => (
                    <span
                      key={hobby}
                      className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1 text-xs font-medium text-[var(--fg)]"
                    >
                      {hobby}
                    </span>
                  ))}
                </div>
              </div>

              {!isMatched && !isPendingIn && !isPendingOut && (
                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-soft)]">
                    {t.modal.selectSlot}
                  </h3>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(Object.keys(PRESET_SLOTS) as Array<keyof typeof PRESET_SLOTS>).map(
                      (key) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setSlot(key)}
                          className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            slot === key
                              ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                              : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                          }`}
                        >
                          {PRESET_SLOTS[key][locale]}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Safety Controls */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--fg-muted)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--emerald)]" />
                  {t.modal.noChatReminder}
                </p>
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReportMenu((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[11px] font-semibold text-[var(--danger)]"
                  >
                    <Flag className="h-3 w-3" />
                    {t.modal.report}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onBlock(peer.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[11px] font-semibold text-[var(--fg-muted)]"
                  >
                    <Ban className="h-3 w-3" />
                    {t.modal.block}
                  </button>
                </div>

                {showReportMenu && (
                  <div className="mt-3 space-y-1.5 border-t border-[var(--border)] pt-2.5">
                    <p className="text-[11px] font-semibold text-[var(--fg)]">
                      {t.modal.reportTitle}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        Object.keys(t.modal.reasons) as Array<SafetyReport["reason"]>
                      ).map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => {
                            onReport(peer, reason);
                            onClose();
                          }}
                          className="rounded-lg bg-[var(--danger-soft)] px-2.5 py-1 text-[10px] font-semibold text-[var(--danger)]"
                        >
                          {t.modal.reasons[reason]}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-[var(--border)] p-4">
              {isMatched ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenLiveMap(peer.id);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--emerald)] py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
                >
                  <MapPin className="h-4 w-4" />
                  {t.modal.openLiveMap}
                </button>
              ) : isPendingIn ? (
                <button
                  type="button"
                  onClick={() => {
                    onAcceptRequest(existingRequest!.id);
                    onClose();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)]"
                >
                  <Coffee className="h-4 w-4" />
                  {t.modal.acceptNow}
                </button>
              ) : isPendingOut ? (
                <div className="rounded-xl bg-[var(--surface-subtle)] py-3 text-center text-sm font-semibold text-[var(--fg-soft)]">
                  {t.modal.alreadySent}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onSendRequest(peer.id, slot);
                    onClose();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--fg)] py-3 text-sm font-semibold text-[var(--surface)] shadow-sm transition hover:opacity-90"
                >
                  <Coffee className="h-4 w-4 text-[var(--accent)]" />
                  {t.modal.sendCoffee}
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
