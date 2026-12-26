import { NextResponse } from "next/server";
import { getDb } from "@/lib/server/store";

export async function GET() {
  const db = getDb();
  return NextResponse.json({
    ok: true,
    service: "coffee-with-stranger",
    users: db.users.length,
    time: Date.now(),
  });
}
