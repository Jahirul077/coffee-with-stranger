import { NextResponse } from "next/server";
import { getCurrentUserIdFromCookies } from "@/lib/server/auth";
import {
  buildLiveStateForUser,
  findUserById,
  getDb,
  makeAnonymousAlias,
  newId,
  pushNotification,
  scheduleSave,
  validateSlot,
} from "@/lib/server/store";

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

  const peerId = typeof body.peerId === "string" ? body.peerId : "";
  if (!peerId || peerId === me.id) {
    return NextResponse.json({ error: "Invalid recipient" }, { status: 400 });
  }

  const peer = findUserById(peerId);
  if (!peer) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (me.blockedIds.includes(peer.id) || peer.blockedIds.includes(me.id)) {
    return NextResponse.json({ error: "Cannot request this user" }, { status: 403 });
  }

  if (!me.isOnline) {
    return NextResponse.json(
      { error: "Turn on 'I Want Coffee' radar first." },
      { status: 400 }
    );
  }

  const db = getDb();
  const duplicate = db.requests.find(
    (r) =>
      (r.status === "pending" || r.status === "accepted") &&
      ((r.fromUserId === me.id && r.toUserId === peer.id) ||
        (r.fromUserId === peer.id && r.toUserId === me.id))
  );
  if (duplicate) {
    return NextResponse.json(
      { error: "An active request or match already exists." },
      { status: 409 }
    );
  }

  const now = Date.now();
  const presetSlot = validateSlot(body.presetSlot);
  const request = {
    id: newId("req"),
    fromUserId: me.id,
    toUserId: peer.id,
    presetSlot,
    status: "pending" as const,
    createdAt: now,
    updatedAt: now,
  };
  db.requests.unshift(request);
  scheduleSave();

  const alias = makeAnonymousAlias(me.id);
  pushNotification({
    userId: peer.id,
    kind: "request_received",
    requestId: request.id,
    titleEn: "New Coffee Request",
    titleBn: "নতুন কফি রিকোয়েস্ট",
    messageEn: `${alias} sent you a coffee request. Accept to unlock their full profile & live location.`,
    messageBn: `${alias} আপনাকে কফি রিকোয়েস্ট পাঠিয়েছেন। অ্যাক্সেপ্ট করলে ফুল প্রোফাইল ও লাইভ লোকেশন আনলক হবে।`,
  });

  return NextResponse.json(
    { ok: true, requestId: request.id, state: buildLiveStateForUser(me.id) },
    { status: 201 }
  );
}
