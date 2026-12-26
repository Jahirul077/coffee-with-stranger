import { NextResponse } from "next/server";
import { getDb } from "@/lib/server/store";

export async function GET() {
  const db = getDb();
  return NextResponse.json({
    ok: true,
    status: "live",
    service: "coffee-with-stranger",
    version: "1.1.0",
    users: db.users.length,
    time: Date.now(),
  });
}
