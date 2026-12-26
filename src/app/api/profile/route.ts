import { NextResponse } from "next/server";
import { getCurrentUserIdFromCookies } from "@/lib/server/auth";
import {
  buildLiveStateForUser,
  cleanText,
  findUserById,
  sanitizePhotos,
  scheduleSave,
  validateCoffeeOrder,
  validateMood,
} from "@/lib/server/store";

export async function PUT(req: Request) {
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
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (typeof body.name === "string") {
    const clean = cleanText(body.name, 40);
    if (clean.length >= 2) user.name = clean;
  }
  if (body.age !== undefined) {
    const parsed = Number(body.age);
    if (Number.isFinite(parsed)) {
      user.age = Math.min(99, Math.max(18, Math.round(parsed)));
    }
  }
  if (typeof body.area === "string") {
    user.area = cleanText(body.area, 48) || user.area;
  }
  if (typeof body.bio === "string") {
    user.bio = cleanText(body.bio, 260);
  }
  if (body.coffeePreference !== undefined) {
    user.coffeePreference = validateCoffeeOrder(body.coffeePreference);
  }
  if (body.mood !== undefined) {
    user.mood = validateMood(body.mood);
  }
  if (Array.isArray(body.hobbies)) {
    const seen = new Set<string>();
    const cleanHobbies: string[] = [];
    for (const h of body.hobbies.slice(0, 10)) {
      const s = cleanText(h, 24);
      if (s && !seen.has(s.toLowerCase())) {
        seen.add(s.toLowerCase());
        cleanHobbies.push(s);
      }
    }
    user.hobbies = cleanHobbies;
  }
  if (Array.isArray(body.photos)) {
    user.photos = sanitizePhotos(body.photos);
  }

  user.updatedAt = Date.now();
  scheduleSave();

  return NextResponse.json({ ok: true, state: buildLiveStateForUser(user.id) });
}
