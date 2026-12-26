import { NextResponse } from "next/server";
import {
  checkAuthRateLimit,
  getClientIp,
  hashPassword,
  setSessionCookie,
} from "@/lib/server/auth";
import {
  buildLiveStateForUser,
  cleanText,
  createUser,
  findUserByEmail,
} from "@/lib/server/store";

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
  const name = cleanText(body.name, 40);
  const age = Number(body.age);
  const area = cleanText(body.area, 48);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters." },
      { status: 400 }
    );
  }
  if (!name || name.length < 2) {
    return NextResponse.json(
      { error: "Please enter your name." },
      { status: 400 }
    );
  }
  if (!Number.isFinite(age) || age < 18 || age > 99) {
    return NextResponse.json(
      { error: "You must be 18 or older to join." },
      { status: 400 }
    );
  }

  if (findUserByEmail(email)) {
    return NextResponse.json(
      { error: "An account with this email already exists. Please log in." },
      { status: 409 }
    );
  }

  const user = createUser({
    email,
    passwordHash: hashPassword(password),
    name,
    age,
    area: area || "Nearby",
  });

  const state = buildLiveStateForUser(user.id);
  const res = NextResponse.json({ ok: true, state }, { status: 201 });
  setSessionCookie(res, user.id, req);
  return res;
}
