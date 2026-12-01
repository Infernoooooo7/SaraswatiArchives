import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { pruneAiUsage } from "@/lib/ai/quota";

/**
 * Daily housekeeping, scheduled in vercel.json (Vercel Schedules, path
 * target). Touches the database so a free-tier Postgres doesn't pause for
 * inactivity, and prunes old AI usage rows. The route is public, so it only
 * runs for requests carrying CRON_SECRET.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await db.execute(sql`select 1`);
  await pruneAiUsage();
  return NextResponse.json({ ok: true, at: new Date().toISOString() });
}
