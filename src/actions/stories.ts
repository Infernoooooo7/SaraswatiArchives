"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { after } from "next/server";

import { db } from "@/db";
import { story, storyMedia, storyTranslation, type AiReview } from "@/db/schema";
import { generateInsights, isAiConfigured, reviewStory } from "@/lib/ai";
import { consumeAiQuota, subjectFor } from "@/lib/ai/quota";
import { sanitizeStoryHtml } from "@/lib/sanitize";
import { getActionUser, isModerator } from "@/lib/session";
import { removeUnusedUploads } from "@/lib/storage";
import {
  countWords,
  htmlToText,
  makeStorySlug,
  normalizeTags,
  readingMinutes,
} from "@/lib/text";
import {
  storyInputSchema,
  zodFieldErrors,
  type ActionResult,
  type StoryInput,
} from "@/lib/validation";

type SaveResult = ActionResult<{ id: string; slug: string; status: string; message: string }>;

function invalidateStory(id: string, slug: string, authorId: string) {
  updateTag("stories");
  updateTag(`story:${id}`);
  updateTag(`story-slug:${slug}`);
  updateTag(`user:${authorId}`);
}

export async function saveStory(input: StoryInput, storyId?: string): Promise<SaveResult> {
  const user = await getActionUser();
  if (!user) return { ok: false, error: "Sign in to save your story." };

  const parsed = storyInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Some details need another look.",
      fieldErrors: zodFieldErrors(parsed.error),
    };
  }
  const data = parsed.data;

  const html = sanitizeStoryHtml(data.content);
  const text = htmlToText(html);
  const submitting = data.intent === "submit";

  if (submitting && countWords(text) < 25) {
    return {
      ok: false,
      error: "Write a little more before sharing: at least a few sentences (25 words).",
      fieldErrors: { content: ["At least 25 words are needed to share a story."] },
    };
  }

  let existing:
    | {
        id: string;
        slug: string;
        status: string;
        authorId: string;
        publishedAt: Date | null;
        summary: string | null;
        coverImageUrl: string | null;
        media: { url: string }[];
      }
    | undefined;
  if (storyId) {
    existing = await db.query.story.findFirst({
      where: eq(story.id, storyId),
      columns: {
        id: true,
        slug: true,
        status: true,
        authorId: true,
        publishedAt: true,
        summary: true,
        coverImageUrl: true,
      },
      with: { media: { columns: { url: true } } },
    });
    if (!existing) return { ok: false, error: "That story no longer exists." };
    if (existing.authorId !== user.id && !isModerator(user)) {
      return { ok: false, error: "You can only edit your own stories." };
    }
  }

  let tags = normalizeTags(data.tags);
  let summary = data.summary;
  let status: "draft" | "pending" | "published" = "draft";
  let aiReview: AiReview | null = null;
  let message = "Draft saved.";

  if (submitting) {
    if (isModerator(user)) {
      status = "published";
      message = "Published.";
    } else {
      status = "pending";
      message = "Sent for review. A moderator will look at it soon.";
    }

    if (isAiConfigured()) {
      const requestHeaders = await headers();
      const subject = subjectFor(user.id, requestHeaders);
      const wantInsights = !summary || tags.length === 0;

      const [review, insights] = await Promise.allSettled([
        isModerator(user)
          ? Promise.resolve(null)
          : consumeAiQuota(subject, "moderate").then((q) =>
              q.ok ? reviewStory({ title: data.title, text }) : null,
            ),
        wantInsights
          ? consumeAiQuota(subject, "insights").then((q) =>
              q.ok
                ? generateInsights({
                    title: data.title,
                    text,
                    language: data.language,
                    category: data.category,
                    region: data.region ?? null,
                  })
                : null,
            )
          : Promise.resolve(null),
      ]);

      if (review.status === "fulfilled" && review.value) {
        const r = review.value;
        aiReview = {
          verdict: r.verdict,
          isHeritage: r.isHeritage,
          isSafe: r.isSafe,
          reasons: r.reasons,
          model: r.model,
          at: new Date().toISOString(),
        };
        if (r.verdict === "publish") {
          status = "published";
          message = "Published. Thank you for keeping this story alive.";
        }
      } else if (review.status === "rejected") {
        console.error("AI review failed", review.reason);
      }

      if (insights.status === "fulfilled" && insights.value) {
        summary = summary || insights.value.summary;
        if (tags.length === 0) tags = insights.value.tags;
      } else if (insights.status === "rejected") {
        console.error("AI insights failed", insights.reason);
      }
    }
  }

  const media = data.media.map((m, position) => ({ ...m, position }));
  const coverImageUrl =
    data.coverImageUrl ?? media.find((m) => m.kind === "image")?.url ?? null;

  const values = {
    title: data.title,
    summary,
    content: html,
    contentText: text,
    category: data.category,
    language: data.language,
    region: data.region ?? null,
    place: data.place,
    coverImageUrl,
    tags,
    status,
    aiReview,
    readingMinutes: readingMinutes(text),
    hasAudio: media.some((m) => m.kind === "audio"),
    publishedAt:
      status === "published" ? (existing?.publishedAt ?? new Date()) : (existing?.publishedAt ?? null),
    moderationNote: null,
  };

  const saved = await db.transaction(async (tx) => {
    let row: { id: string; slug: string };
    if (existing) {
      [row] = await tx
        .update(story)
        .set(values)
        .where(eq(story.id, existing.id))
        .returning({ id: story.id, slug: story.slug });
      await tx.delete(storyMedia).where(eq(storyMedia.storyId, existing.id));
      // The text changed, so cached translations are stale.
      await tx.delete(storyTranslation).where(eq(storyTranslation.storyId, existing.id));
    } else {
      [row] = await tx
        .insert(story)
        .values({ ...values, slug: makeStorySlug(data.title), authorId: user.id })
        .returning({ id: story.id, slug: story.slug });
    }

    if (media.length > 0) {
      await tx.insert(storyMedia).values(
        media.map((m) => ({
          storyId: row.id,
          kind: m.kind,
          url: m.url,
          pathname: m.pathname ?? null,
          contentType: m.contentType ?? null,
          size: m.size ?? null,
          caption: m.caption ?? null,
          transcript: m.transcript ?? null,
          position: m.position,
        })),
      );
    }
    return row;
  });

  invalidateStory(saved.id, saved.slug, existing?.authorId ?? user.id);

  if (existing) {
    // Photos and recordings taken out of the story are deleted from storage.
    const kept = new Set([coverImageUrl, ...media.map((m) => m.url)]);
    const dropped = [existing.coverImageUrl, ...existing.media.map((m) => m.url)].filter(
      (url) => url && !kept.has(url),
    );
    const ownerId = existing.authorId;
    if (dropped.length > 0) after(() => removeUnusedUploads(dropped, ownerId));
  }

  return { ok: true, data: { id: saved.id, slug: saved.slug, status, message } };
}

export async function deleteStory(storyId: string): Promise<ActionResult> {
  const user = await getActionUser();
  if (!user) return { ok: false, error: "Sign in first." };

  const existing = await db.query.story.findFirst({
    where: eq(story.id, storyId),
    columns: { id: true, slug: true, authorId: true, coverImageUrl: true },
    with: { media: { columns: { url: true } } },
  });
  if (!existing) return { ok: false, error: "That story no longer exists." };
  if (existing.authorId !== user.id && !isModerator(user)) {
    return { ok: false, error: "You can only delete your own stories." };
  }

  await db.delete(story).where(eq(story.id, storyId));
  invalidateStory(existing.id, existing.slug, existing.authorId);

  // The story's photos and recordings go with it.
  const files = [existing.coverImageUrl, ...existing.media.map((m) => m.url)];
  after(() => removeUnusedUploads(files, existing.authorId));
  return { ok: true };
}
