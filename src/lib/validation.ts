import { z } from "zod";

import {
  CATEGORY_VALUES,
  LANGUAGE_CODES,
  REGION_VALUES,
} from "@/lib/constants";
import { isAllowedMediaUrl } from "@/lib/media-url";

const mediaUrl = z
  .string()
  .max(2048)
  .refine(isAllowedMediaUrl, "Media must be uploaded through Saraswati Archives.");

export const mediaInputSchema = z.object({
  kind: z.enum(["image", "audio", "video"]),
  url: mediaUrl,
  pathname: z.string().max(512).optional().nullable(),
  contentType: z.string().max(120).optional().nullable(),
  size: z.number().int().nonnegative().max(200 * 1024 * 1024).optional().nullable(),
  caption: z.string().trim().max(300).optional().nullable(),
  transcript: z.string().trim().max(50_000).optional().nullable(),
});

export type MediaInput = z.infer<typeof mediaInputSchema>;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

export const storyInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Give the story a title of at least 3 characters.")
    .max(140, "Keep the title under 140 characters."),
  summary: optionalText(400),
  content: z.string().max(250_000, "This story is too long to save in one piece."),
  category: z.enum(CATEGORY_VALUES),
  language: z.enum(LANGUAGE_CODES),
  region: z.enum(REGION_VALUES).optional().nullable(),
  place: optionalText(120),
  coverImageUrl: mediaUrl.optional().nullable(),
  tags: z.array(z.string().max(60)).max(20).default([]),
  media: z.array(mediaInputSchema).max(24).default([]),
  intent: z.enum(["draft", "submit"]),
});

export type StoryInput = z.input<typeof storyInputSchema>;
export type StoryInputParsed = z.output<typeof storyInputSchema>;

export const commentInputSchema = z.object({
  storyId: z.string().min(1).max(64),
  body: z
    .string()
    .trim()
    .min(1, "Write something before posting.")
    .max(2000, "Comments can be up to 2,000 characters."),
});

export const profileInputSchema = z.object({
  name: z.string().trim().min(1, "Your name can't be empty.").max(80),
  bio: optionalText(500),
  image: mediaUrl.optional().nullable(),
});

export const moderationInputSchema = z.object({
  storyId: z.string().min(1).max(64),
  decision: z.enum(["publish", "reject"]),
  note: optionalText(500),
});

export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export function zodFieldErrors(error: z.ZodError) {
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}
