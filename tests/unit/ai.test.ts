import { describe, expect, it } from "vitest";

import { parseTranslation } from "@/lib/ai/parse";
import { whenTextStarts } from "@/lib/ai/stream";

function streamOf(chunks: string[], failAfter?: number) {
  let i = 0;
  return new ReadableStream<string>({
    pull(controller) {
      if (failAfter !== undefined && i === failAfter) {
        controller.error(new Error("provider failed"));
        return;
      }
      if (i < chunks.length) controller.enqueue(chunks[i++]);
      else controller.close();
    },
  });
}

async function readAll(stream: ReadableStream<string>) {
  const reader = stream.getReader();
  let text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return text;
    text += value;
  }
}

describe("parseTranslation", () => {
  it("splits the title line from the body", () => {
    expect(parseTranslation("TITLE: गाय जिसने वचन निभाया\n\nपहला अनुच्छेद\n\nदूसरा")).toEqual({
      title: "गाय जिसने वचन निभाया",
      body: "पहला अनुच्छेद\n\nदूसरा",
    });
  });

  it("falls back to the whole text when no title line is present", () => {
    expect(parseTranslation("Just a body")).toEqual({ title: null, body: "Just a body" });
  });
});

describe("whenTextStarts", () => {
  it("passes every chunk through once text arrives", async () => {
    const stream = await whenTextStarts(streamOf(["", "\n", "TITLE: ", "गाय", "\n\nपहला"]));
    expect(stream).not.toBeNull();
    expect(await readAll(stream!)).toBe("\nTITLE: गाय\n\nपहला");
  });

  it("returns null when the model produced nothing", async () => {
    expect(await whenTextStarts(streamOf([]))).toBeNull();
    expect(await whenTextStarts(streamOf(["", "  ", "\n"]))).toBeNull();
  });

  it("returns null when the stream fails before any text", async () => {
    expect(await whenTextStarts(streamOf(["", "more"], 1))).toBeNull();
  });

  it("surfaces a failure that happens after text has started", async () => {
    const stream = await whenTextStarts(streamOf(["first ", "second"], 1));
    await expect(readAll(stream!)).rejects.toThrow("provider failed");
  });
});
