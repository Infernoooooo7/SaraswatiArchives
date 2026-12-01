import { NextResponse } from "next/server";
import { z } from "zod";

import { isAiConfigured, streamPolish, whenTextStarts } from "@/lib/ai";
import { consumeAiQuota, subjectFor } from "@/lib/ai/quota";
import { LANGUAGE_CODES } from "@/lib/constants";
import { sanitizeStoryHtml } from "@/lib/sanitize";
import { getActionUser } from "@/lib/session";
import { htmlToLite } from "@/lib/text";

export const maxDuration = 120;

const bodySchema = z.object({
  title: z.string().max(200).default(""),
  html: z.string().min(1).max(250_000),
  language: z.enum(LANGUAGE_CODES),
});

/** Streams an edited version of the draft for the writer to accept or ignore. */
export async function POST(request: Request) {
  const user = await getActionUser();
  if (!user) return NextResponse.json({ error: "Sign in to use the writing helper." }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Write a few sentences first." }, { status: 400 });
  }

  const lite = htmlToLite(sanitizeStoryHtml(parsed.data.html));
  if (lite.length < 40) {
    return NextResponse.json({ error: "Write a few sentences first, then ask for a polish." }, { status: 400 });
  }
  if (!isAiConfigured()) {
    return NextResponse.json({ error: "The writing helper isn't set up on this deployment yet." }, { status: 503 });
  }

  const quota = await consumeAiQuota(subjectFor(user.id, request.headers), "polish");
  if (!quota.ok) return NextResponse.json({ error: quota.reason }, { status: 429 });

  try {
    const stream = await whenTextStarts(
      streamPolish({ title: parsed.data.title, lite, language: parsed.data.language }),
    );
    if (!stream) {
      return NextResponse.json(
        { error: "The writing helper isn't available right now. Please try again later." },
        { status: 503 },
      );
    }
    return new Response(stream.pipeThrough(new TextEncoderStream()), {
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  } catch (error) {
    console.error("Polish failed", error);
    return NextResponse.json({ error: "The writing helper failed. Please try again." }, { status: 502 });
  }
}
