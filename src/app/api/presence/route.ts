import { NextResponse } from "next/server";
import { getCurrentUserIdFromCookies } from "@/lib/server/auth";
import { isValidGeoPoint } from "@/lib/geo";
import {
  ONLINE_TTL_MS,
  buildLiveStateForUser,
  findUserById,
  scheduleSave,
} from "@/lib/server/store";

export async function POST(req: Request) {
  const userId = await getCurrentUserIdFromCookies();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const user = findUserById(userId);
  if (!user) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const now = Date.now();

  if (typeof body.isOnline === "boolean") {
    user.isOnline = body.isOnline;
    if (body.isOnline) {
      user.sessionExpiresAt = now + ONLINE_TTL_MS;
    }
  }

  if (typeof body.radiusKm === "number" && Number.isFinite(body.radiusKm)) {
    user.radiusKm = Math.min(50, Math.max(1, Math.round(body.radiusKm)));
  }

  if (body.location && typeof body.location === "object") {
    const loc = body.location as {
      lat?: number;
      lng?: number;
      accuracyMeters?: number;
      mode?: string;
    };
    const candidate = {
      lat: loc.lat,
      lng: loc.lng,
      accuracyMeters:
        typeof loc.accuracyMeters === "number" && Number.isFinite(loc.accuracyMeters)
          ? Math.max(1, Math.round(loc.accuracyMeters))
          : undefined,
      updatedAt: now,
    };
    if (isValidGeoPoint(candidate)) {
      user.location = candidate;
      user.gpsMode = loc.mode === "manual" ? "manual" : "real";
    }
  }

  user.lastSeenAt = now;
  user.updatedAt = now;
  scheduleSave();

  return NextResponse.json({ ok: true, state: buildLiveStateForUser(user.id) });
}
