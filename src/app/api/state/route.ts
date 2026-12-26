import { NextResponse } from "next/server";
import { getCurrentUserIdFromCookies } from "@/lib/server/auth";
import { buildLiveStateForUser } from "@/lib/server/store";

export async function GET() {
  const userId = await getCurrentUserIdFromCookies();
  if (!userId) {
    return NextResponse.json({ authenticated: false, state: null }, { status: 200 });
  }
  const state = buildLiveStateForUser(userId);
  if (!state) {
    return NextResponse.json({ authenticated: false, state: null }, { status: 200 });
  }
  return NextResponse.json({ authenticated: true, state });
}
