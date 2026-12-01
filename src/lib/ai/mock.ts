import { getLanguage } from "@/lib/constants";
import { normalizeTags } from "@/lib/text";

/**
 * Deterministic stand-ins used when AI_MOCK=1 (local development without
 * gateway access, and the end-to-end tests). They exercise the same code
 * paths as the real models.
 */

export function insights(input: { title: string; text: string; category?: string }) {
  const firstSentence = input.text.split(/(?<=[.!?।])\s+/)[0]?.slice(0, 200) ?? "";
  return {
    summary: firstSentence || `A story titled “${input.title}”.`,
    tags: normalizeTags([input.category ?? "heritage", "oral history", "community"]),
  };
}

export function review(input: { title: string; text: string }) {
  const flagged = /\b(spam|buy now|casino)\b/i.test(`${input.title} ${input.text}`);
  return {
    verdict: flagged ? ("review" as const) : ("publish" as const),
    isHeritage: !flagged,
    isSafe: !flagged,
    reasons: flagged ? ["Looks like promotional content"] : [],
    model: "mock",
  };
}

function toStream(text: string, onDone?: (t: string) => Promise<void> | void) {
  const chunks = text.match(/[\s\S]{1,24}/g) ?? [text];
  return new ReadableStream<string>({
    async start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(chunk);
        await new Promise((r) => setTimeout(r, 8));
      }
      await onDone?.(text);
      controller.close();
    },
  });
}

export function streamTranslation(input: {
  title: string;
  lite: string;
  to: string;
  onDone: (text: string) => Promise<void> | void;
}) {
  const lang = getLanguage(input.to);
  const text = `TITLE: ${input.title} (${lang?.native ?? input.to})\n\n${input.lite
    .split(/\n{2,}/)
    .map((p) => `[${lang?.native ?? input.to}] ${p}`)
    .join("\n\n")}`;
  return toStream(text, input.onDone);
}

export function streamPolish(input: { lite: string }) {
  return toStream(
    input.lite
      .split(/\n{2,}/)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join("\n\n"),
  );
}

export function transcript() {
  return {
    text: "This is a sample transcript of the recording. In the evenings my grandmother sang this song while the rice was being pounded.",
    language: "en",
  };
}
