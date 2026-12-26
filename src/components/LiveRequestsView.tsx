"use client";

import { useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  Coffee,
  Lock,
  MapPin,
  MessageSquareOff,
  ShieldAlert,
  UserCheck,
  X,
} from "lucide-react";
import type { GeoPoint, Locale } from "@/types/coffee";
import type { LiveStateResponse } from "@/lib/server/types";
import { formatExactDistance, haversineDistanceKm } from "@/lib/geo";
import { COFFEE_LABELS, PRESET_SLOTS, getText } from "@/lib/i18n";
import { SafeImage } from "./SafeImage";

interface LiveRequestsViewProps {
  locale: Locale;
  myLocation: GeoPoint | null;
  incomingRequests: LiveStateResponse["incomingRequests"];
  sentRequests: LiveStateResponse["sentRequests"];
  matches: LiveStateResponse["matches"];
  history: LiveStateResponse["history"];
  notifications: LiveStateResponse["notifications"];
  onAccept: (requestId: string) => void;
  onDecline: (requestId: string) => void;
  onCancel: (requestId: string) => void;
  onEndMeetup: (requestId: string) => void;
  onOpenMatchProfile: (match: LiveStateResponse["matches"][number]) => void;
  onOpenLiveMap: (peerId: string) => void;
  onMarkAllRead: () => void;
}

