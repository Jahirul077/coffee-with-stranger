"use client";

import dynamic from "next/dynamic";
import {
  Ban,
  Coffee,
  ExternalLink,
  Lock,
  Navigation,
  Pause,
  Play,
  Share2,
  ShieldCheck,
  Star,
  XCircle,
} from "lucide-react";
import type { CoffeeRequest, GeoPoint, Locale, PublicCafe, UserProfile } from "@/types/coffee";
import {
  estimateEtaMinutes,
  formatExactDistance,
  haversineDistanceKm,
} from "@/lib/geo";
import { getText } from "@/lib/i18n";
import { localizedArea, localizedName } from "@/lib/localize";
import { SafeImage } from "./SafeImage";

const LeafletMapInner = dynamic(
  () => import("./LeafletMapInner").then((mod) => mod.LeafletMapInner),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[var(--surface-subtle)] text-sm text-[var(--fg-muted)]">
        <Coffee className="mr-2 h-5 w-5 animate-pulse text-[var(--accent)]" />
        Loading live map…
      </div>
    ),
  }
);

interface LiveMapViewProps {
  locale: Locale;
  myLocation: GeoPoint;
  myPhotoUrl?: string;
  radiusKm: number;
  cafes: PublicCafe[];
  matchedPeers: Array<{ peer: UserProfile; request: CoffeeRequest }>;
  activeMatchPeerId: string | null;
  simulatePeerMove: boolean;
  onSelectActivePeer: (peerId: string) => void;
  onToggleSimulateMove: () => void;
  onSelectCafe: (requestId: string, cafeId: string) => void;
  onEndMeetup: (requestId: string) => void;
  onShareSafety: (peer: UserProfile, cafe?: PublicCafe) => void;
  onBlockPeer: (peerId: string) => void;
  onGoRadar: () => void;
  onOpenProfile: (peer: UserProfile) => void;
}

