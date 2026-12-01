import { NextResponse } from "next/server";
import { z } from "zod";

import { isAiConfigured, isMock, transcribeRecording } from "@/lib/ai";
import { consumeAiQuota, subjectFor } from "@/lib/ai/quota";
import { isAllowedMediaUrl } from "@/lib/media-url";
import { getActionUser } from "@/lib/session";

export const maxDuration = 300;

const MAX_TRANSCRIBE_BYTES = 25 * 1024 * 1024;

const bodySchema = z.object({
  url: z.string().max(2048).refine(isAllowedMediaUrl),
  size: z.number().int().nonnegative().optional(),
});

/** Turns an uploaded recording into text the teller can edit. */
export async function POST(request: Request) {
  const user = await getActionUser();
  if (!user) return NextResponse.json({ error: "Sign in to transcribe recordings." }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That recording can't be transcribed." }, { status: 400 });

  if ((parsed.data.size ?? 0) > MAX_TRANSCRIBE_BYTES) {
    return NextResponse.json(
      { error: "Recordings up to 25 MB can be transcribed. Trim it or split it into parts." },
      { status: 400 },
    );
  }
  if (!isAiConfigured()) {
    return NextResponse.json({ error: "Transcription isn't set up on this deployment yet." }, { status: 503 });
  }
  if (parsed.data.url.startsWith("/") && !isMock()) {
    return NextResponse.json({ error: "Local uploads can only be transcribed in mock mode." }, { status: 400 });
  }

  const quota = await consumeAiQuota(subjectFor(user.id, request.headers), "transcribe");
  if (!quota.ok) return NextResponse.json({ error: quota.reason }, { status: 429 });

  try {
    const result = await transcribeRecording(parsed.data.url);
    if (!result.text) {
      return NextResponse.json({ error: "No speech was found in this recording." }, { status: 422 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error("Transcription failed", error);
    return NextResponse.json({ error: "Transcription failed. Please try again." }, { status: 502 });
  }
}