export function LiveRequestsView({
  locale,
  myLocation,
  incomingRequests,
  sentRequests,
  matches,
  history,
  notifications,
  onAccept,
  onDecline,
  onCancel,
  onEndMeetup,
  onOpenMatchProfile,
  onOpenLiveMap,
  onMarkAllRead,
}: LiveRequestsViewProps) {
  const t = getText(locale);
  const isEn = locale === "en";
  const [subTab, setSubTab] = useState<
    "received" | "sent" | "matched" | "alerts"
  >("received");

  const unreadCount = notifications.filter((n) => !n.read).length;

  const tabs = [
    {
      id: "received" as const,
      label: t.requests.received,
      count: incomingRequests.length,
    },
    {
      id: "sent" as const,
      label: t.requests.sent,
      count: sentRequests.length,
    },
    {
      id: "matched" as const,
      label: t.requests.matched,
      count: matches.length,
    },
    {
      id: "alerts" as const,
      label: isEn ? "Alerts" : "নোটিফিকেশন",
      count: unreadCount,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="web-card flex flex-col justify-between gap-4 rounded-3xl p-6 lg:flex-row lg:items-center">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent)]">
            <MessageSquareOff className="h-3.5 w-3.5" />
            {t.noChatBadge}
          </div>
          <h1 className="font-display text-2xl font-bold text-[var(--fg)]">
            {t.requests.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            {isEn
              ? "Profiles remain locked until accepted. You get instant alerts on every cancel, decline, or match."
              : "অ্যাক্সেপ্টের আগে প্রোফাইল লকড থাকে। ক্যানসেল, বাতিল বা ম্যাচ হলে সাথে সাথে নোটিফিকেশন পাবেন।"}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-1.5">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                subTab === item.id
                  ? "bg-[var(--surface)] text-[var(--fg)] shadow-sm"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                  subTab === item.id
                    ? "bg-[var(--accent)] text-white"
                    : item.id === "alerts" && item.count > 0
                    ? "bg-[var(--danger)] text-white"
                    : "bg-[var(--border)] text-[var(--fg-muted)]"
                }`}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* RECEIVED (Strictly LOCKED until accept!) */}
      {subTab === "received" && (
        <>
          {incomingRequests.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-4 py-3 text-xs text-[var(--fg)]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
              <p>
                {isEn
                  ? "To protect both users, their photos & exact GPS stay locked until you tap Accept. Declining notifies them safely without revealing your profile."
                  : "দুজনের নিরাপত্তায় ছবি ও আসল GPS এখন লকড। অ্যাক্সেপ্ট করলেই আনলক হবে; বাতিল করলে প্রোফাইল না দেখিয়েই তাদের জানানো হবে।"}
              </p>
            </div>
          )}

          {incomingRequests.length === 0 ? (
            <div className="web-card flex flex-col items-center justify-center rounded-3xl border-dashed py-16 text-center">
              <Coffee className="h-11 w-11 text-[var(--fg-soft)]" />
              <p className="mt-3 text-sm font-medium text-[var(--fg-muted)]">
                {t.requests.emptyReceived}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {incomingRequests.map((req) => {
                const coffee = COFFEE_LABELS[req.coffeePreference];
                return (
                  <div
                    key={req.id}
                    className="web-card flex flex-col justify-between rounded-3xl p-5"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-orange-300">
                        <Lock className="h-6 w-6" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-lg font-bold text-[var(--fg)]">
                          {req.alias}
                        </p>
                        <p className="text-xs text-[var(--fg-muted)]">
                          {req.area} • {req.photoCount} {t.radar.photosCount}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                          <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 font-semibold">
                            {coffee.emoji} {coffee[locale]}
                          </span>
                          {req.fuzzyDistanceKm !== null && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 font-medium">
                              <MapPin className="h-3 w-3 text-[var(--accent)]" />
                              ~{req.fuzzyDistanceKm} {t.radar.km}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5">
                            <Clock className="h-3 w-3" />
                            {PRESET_SLOTS[req.presetSlot][locale]}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {req.hobbies.map((h) => (
                            <span
                              key={h}
                              className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[10px] text-[var(--fg-muted)]"
                            >
                              {h}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2 border-t border-[var(--border)] pt-4">
                      <button
                        type="button"
                        onClick={() => onDecline(req.id)}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      >
                        <X className="h-3.5 w-3.5" />
                        {t.requests.decline}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAccept(req.id)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--emerald)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90"
                      >
                        <Check className="h-4 w-4" />
                        {isEn ? "Accept & Unlock Profile" : "অ্যাক্সেপ্ট ও আনলক"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* SENT */}
      {subTab === "sent" && (
        <>
          {sentRequests.length === 0 ? (
            <div className="web-card flex flex-col items-center justify-center rounded-3xl border-dashed py-16 text-center">
              <Coffee className="h-11 w-11 text-[var(--fg-soft)]" />
              <p className="mt-3 text-sm font-medium text-[var(--fg-muted)]">
                {t.requests.emptySent}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {sentRequests.map((req) => (
                <div
                  key={req.id}
                  className="web-card flex items-center justify-between gap-4 rounded-3xl p-5"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-slate-300">
                      <Lock className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-display text-base font-bold text-[var(--fg)]">
                        {req.alias}
                      </p>
                      <p className="text-xs text-[var(--fg-muted)]">
                        {req.area} • {PRESET_SLOTS[req.presetSlot][locale]}
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-[var(--accent)]">
                        {isEn ? "Waiting for accept…" : "অ্যাক্সেপ্টের অপেক্ষায়…"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCancel(req.id)}
                    className="rounded-xl bg-[var(--danger-soft)] px-4 py-2 text-xs font-semibold text-[var(--danger)] hover:opacity-90"
                  >
                    {isEn ? "Cancel" : "ক্যানসেল"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* MATCHED (FULL PROFILE + LIVE GPS UNLOCKED!) */}
      {subTab === "matched" && (
        <>
          {matches.length === 0 ? (
            <div className="web-card flex flex-col items-center justify-center rounded-3xl border-dashed py-16 text-center">
              <Coffee className="h-11 w-11 text-[var(--fg-soft)]" />
              <p className="mt-3 text-sm font-medium text-[var(--fg-muted)]">
                {t.requests.emptyMatched}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {matches.map((match) => {
                const dist =
                  myLocation && match.peer.location
                    ? formatExactDistance(
                        haversineDistanceKm(myLocation, match.peer.location),
                        locale
                      )
                    : null;

                return (
                  <div
                    key={match.requestId}
                    className="web-card flex flex-col justify-between rounded-3xl p-5"
                  >
                    <div className="flex items-start gap-4">
                      <button
                        type="button"
                        onClick={() => onOpenMatchProfile(match)}
                        className="h-24 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-[var(--emerald)] bg-[var(--surface-subtle)]"
                      >
                        <SafeImage
                          src={match.peer.photos[0]?.url || ""}
                          alt={match.peer.name}
                          className="h-full w-full object-cover"
                        />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenMatchProfile(match)}
                            className="truncate font-display text-lg font-bold text-[var(--fg)] hover:text-[var(--accent)]"
                          >
                            {match.peer.name}, {match.peer.age}
                          </button>
                          <UserCheck className="h-4 w-4 text-[var(--emerald)]" />
                        </div>
                        <p className="text-xs text-[var(--fg-muted)]">
                          {match.peer.area} • {match.peer.photos.length}{" "}
                          {t.radar.photosCount}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                          <span className="rounded-full bg-[var(--emerald-soft)] px-2.5 py-0.5 font-semibold text-[var(--emerald-ink)]">
                            {isEn ? "Profile Unlocked" : "প্রোফাইল আনলকড"}
                          </span>
                          {dist && (
                            <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 font-semibold">
                              {dist}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
                      <button
                        type="button"
                        onClick={() => onOpenMatchProfile(match)}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs font-semibold text-[var(--fg)]"
                      >
                        {t.radar.viewProfile}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenLiveMap(match.peer.id)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--fg)] px-4 py-2.5 text-xs font-semibold text-[var(--surface)]"
                      >
                        <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                        {t.requests.openMap}
                      </button>
                      <button
                        type="button"
                        onClick={() => onEndMeetup(match.requestId)}
                        className="rounded-xl bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--danger)]"
                      >
                        {t.requests.endMeetup}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ALERTS & CANCEL HISTORY */}
      {subTab === "alerts" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[var(--fg)]">
              {isEn
                ? "Real-Time Request Alerts & Cancellations"
                : "রিয়েলটাইম রিকোয়েস্ট ও ক্যানসেল নোটিফিকেশন"}
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)]"
              >
                <CheckCheck className="h-3.5 w-3.5 text-[var(--emerald)]" />
                {isEn ? "Mark all read" : "সব পড়া হয়েছে"}
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="web-card flex flex-col items-center justify-center rounded-3xl border-dashed py-14 text-center">
              <Bell className="h-10 w-10 text-[var(--fg-soft)]" />
              <p className="mt-3 text-sm font-medium text-[var(--fg-muted)]">
                {isEn ? "No alerts yet." : "এখনো কোনো নোটিফিকেশন নেই।"}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {notifications.map((note) => {
                const isCancel =
                  note.kind === "request_cancelled" ||
                  note.kind === "request_declined" ||
                  note.kind === "meetup_ended";
                return (
                  <div
                    key={note.id}
                    className={`web-card flex items-start justify-between gap-3 rounded-2xl p-4 ${
                      !note.read ? "border-[var(--accent)]/50" : ""
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            isCancel
                              ? "bg-[var(--danger-soft)] text-[var(--danger)]"
                              : note.kind === "request_accepted"
                              ? "bg-[var(--emerald-soft)] text-[var(--emerald-ink)]"
                              : "bg-[var(--accent-soft)] text-[var(--accent)]"
                          }`}
                        >
                          {isEn ? note.titleEn : note.titleBn}
                        </span>
                        {!note.read && (
                          <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                        )}
                      </div>
                      <p className="mt-1.5 text-sm text-[var(--fg)]">
                        {isEn ? note.messageEn : note.messageBn}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {history.length > 0 && (
            <div className="web-card rounded-2xl p-4">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--fg-soft)]">
                {isEn ? "Recent Activity Log" : "সাম্প্রতিক হিস্টোরি"}
              </h3>
              <div className="space-y-1.5 text-xs text-[var(--fg-muted)]">
                {history.slice(0, 8).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between border-b border-[var(--border)] pb-1.5 last:border-0 last:pb-0"
                  >
                    <span>
                      {item.alias} —{" "}
                      <strong className="text-[var(--fg)]">
                        {item.status}
                      </strong>{" "}
                      ({item.actedByMe ? (isEn ? "by you" : "আপনি") : isEn ? "by them" : "অন্য ইউজার"})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
