import { NextResponse } from "next/server";
import { getCurrentUserIdFromCookies } from "@/lib/server/auth";
import {
  addSafetyReport,
  buildLiveStateForUser,
  findUserById,
  getDb,
  makeAnonymousAlias,
  pushNotification,
  scheduleSave,
} from "@/lib/server/store";
import type { DbReport } from "@/lib/server/types";

const VALID_REASONS = new Set<DbReport["reason"]>([
  "fake_profile",
  "uncomfortable",
  "unsafe_location",
  "spam",
  "other",
]);

export async function POST(req: Request) {
  const userId = await getCurrentUserIdFromCookies();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const me = findUserById(userId);
  if (!me) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "";
  const peerId = typeof body.peerId === "string" ? body.peerId : "";
  if (!peerId || peerId === me.id) {
    return NextResponse.json({ error: "Invalid user" }, { status: 400 });
  }

  if (action === "unblock") {
    me.blockedIds = me.blockedIds.filter((id) => id !== peerId);
    scheduleSave();
    return NextResponse.json({ ok: true, state: buildLiveStateForUser(me.id) });
  }

  if (action === "block" || action === "report") {
    if (action === "report") {
      const rawReason = String(body.reason || "other") as DbReport["reason"];
      const reason = VALID_REASONS.has(rawReason) ? rawReason : "other";
      addSafetyReport({ reporterId: me.id, targetUserId: peerId, reason });
    }

    if (!me.blockedIds.includes(peerId)) {
      me.blockedIds.push(peerId);
    }

    // Immediately terminate any active pending request or matched live share
    const db = getDb();
    const now = Date.now();
    for (const r of db.requests) {
      const involvesBoth =
        (r.fromUserId === me.id && r.toUserId === peerId) ||
        (r.fromUserId === peerId && r.toUserId === me.id);
      if (involvesBoth && (r.status === "pending" || r.status === "accepted")) {
        const wasAccepted = r.status === "accepted";
        r.status = wasAccepted ? "ended" : "cancelled";
        r.actedByUserId = me.id;
        r.updatedAt = now;

        pushNotification({
          userId: peerId,
          kind: wasAccepted ? "meetup_ended" : "request_cancelled",
          requestId: r.id,
          titleEn: wasAccepted ? "Meetup Ended" : "Request Cancelled",
          titleBn: wasAccepted ? "মিটআপ শেষ হয়েছে" : "রিকোয়েস্ট ক্যানসেল হয়েছে",
          messageEn: `${makeAnonymousAlias(me.id)} ended the connection and stopped location sharing.`,
          messageBn: `${makeAnonymousAlias(me.id)} কানেকশন ও লোকেশন শেয়ারিং বন্ধ করেছেন।`,
        });
      }
    }
    scheduleSave();
    return NextResponse.json({ ok: true, state: buildLiveStateForUser(me.id) });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
