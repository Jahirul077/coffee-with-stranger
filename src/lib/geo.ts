import type { GeoPoint } from "@/types/coffee";

const EARTH_RADIUS_KM = 6371;

export function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function toDegrees(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Computes great-circle distance in kilometers between two coordinates.
 */
export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return EARTH_RADIUS_KM * c;
}

/**
 * Computes bearing in radians from point a -> point b (0 = North, PI/2 = East).
 */
export function bearingRadians(a: GeoPoint, b: GeoPoint): number {
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const dLng = toRadians(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return Math.atan2(y, x);
}

/**
 * Projects a coordinate offset from an origin given distance (km) and bearing (radians).
 */
export function offsetPoint(
  origin: GeoPoint,
  distanceKm: number,
  bearingRad: number,
  updatedAt?: number
): GeoPoint {
  const angular = distanceKm / EARTH_RADIUS_KM;
  const lat1 = toRadians(origin.lat);
  const lng1 = toRadians(origin.lng);

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angular) +
      Math.cos(lat1) * Math.sin(angular) * Math.cos(bearingRad)
  );
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(bearingRad) * Math.sin(angular) * Math.cos(lat1),
      Math.cos(angular) - Math.sin(lat1) * Math.sin(lat2)
    );

  return {
    lat: toDegrees(lat2),
    lng: toDegrees(lng2),
    updatedAt: updatedAt ?? Date.now(),
  };
}

/**
 * Privacy-preserving distance display BEFORE a mutual match.
 * Rounds to safe buckets so strangers cannot trilaterate exact position.
 */
export function formatFuzzyDistance(distanceKm: number, locale: "bn" | "en"): string {
  const rounded = distanceKm < 1 ? Math.max(0.4, Math.round(distanceKm * 5) / 5) : Math.round(distanceKm * 10) / 10;
  const formatted = rounded < 1 ? `~${rounded.toFixed(1)}` : `~${rounded.toFixed(1)}`;
  return locale === "bn" ? `${formatted} কিমি দূরে` : `${formatted} km away`;
}

/**
 * Exact distance display AFTER a mutual match.
 */
export function formatExactDistance(distanceKm: number, locale: "bn" | "en"): string {
  if (distanceKm < 1) {
    const meters = Math.max(25, Math.round(distanceKm * 1000));
    return locale === "bn" ? `${meters} মিটার` : `${meters} m`;
  }
  return locale === "bn" ? `${distanceKm.toFixed(2)} কিমি` : `${distanceKm.toFixed(2)} km`;
}

/**
 * Estimates walking / ride ETA in minutes.
 */
export function estimateEtaMinutes(distanceKm: number): { walk: number; ride: number } {
  const walk = Math.max(1, Math.round((distanceKm / 4.8) * 60));
  const ride = Math.max(2, Math.round((distanceKm / 18) * 60));
  return { walk, ride };
}

/**
 * Computes midpoint between two matched users for recommending safe public cafés.
 */
export function midpoint(a: GeoPoint, b: GeoPoint): GeoPoint {
  return {
    lat: (a.lat + b.lat) / 2,
    lng: (a.lng + b.lng) / 2,
    updatedAt: Date.now(),
  };
}

/**
 * Moves a coordinate closer to target by stepKm (used for live demo simulation).
 */
export function stepToward(current: GeoPoint, target: GeoPoint, stepKm: number): GeoPoint {
  const dist = haversineDistanceKm(current, target);
  if (dist <= stepKm + 0.08) {
    return current;
  }
  const bearing = bearingRadians(current, target);
  return offsetPoint(current, stepKm, bearing);
}

/**
 * Validates that lat/lng are finite WGS84 coordinates.
 */
export function isValidGeoPoint(p: Partial<GeoPoint> | null | undefined): p is GeoPoint {
  if (!p) return false;
  return (
    typeof p.lat === "number" &&
    typeof p.lng === "number" &&
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng) &&
    p.lat >= -90 &&
    p.lat <= 90 &&
    p.lng >= -180 &&
    p.lng <= 180
  );
}
