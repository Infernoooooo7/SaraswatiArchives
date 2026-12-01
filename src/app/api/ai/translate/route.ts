import { waitUntil } from "@vercel/functions";
import { and, eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";

import { db } from "@/db";
import { story, storyTranslation } from "@/db/schema";
import { isAiConfigured, models, parseTranslation, streamTranslation, whenTextStarts } from "@/lib/ai";
import { consumeAiQuota, subjectFor } from "@/lib/ai/quota";
import { LANGUAGE_CODES } from "@/lib/constants";
import { sanitizeStoryHtml } from "@/lib/sanitize";
import { getActionUser, isModerator } from "@/lib/session";
import { htmlToLite, liteToHtml } from "@/lib/text";

export const maxDuration = 120;

const bodySchema = z.object({
  storyId: z.string().min(1).max(64),
  language: z.enum(LANGUAGE_CODES),
});

/**
 * Returns a cached translation as JSON, or streams a new one as text and
 * saves it once complete, so each language is generated only once.
 */
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a language to translate into." }, { status: 400 });
  }
  const { storyId, language } = parsed.data;

  const row = await db.query.story.findFirst({
    where: eq(story.id, storyId),
    columns: { id: true, slug: true, title: true, content: true, language: true, status: true, authorId: true },
  });
  if (!row) return NextResponse.json({ error: "Story not found." }, { status: 404 });

  const viewer = await getActionUser();
  if (row.status !== "published" && viewer?.id !== row.authorId && !isModerator(viewer)) {
    return NextResponse.json({ error: "Story not found." }, { status: 404 });
  }
  if (row.language === language) {
    return NextResponse.json({ error: "The story is already in this language." }, { status: 400 });
  }

  const cached = await db.query.storyTranslation.findFirst({
    where: and(eq(storyTranslation.storyId, storyId), eq(storyTranslation.language, language)),
  });
  if (cached) {
    return NextResponse.json({ cached: true, title: cached.title, html: cached.content });
  }

  if (!isAiConfigured()) {
    return NextResponse.json({ error: "Translation isn't set up on this deployment yet." }, { status: 503 });
  }

  const quota = await consumeAiQuota(subjectFor(viewer?.id ?? null, request.headers), "translate");
  if (!quota.ok) return NextResponse.json({ error: quota.reason }, { status: 429 });

  const save = async (text: string) => {
    const { title, body } = parseTranslation(text);
    const html = sanitizeStoryHtml(liteToHtml(body));
    if (!html) return;
    await db
      .insert(storyTranslation)
      .values({ storyId, language, title: (title ?? row.title).slice(0, 200), content: html, model: models.quality })
      .onConflictDoNothing();
    revalidateTag(`translation:${storyId}:${language}`, "max");
  };

  try {
    const textStream = streamTranslation({
      title: row.title,
      lite: htmlToLite(row.content),
      from: row.language,
      to: language,
      onDone: (text) => {
        waitUntil(save(text).catch((err) => console.error("Saving translation failed", err)));
      },
    });

    const stream = await whenTextStarts(textStream);
    if (!stream) {
      return NextResponse.json(
        { error: "Translation isn't available right now. Please try again later." },
        { status: 503 },
      );
    }

    return new Response(stream.pipeThrough(new TextEncoderStream()), {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Translation failed", error);
    return NextResponse.json({ error: "Translation failed. Please try again." }, { status: 502 });
  }
}
