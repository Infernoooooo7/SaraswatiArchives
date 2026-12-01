import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/db";
import { story } from "@/db/schema";

/** Counts a read. The client calls this once per story per browser session. */
export async function POST(_request: Request, ctx: RouteContext<"/api/stories/[id]/view">) {
  const { id } = await ctx.params;
  if (!id || id.length > 64) return new NextResponse(null, { status: 400 });

  await db
    .update(story)
    .set({ views: sql`${story.views} + 1` })
    .where(and(eq(story.id, id), eq(story.status, "published")));

  return new NextResponse(null, { status: 204 });
}
