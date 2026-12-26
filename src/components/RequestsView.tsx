"use client";

import { useState } from "react";
import {
  Check,
  Clock,
  Coffee,
  MapPin,
  MessageSquareOff,
  ShieldAlert,
  X,
} from "lucide-react";
import type { CoffeeRequest, GeoPoint, Locale, UserProfile } from "@/types/coffee";
import { formatExactDistance, formatFuzzyDistance, haversineDistanceKm } from "@/lib/geo";
import { PRESET_SLOTS, getText } from "@/lib/i18n";
import { localizedArea, localizedHobbies, localizedName } from "@/lib/localize";
import { SafeImage } from "./SafeImage";

interface RequestsViewProps {
  locale: Locale;
  myLocation: GeoPoint;
  peers: UserProfile[];
  requests: CoffeeRequest[];
  onAccept: (requestId: string) => void;
  onDecline: (requestId: string) => void;
  onCancel: (requestId: string) => void;
  onEndMeetup: (requestId: string) => void;
  onOpenProfile: (peer: UserProfile) => void;
  onOpenLiveMap: (peerId: string) => void;
}

export function RequestsView({
  locale,
  myLocation,
  peers,
  requests,
  onAccept,
  onDecline,
  onCancel,
  onEndMeetup,
  onOpenProfile,
  onOpenLiveMap,
}: RequestsViewProps) {
  const t = getText(locale);
  const [subTab, setSubTab] = useState<"received" | "sent" | "matched">("received");

  const peerMap = new Map(peers.map((p) => [p.id, p]));

  const received = requests.filter(
    (r) => r.direction === "incoming" && r.status === "pending" && peerMap.has(r.peerId)
  );
  const sent = requests.filter(
    (r) => r.direction === "outgoing" && r.status === "pending" && peerMap.has(r.peerId)
  );
  const matched = requests.filter(
    (r) => r.status === "accepted" && peerMap.has(r.peerId)
  );

  const tabs = [
    { id: "received" as const, label: t.requests.received, count: received.length },
    { id: "sent" as const, label: t.requests.sent, count: sent.length },
    { id: "matched" as const, label: t.requests.matched, count: matched.length },
  ];

  const activeList =
    subTab === "received" ? received : subTab === "sent" ? sent : matched;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header panel */}
      <div className="web-card flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent)]">
            <MessageSquareOff className="h-3.5 w-3.5" />
            {t.noChatBadge}
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--fg)]">
            {t.requests.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">{t.requests.subtitle}</p>
        </div>

        {/* Sub-tabs */}
        <div className="flex shrink-0 gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-1.5">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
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
                    : "bg-[var(--border)] text-[var(--fg-muted)]"
                }`}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Privacy reminder on received */}
      {subTab === "received" && received.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-4 py-3 text-xs text-[var(--fg)]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
          <p>{t.requests.acceptPrivacyTip}</p>
        </div>
      )}

      {/* List */}
      {activeList.length === 0 ? (
        <div className="web-card flex flex-col items-center justify-center rounded-3xl border-dashed px-6 py-16 text-center">
          <Coffee className="h-11 w-11 text-[var(--fg-soft)]" />
          <p className="mt-3 text-sm font-medium text-[var(--fg-muted)]">
            {subTab === "received"
              ? t.requests.emptyReceived
              : subTab === "sent"
              ? t.requests.emptySent
              : t.requests.emptyMatched}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {activeList.map((req) => {
            const peer = peerMap.get(req.peerId)!;
            const dist = haversineDistanceKm(myLocation, peer.location);
            const isMatched = req.status === "accepted";
            const name = localizedName(peer, locale);
            const area = localizedArea(peer, locale);
            const hobbies = localizedHobbies(peer, locale);

            return (
              <div
                key={req.id}
                className="web-card flex flex-col justify-between rounded-3xl p-5"
              >
                <div className="flex items-start gap-4">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(peer)}
                    className="relative h-24 w-20 shrink-0 overflow-hidden rounded-2xl bg-[var(--surface-subtle)]"
                  >
                    <SafeImage
                      src={peer.photos[0]?.url || ""}
                      alt={name}
                      className="h-full w-full object-cover"
                    />
                  </button>

                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onOpenProfile(peer)}
                      className="block truncate font-display text-lg font-bold text-[var(--fg)] hover:text-[var(--accent)]"
                    >
                      {name}, {peer.age}
                    </button>
                    <p className="text-xs text-[var(--fg-muted)]">{area}</p>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 font-semibold text-[var(--fg)]">
                        <MapPin className="h-3 w-3 text-[var(--accent)]" />
                        {isMatched
                          ? formatExactDistance(dist, locale)
                          : formatFuzzyDistance(dist, locale)}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 font-medium text-[var(--fg-muted)]">
                        <Clock className="h-3 w-3" />
                        {PRESET_SLOTS[req.presetSlot][locale]}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {hobbies.slice(0, 3).map((h) => (
                        <span
                          key={h}
                          className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[10px] font-medium text-[var(--fg-muted)]"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-4 flex gap-2 border-t border-[var(--border)] pt-4">
                  {subTab === "received" && (
                    <>
                      <button
                        type="button"
                        onClick={() => onDecline(req.id)}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs font-semibold text-[var(--fg-muted)] transition hover:text-[var(--fg)]"
                      >
                        <X className="h-3.5 w-3.5" />
                        {t.requests.decline}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAccept(req.id)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--emerald)] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90"
                      >
                        <Check className="h-4 w-4" />
                        {t.requests.accept}
                      </button>
                    </>
                  )}

                  {subTab === "sent" && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenProfile(peer)}
                        className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs font-semibold text-[var(--fg)]"
                      >
                        {t.radar.viewProfile}
                      </button>
                      <button
                        type="button"
                        onClick={() => onCancel(req.id)}
                        className="rounded-xl bg-[var(--danger-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--danger)]"
                      >
                        {t.requests.cancel}
                      </button>
                    </>
                  )}

                  {subTab === "matched" && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenLiveMap(peer.id)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--fg)] px-4 py-2.5 text-xs font-semibold text-[var(--surface)] transition hover:opacity-90"
                      >
                        <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                        {t.requests.openMap}
                      </button>
                      <button
                        type="button"
                        onClick={() => onEndMeetup(req.id)}
                        className="rounded-xl bg-[var(--danger-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--danger)]"
                      >
                        {t.requests.endMeetup}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
