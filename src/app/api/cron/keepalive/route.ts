import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { pruneAiUsage } from "@/lib/ai/quota";
import { sweepAbandonedUploads } from "@/lib/storage";

/**
 * Daily housekeeping, scheduled in vercel.json (Vercel Schedules, path
 * target). Touches the database so a free-tier Postgres doesn't pause for
 * inactivity, prunes old AI usage rows and deletes uploads that never made it
 * into a saved story. The route is public, so it only runs for requests
 * carrying CRON_SECRET.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await db.execute(sql`select 1`);
  await pruneAiUsage();

  let uploads: { checked: number; deleted: number } | { error: string };
  try {
    uploads = await sweepAbandonedUploads();
  } catch (error) {
    console.error("Upload sweep failed", error);
    uploads = { error: "sweep failed" };
  }

  return NextResponse.json({ ok: true, uploads, at: new Date().toISOString() });
}
