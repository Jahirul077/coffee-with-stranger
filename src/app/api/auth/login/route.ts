import { NextResponse } from "next/server";
import {
  checkAuthRateLimit,
  getClientIp,
  setSessionCookie,
  verifyPassword,
} from "@/lib/server/auth";
import { buildLiveStateForUser, findUserByEmail } from "@/lib/server/store";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkAuthRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes." },
      { status: 429 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  const user = findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  const state = buildLiveStateForUser(user.id);
  const res = NextResponse.json({ ok: true, state });
  setSessionCookie(res, user.id, req);
  return res;
}
