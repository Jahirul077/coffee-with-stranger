import { NextResponse } from "next/server";
import { getCurrentUserIdFromCookies } from "@/lib/server/auth";
import { buildLiveStateForUser, getDb, scheduleSave } from "@/lib/server/store";

export async function POST() {
  const userId = await getCurrentUserIdFromCookies();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  let changed = false;
  for (const note of db.notifications) {
    if (note.userId === userId && !note.read) {
      note.read = true;
      changed = true;
    }
  }
  if (changed) scheduleSave();
  return NextResponse.json({ ok: true, state: buildLiveStateForUser(userId) });
}