export function LiveMapView({
  locale,
  myLocation,
  myPhotoUrl,
  radiusKm,
  cafes,
  matchedPeers,
  activeMatchPeerId,
  simulatePeerMove,
  onSelectActivePeer,
  onToggleSimulateMove,
  onSelectCafe,
  onEndMeetup,
  onShareSafety,
  onBlockPeer,
  onGoRadar,
  onOpenProfile,
}: LiveMapViewProps) {
  const t = getText(locale);

  const activeEntry =
    matchedPeers.find((m) => m.peer.id === activeMatchPeerId) ??
    matchedPeers[0] ??
    null;

  const matchedPeer = activeEntry?.peer ?? null;
  const activeReq = activeEntry?.request ?? null;
  const selectedCafe = cafes.find((c) => c.id === activeReq?.selectedCafeId);

  const distKm = matchedPeer
    ? haversineDistanceKm(myLocation, matchedPeer.location)
    : 0;
  const eta = estimateEtaMinutes(distKm);

  const gmapsHref = matchedPeer
    ? `https://www.google.com/maps/dir/?api=1&origin=${myLocation.lat},${myLocation.lng}&destination=${selectedCafe?.location.lat ?? matchedPeer.location.lat},${selectedCafe?.location.lng ?? matchedPeer.location.lng}`
    : "#";

  return (
    <div className="space-y-4">
      {/* Switcher if multiple active matches */}
      {matchedPeers.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {matchedPeers.map(({ peer }) => {
            const name = localizedName(peer, locale);
            return (
              <button
                key={peer.id}
                type="button"
                onClick={() => onSelectActivePeer(peer.id)}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  matchedPeer?.id === peer.id
                    ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                <span className="h-5 w-5 overflow-hidden rounded-full">
                  <SafeImage
                    src={peer.photos[0]?.url || ""}
                    alt={name}
                    className="h-full w-full object-cover"
                  />
                </span>
                {name.split(" ")[0]}
              </button>
            );
          })}
        </div>
      )}

      {/* Full-width Web Split: Large Interactive Map + Telemetry Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <div className="relative h-[440px] w-full overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface-subtle)] shadow-lg lg:h-[640px]">
          <LeafletMapInner
            locale={locale}
            myLocation={myLocation}
            myPhotoUrl={myPhotoUrl}
            radiusKm={radiusKm}
            matchedPeer={matchedPeer}
            cafes={cafes}
            selectedCafeId={activeReq?.selectedCafeId}
            onSelectCafe={
              activeReq ? (cafeId) => onSelectCafe(activeReq.id, cafeId) : undefined
            }
          />

          <div className="pointer-events-none absolute left-4 right-4 top-4 z-[400] flex flex-wrap items-center justify-between gap-2">
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0d1117]/90 px-3.5 py-1.5 text-xs font-semibold text-white shadow backdrop-blur-md">
              {matchedPeer ? (
                <>
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                  <span>{t.map.mutualLive}</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5 text-orange-400" />
                  <span>
                    {t.map.approximateZone} ({radiusKm} {t.radar.km})
                  </span>
                </>
              )}
            </div>

            {matchedPeer && matchedPeer.isDemo && (
              <button
                type="button"
                onClick={onToggleSimulateMove}
                className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold shadow backdrop-blur-md transition ${
                  simulatePeerMove
                    ? "bg-[var(--emerald)] text-white"
                    : "bg-[var(--surface)] text-[var(--fg)] border border-[var(--border)]"
                }`}
              >
                {simulatePeerMove ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                {t.map.simulateMove}: {simulatePeerMove ? t.map.on : t.map.off}
              </button>
            )}
          </div>
        </div>

        {/* Right Telemetry / Cafés / Safety Panel */}
        <div className="space-y-4">
          {!matchedPeer ? (
            <div className="web-card rounded-3xl p-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--emerald-soft)] text-[var(--emerald)]">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-[var(--fg)]">
                {t.map.lockedTitle}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
                {t.map.lockedDesc}
              </p>
              <button
                type="button"
                onClick={onGoRadar}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
              >
                <Coffee className="h-4 w-4" />
                {t.map.goToRadar}
              </button>
            </div>
          ) : (
            <>
              <div className="web-card rounded-3xl p-5">
                <div className="flex items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(matchedPeer)}
                    className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-[var(--accent)]"
                  >
                    <SafeImage
                      src={matchedPeer.photos[0]?.url || ""}
                      alt={localizedName(matchedPeer, locale)}
                      className="h-full w-full object-cover"
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-lg font-bold text-[var(--fg)]">
                      {localizedName(matchedPeer, locale)}
                    </p>
                    <p className="text-xs text-[var(--fg-muted)]">
                      {localizedArea(matchedPeer, locale)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-xl font-bold text-[var(--emerald)]">
                      {formatExactDistance(distKm, locale)}
                    </p>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--fg-soft)]">
                      {t.map.distanceAway}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-center text-xs">
                  <div className="rounded-xl bg-[var(--surface-subtle)] px-3 py-2.5">
                    <span className="text-[var(--fg-muted)]">{t.map.walkEta}: </span>
                    <span className="font-bold text-[var(--fg)]">
                      {eta.walk} {t.map.min}
                    </span>
                  </div>
                  <div className="rounded-xl bg-[var(--surface-subtle)] px-3 py-2.5">
                    <span className="text-[var(--fg-muted)]">{t.map.rideEta}: </span>
                    <span className="font-bold text-[var(--fg)]">
                      {eta.ride} {t.map.min}
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onShareSafety(matchedPeer, selectedCafe)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2.5 text-xs font-semibold text-[var(--fg)] transition hover:border-[var(--border-strong)]"
                  >
                    <Share2 className="h-3.5 w-3.5 text-[var(--emerald)]" />
                    {t.map.shareSafety}
                  </button>
                  <a
                    href={gmapsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {t.map.openGmaps}
                  </a>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => activeReq && onEndMeetup(activeReq.id)}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--danger-soft)] px-3 py-2.5 text-xs font-semibold text-[var(--danger)] transition hover:opacity-90"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    {t.map.stopSharing}
                  </button>
                  <button
                    type="button"
                    onClick={() => onBlockPeer(matchedPeer.id)}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--danger-soft)] px-3 py-2.5 text-xs font-semibold text-[var(--danger)] transition hover:opacity-90"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    {t.map.reportBlock}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Suggested Safe Public Cafés */}
          <div className="web-card rounded-3xl p-5">
            <h3 className="mb-3 flex items-center gap-2 font-display text-base font-bold text-[var(--fg)]">
              <Navigation className="h-4 w-4 text-[var(--accent)]" />
              {t.map.suggestedCafes}
            </h3>
            <div className="space-y-2">
              {cafes.map((cafe) => {
                const isSelected = cafe.id === activeReq?.selectedCafeId;
                const d = haversineDistanceKm(myLocation, cafe.location);
                return (
                  <button
                    key={cafe.id}
                    type="button"
                    onClick={() =>
                      activeReq && onSelectCafe(activeReq.id, cafe.id)
                    }
                    className={`flex w-full items-center justify-between rounded-2xl border p-3 text-left transition ${
                      isSelected
                        ? "border-[var(--emerald)] bg-[var(--emerald-soft)]"
                        : "border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate text-sm font-semibold text-[var(--fg)]">
                        {cafe.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--fg-muted)]">
                        {cafe.area} • {formatExactDistance(d, locale)} •{" "}
                        <Star className="inline h-3 w-3 fill-amber-400 text-amber-400" />{" "}
                        {cafe.rating}
                      </p>
                    </div>
                    {matchedPeer && (
                      <span
                        className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-semibold ${
                          isSelected
                            ? "bg-[var(--emerald)] text-white"
                            : "bg-[var(--surface)] text-[var(--fg-muted)] border border-[var(--border)]"
                        }`}
                      >
                        {isSelected ? t.map.selectedCafe : t.map.selectCafe}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
