import { NextResponse } from "next/server";
import { getCurrentUserIdFromCookies } from "@/lib/server/auth";
import {
  buildLiveStateForUser,
  findUserById,
  getDb,
  makeAnonymousAlias,
  pushNotification,
  scheduleSave,
} from "@/lib/server/store";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getCurrentUserIdFromCookies();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const me = findUserById(userId);
  if (!me) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const { id } = await context.params;
  const db = getDb();
  const target = db.requests.find((r) => r.id === id);
  if (!target) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }
  if (target.fromUserId !== me.id && target.toUserId !== me.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const action = typeof body.action === "string" ? body.action : "";
  const now = Date.now();
  const otherUserId =
    target.fromUserId === me.id ? target.toUserId : target.fromUserId;
  const myAlias = makeAnonymousAlias(me.id);

  if (action === "accept") {
    if (target.toUserId !== me.id || target.status !== "pending") {
      return NextResponse.json(
        { error: "Only pending incoming requests can be accepted." },
        { status: 400 }
      );
    }
    target.status = "accepted";
    target.actedByUserId = me.id;
    target.updatedAt = now;
    scheduleSave();

    pushNotification({
      userId: otherUserId,
      kind: "request_accepted",
      requestId: target.id,
      titleEn: "Request Accepted!",
      titleBn: "রিকোয়েস্ট অ্যাক্সেপ্ট হয়েছে!",
      messageEn: `${me.name} accepted your coffee request! Full profile & live GPS location are now unlocked.`,
      messageBn: `${me.name} আপনার কফি রিকোয়েস্ট অ্যাক্সেপ্ট করেছেন! ফুল প্রোফাইল ও লাইভ লোকেশন এখন আনলক।`,
    });
  } else if (action === "decline") {
    if (target.toUserId !== me.id || target.status !== "pending") {
      return NextResponse.json(
        { error: "Cannot decline this request." },
        { status: 400 }
      );
    }
    target.status = "declined";
    target.actedByUserId = me.id;
    target.updatedAt = now;
    scheduleSave();

    pushNotification({
      userId: otherUserId,
      kind: "request_declined",
      requestId: target.id,
      titleEn: "Request Declined",
      titleBn: "রিকোয়েস্ট বাতিল হয়েছে",
      messageEn: `${myAlias} declined your coffee request. Your profile & live location stayed private.`,
      messageBn: `${myAlias} আপনার কফি রিকোয়েস্টটি বাতিল করেছেন। আপনার প্রোফাইল ও লোকেশন নিরাপদ ছিল।`,
    });
  } else if (action === "cancel") {
    if (target.fromUserId !== me.id || target.status !== "pending") {
      return NextResponse.json(
        { error: "Only your own pending requests can be cancelled." },
        { status: 400 }
      );
    }
    target.status = "cancelled";
    target.actedByUserId = me.id;
    target.updatedAt = now;
    scheduleSave();

    pushNotification({
      userId: otherUserId,
      kind: "request_cancelled",
      requestId: target.id,
      titleEn: "Coffee Request Cancelled",
      titleBn: "কফি রিকোয়েস্ট ক্যানসেল হয়েছে",
      messageEn: `${myAlias} cancelled their coffee request to you.`,
      messageBn: `${myAlias} আপনার কাছে পাঠানো কফি রিকোয়েস্টটি ক্যানসেল করেছেন।`,
    });
  } else if (action === "end") {
    if (target.status !== "accepted") {
      return NextResponse.json(
        { error: "No active meetup to end." },
        { status: 400 }
      );
    }
    target.status = "ended";
    target.actedByUserId = me.id;
    target.updatedAt = now;
    scheduleSave();

    pushNotification({
      userId: otherUserId,
      kind: "meetup_ended",
      requestId: target.id,
      titleEn: "Meetup Ended",
      titleBn: "মিটআপ শেষ হয়েছে",
      messageEn: `${me.name} ended the coffee meetup and stopped live location sharing.`,
      messageBn: `${me.name} মিটআপ শেষ করেছেন ও লাইভ লোকেশন শেয়ারিং বন্ধ করেছেন।`,
    });
  } else if (action === "select_cafe") {
    if (target.status !== "accepted") {
      return NextResponse.json({ error: "Not matched." }, { status: 400 });
    }
    if (typeof body.cafeId === "string" && body.cafeId.length <= 32) {
      target.selectedCafeId = body.cafeId;
      target.updatedAt = now;
      scheduleSave();
    }
  } else {
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }

  return NextResponse.json({ ok: true, state: buildLiveStateForUser(me.id) });
}
