import "server-only";

import { createHash } from "node:crypto";

import { and, count, eq, gt, lt } from "drizzle-orm";

import { db } from "@/db";
import { aiUsage } from "@/db/schema";
import { AI_DAILY_LIMITS, type AiAction } from "@/lib/constants";

const DAY_MS = 24 * 60 * 60 * 1000;
const GLOBAL_DAILY_LIMIT = Number(process.env.AI_GLOBAL_DAILY_LIMIT ?? 1500);

/** Identifies a caller without storing raw IP addresses. */
export function subjectFor(userId: string | null, headers: Headers) {
  if (userId) return `user:${userId}`;
  const ip =
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const salt = process.env.BETTER_AUTH_SECRET ?? "saraswati";
  return `ip:${createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 24)}`;
}

/**
 * Records one AI call if the caller and the whole site are under their daily
 * limits. Keeps spend on the team's AI Gateway credits predictable.
 */
export async function consumeAiQuota(subject: string, action: AiAction) {
  const since = new Date(Date.now() - DAY_MS);
  const limit = action === "moderate" ? 200 : AI_DAILY_LIMITS[action];

  const [[mine], [all]] = await Promise.all([
    db
      .select({ n: count() })
      .from(aiUsage)
      .where(
        and(
          eq(aiUsage.subject, subject),
          eq(aiUsage.action, action),
          gt(aiUsage.createdAt, since),
        ),
      ),
    db.select({ n: count() }).from(aiUsage).where(gt(aiUsage.createdAt, since)),
  ]);

  if (all.n >= GLOBAL_DAILY_LIMIT) {
    return { ok: false as const, reason: "The archive's AI helpers are resting until tomorrow. Please try again later." };
  }
  if (mine.n >= limit) {
    return { ok: false as const, reason: `You've reached today's limit for this AI helper (${limit} a day). It resets within 24 hours.` };
  }

  await db.insert(aiUsage).values({ subject, action });
  return { ok: true as const, remaining: limit - mine.n - 1 };
}

export async function pruneAiUsage() {
  await db.delete(aiUsage).where(lt(aiUsage.createdAt, new Date(Date.now() - 3 * DAY_MS)));
}
