"use server";

import { and, count, eq, gt, sql } from "drizzle-orm";
import { revalidateTag, updateTag } from "next/cache";

import { db } from "@/db";
import { bookmark, comment, story, storyLike } from "@/db/schema";
import { getActionUser, isModerator } from "@/lib/session";
import { commentInputSchema, type ActionResult } from "@/lib/validation";

async function visibleStory(storyId: string) {
  return db.query.story.findFirst({
    where: eq(story.id, storyId),
    columns: { id: true, status: true, authorId: true },
  });
}

export async function toggleLike(
  storyId: string,
): Promise<ActionResult<{ liked: boolean; likesCount: number }>> {
  const user = await getActionUser();
  if (!user) return { ok: false, error: "Sign in to appreciate stories." };

  const target = await visibleStory(storyId);
  if (!target || target.status !== "published") {
    return { ok: false, error: "This story isn't available." };
  }

  const result = await db.transaction(async (tx) => {
    const removed = await tx
      .delete(storyLike)
      .where(and(eq(storyLike.storyId, storyId), eq(storyLike.userId, user.id)))
      .returning({ storyId: storyLike.storyId });

    if (removed.length > 0) {
      const [row] = await tx
        .update(story)
        .set({ likesCount: sql`greatest(${story.likesCount} - 1, 0)` })
        .where(eq(story.id, storyId))
        .returning({ likesCount: story.likesCount });
      return { liked: false, likesCount: row.likesCount };
    }

    await tx.insert(storyLike).values({ storyId, userId: user.id }).onConflictDoNothing();
    const [row] = await tx
      .update(story)
      .set({ likesCount: sql`${story.likesCount} + 1` })
      .where(eq(story.id, storyId))
      .returning({ likesCount: story.likesCount });
    return { liked: true, likesCount: row.likesCount };
  });

  revalidateTag(`story:${storyId}`, "max");
  return { ok: true, data: result };
}

export async function toggleBookmark(
  storyId: string,
): Promise<ActionResult<{ bookmarked: boolean }>> {
  const user = await getActionUser();
  if (!user) return { ok: false, error: "Sign in to save stories for later." };

  const target = await visibleStory(storyId);
  if (!target || target.status !== "published") {
    return { ok: false, error: "This story isn't available." };
  }

  const removed = await db
    .delete(bookmark)
    .where(and(eq(bookmark.storyId, storyId), eq(bookmark.userId, user.id)))
    .returning({ storyId: bookmark.storyId });
  if (removed.length > 0) return { ok: true, data: { bookmarked: false } };

  await db.insert(bookmark).values({ storyId, userId: user.id }).onConflictDoNothing();
  return { ok: true, data: { bookmarked: true } };
}

export type PostedComment = {
  id: string;
  body: string;
  createdAt: Date;
  user: { id: string; name: string; image: string | null };
};

export async function addComment(input: {
  storyId: string;
  body: string;
}): Promise<ActionResult<PostedComment>> {
  const user = await getActionUser();
  if (!user) return { ok: false, error: "Sign in to join the conversation." };

  const parsed = commentInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your comment." };
  }

  const target = await visibleStory(parsed.data.storyId);
  if (!target || (target.status !== "published" && !isModerator(user) && target.authorId !== user.id)) {
    return { ok: false, error: "This story isn't open for comments." };
  }

  const [recent] = await db
    .select({ n: count() })
    .from(comment)
    .where(and(eq(comment.userId, user.id), gt(comment.createdAt, new Date(Date.now() - 60_000))));
  if (recent.n >= 5) {
    return { ok: false, error: "You're commenting quickly. Wait a minute and try again." };
  }

  const created = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(comment)
      .values({ storyId: parsed.data.storyId, userId: user.id, body: parsed.data.body })
      .returning({ id: comment.id, body: comment.body, createdAt: comment.createdAt });
    await tx
      .update(story)
      .set({ commentsCount: sql`${story.commentsCount} + 1` })
      .where(eq(story.id, parsed.data.storyId));
    return row;
  });

  updateTag(`comments:${parsed.data.storyId}`);
  revalidateTag(`story:${parsed.data.storyId}`, "max");

  return {
    ok: true,
    data: { ...created, user: { id: user.id, name: user.name, image: user.image } },
  };
}

export async function deleteComment(commentId: string): Promise<ActionResult> {
  const user = await getActionUser();
  if (!user) return { ok: false, error: "Sign in first." };

  const target = await db.query.comment.findFirst({
    where: eq(comment.id, commentId),
    columns: { id: true, userId: true, storyId: true },
  });
  if (!target) return { ok: false, error: "That comment was already removed." };
  if (target.userId !== user.id && !isModerator(user)) {
    return { ok: false, error: "You can only remove your own comments." };
  }

  await db.transaction(async (tx) => {
    await tx.delete(comment).where(eq(comment.id, commentId));
    await tx
      .update(story)
      .set({ commentsCount: sql`greatest(${story.commentsCount} - 1, 0)` })
      .where(eq(story.id, target.storyId));
  });

  updateTag(`comments:${target.storyId}`);
  revalidateTag(`story:${target.storyId}`, "max");
  return { ok: true };
}
