"use server";

import { timingSafeEqual } from "node:crypto";

import { count, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { after } from "next/server";

import { db } from "@/db";
import { story, user as userTable } from "@/db/schema";
import { auth } from "@/lib/auth";
import { ROLES, type Role } from "@/lib/constants";
import { getActionUser, isAdmin, isModerator, refreshSessionCache } from "@/lib/session";
import { removeUnusedUploads } from "@/lib/storage";
import {
  moderationInputSchema,
  profileInputSchema,
  zodFieldErrors,
  type ActionResult,
} from "@/lib/validation";

export async function moderateStory(input: {
  storyId: string;
  decision: "publish" | "reject";
  note?: string | null;
}): Promise<ActionResult> {
  const user = await getActionUser();
  if (!isModerator(user)) return { ok: false, error: "Only moderators can do that." };

  const parsed = moderationInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Choose publish or reject." };

  const [row] = await db
    .update(story)
    .set(
      parsed.data.decision === "publish"
        ? {
            status: "published",
            moderationNote: parsed.data.note,
            publishedAt: sql`coalesce(${story.publishedAt}, now())`,
          }
        : { status: "rejected", moderationNote: parsed.data.note },
    )
    .where(eq(story.id, parsed.data.storyId))
    .returning({ id: story.id, slug: story.slug, authorId: story.authorId });

  if (!row) return { ok: false, error: "That story no longer exists." };

  updateTag("stories");
  updateTag(`story:${row.id}`);
  updateTag(`story-slug:${row.slug}`);
  updateTag(`user:${row.authorId}`);
  return { ok: true };
}

export async function setFeatured(storyId: string, featured: boolean): Promise<ActionResult> {
  const user = await getActionUser();
  if (!isModerator(user)) return { ok: false, error: "Only moderators can feature stories." };

  const [row] = await db
    .update(story)
    .set({ featured })
    .where(eq(story.id, storyId))
    .returning({ id: story.id, slug: story.slug });
  if (!row) return { ok: false, error: "That story no longer exists." };

  updateTag("stories");
  updateTag(`story:${row.id}`);
  updateTag(`story-slug:${row.slug}`);
  return { ok: true };
}

export async function setUserRole(userId: string, role: Role): Promise<ActionResult> {
  const actor = await getActionUser();
  if (!isAdmin(actor)) return { ok: false, error: "Only admins can change roles." };
  if (!ROLES.includes(role)) return { ok: false, error: "Unknown role." };
  if (actor!.id === userId && role !== "admin") {
    return { ok: false, error: "You can't remove your own admin role." };
  }

  await db.update(userTable).set({ role }).where(eq(userTable.id, userId));
  updateTag(`user:${userId}`);
  return { ok: true };
}

export async function findUserByEmail(email: string) {
  const actor = await getActionUser();
  if (!isAdmin(actor)) return null;
  return db.query.user.findFirst({
    where: eq(userTable.email, email.trim().toLowerCase()),
    columns: { id: true, name: true, email: true, role: true },
  });
}

function tokensMatch(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/**
 * One-time bootstrap: the first person to present ADMIN_BOOTSTRAP_TOKEN while
 * signed in becomes admin. Disabled as soon as any admin exists.
 */
export async function claimAdmin(token: string): Promise<ActionResult> {
  const user = await getActionUser();
  if (!user) return { ok: false, error: "Sign in first, then open this link again." };

  const expected = process.env.ADMIN_BOOTSTRAP_TOKEN;
  if (!expected || !tokensMatch(token, expected)) {
    return { ok: false, error: "That claim link isn't valid." };
  }

  const [{ admins }] = await db
    .select({ admins: count() })
    .from(userTable)
    .where(eq(userTable.role, "admin"));
  if (admins > 0) return { ok: false, error: "This archive already has an admin." };

  await db.update(userTable).set({ role: "admin" }).where(eq(userTable.id, user.id));
  await refreshSessionCache();
  updateTag(`user:${user.id}`);
  return { ok: true };
}

export async function updateProfile(input: {
  name: string;
  bio?: string | null;
  image?: string | null;
}): Promise<ActionResult> {
  const user = await getActionUser();
  if (!user) return { ok: false, error: "Sign in first." };

  const parsed = profileInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check your details.", fieldErrors: zodFieldErrors(parsed.error) };
  }

  const image = parsed.data.image ?? null;
  await auth.api.updateUser({
    headers: await headers(),
    body: {
      name: parsed.data.name,
      bio: parsed.data.bio ?? undefined,
      image,
    },
  });

  updateTag(`user:${user.id}`);
  updateTag("stories");

  // A replaced or removed profile photo is deleted from storage.
  const previous = user.image;
  if (previous && previous !== image) after(() => removeUnusedUploads([previous], user.id));
  return { ok: true };
}
