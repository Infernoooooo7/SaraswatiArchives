import { NextResponse } from "next/server";
import { z } from "zod";

import { generateInsights, isAiConfigured } from "@/lib/ai";
import { consumeAiQuota, subjectFor } from "@/lib/ai/quota";
import { CATEGORY_VALUES, LANGUAGE_CODES, REGION_VALUES } from "@/lib/constants";
import { sanitizeStoryHtml } from "@/lib/sanitize";
import { getActionUser } from "@/lib/session";
import { htmlToText } from "@/lib/text";

export const maxDuration = 60;

const bodySchema = z.object({
  title: z.string().max(200).default(""),
  html: z.string().min(1).max(250_000),
  language: z.enum(LANGUAGE_CODES),
  category: z.enum(CATEGORY_VALUES).optional(),
  region: z.enum(REGION_VALUES).nullable().optional(),
});

/** Suggests a summary and tags for a draft. */
export async function POST(request: Request) {
  const user = await getActionUser();
  if (!user) return NextResponse.json({ error: "Sign in to use the AI helpers." }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Write a few sentences first." }, { status: 400 });

  const text = htmlToText(sanitizeStoryHtml(parsed.data.html));
  if (text.length < 80) {
    return NextResponse.json({ error: "Write a little more (a paragraph or two) for useful suggestions." }, { status: 400 });
  }
  if (!isAiConfigured()) {
    return NextResponse.json({ error: "AI suggestions aren't set up on this deployment yet." }, { status: 503 });
  }

  const quota = await consumeAiQuota(subjectFor(user.id, request.headers), "insights");
  if (!quota.ok) return NextResponse.json({ error: quota.reason }, { status: 429 });

  try {
    const result = await generateInsights({
      title: parsed.data.title,
      text,
      language: parsed.data.language,
      category: parsed.data.category,
      region: parsed.data.region ?? null,
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error("Insights failed", error);
    return NextResponse.json({ error: "Couldn't get suggestions right now. Please try again." }, { status: 502 });
  }
}
