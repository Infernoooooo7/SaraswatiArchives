import { describe, expect, it } from "vitest";

import { isAllowedMediaUrl, ownedUploadUrls } from "@/lib/media-url";
import { sanitizeStoryHtml, textToHtml } from "@/lib/sanitize";
import { storyInputSchema } from "@/lib/validation";

describe("sanitizeStoryHtml", () => {
  it("removes scripts, event handlers and styles", () => {
    const out = sanitizeStoryHtml(
      '<p onclick="x()">Hi<script>alert(1)</script><img src=x onerror=alert(1)></p><style>p{}</style><iframe src="//evil"></iframe>',
    );
    expect(out).toBe("<p>Hi</p>");
  });

  it("drops javascript: links and hardens real ones", () => {
    expect(sanitizeStoryHtml('<a href="javascript:alert(1)">x</a>')).not.toContain("javascript:");
    expect(sanitizeStoryHtml('<a href="https://example.org">site</a>')).toBe(
      '<a href="https://example.org" rel="noopener noreferrer nofollow ugc" target="_blank">site</a>',
    );
  });

  it("maps editor-only tags to the allowed set", () => {
    expect(sanitizeStoryHtml("<h1>T</h1><b>b</b><i>i</i>")).toBe("<h2>T</h2><strong>b</strong><em>i</em>");
  });

  it("removes empty paragraphs", () => {
    expect(sanitizeStoryHtml("<p></p><p> </p><p>x</p>")).toBe("<p>x</p>");
  });

  it("escapes plain text when building paragraphs", () => {
    expect(textToHtml("a <b>\n\nsecond")).toBe("<p>a &lt;b&gt;</p><p>second</p>");
  });
});

describe("isAllowedMediaUrl", () => {
  it("accepts Vercel Blob and local uploads only", () => {
    expect(isAllowedMediaUrl("https://abc123.public.blob.vercel-storage.com/stories/u/a.jpg")).toBe(true);
    expect(isAllowedMediaUrl("/uploads/user1/170000-abc.png")).toBe(true);
  });

  it("rejects everything else", () => {
    expect(isAllowedMediaUrl("http://abc.public.blob.vercel-storage.com/a.jpg")).toBe(false);
    expect(isAllowedMediaUrl("https://evil.example.com/a.jpg")).toBe(false);
    expect(isAllowedMediaUrl("https://blob.vercel-storage.com.evil.com/a.jpg")).toBe(false);
    expect(isAllowedMediaUrl("javascript:alert(1)")).toBe(false);
    expect(isAllowedMediaUrl("/uploads/../../etc/passwd")).toBe(false);
    expect(isAllowedMediaUrl("/api/auth/sign-out")).toBe(false);
  });
});

describe("ownedUploadUrls", () => {
  const blob = "https://abc123.public.blob.vercel-storage.com";

  it("keeps only files in the owner's own folders, once each", () => {
    expect(
      ownedUploadUrls(
        [
          `${blob}/stories/alice/song-x1y2.mp3`,
          `${blob}/stories/alice/song-x1y2.mp3`,
          `${blob}/avatars/alice/me-k3.png`,
          "/uploads/alice/170000-abc.png",
          null,
          undefined,
        ],
        "alice",
      ),
    ).toEqual([
      `${blob}/stories/alice/song-x1y2.mp3`,
      `${blob}/avatars/alice/me-k3.png`,
      "/uploads/alice/170000-abc.png",
    ]);
  });

  it("never returns someone else's file or anything outside the upload folders", () => {
    expect(
      ownedUploadUrls(
        [
          `${blob}/stories/bob/cover.png`,
          `${blob}/stories/alice-evil/cover.png`,
          `${blob}/other/alice/cover.png`,
          `${blob}/stories/alice/nested/cover.png`,
          `${blob}/stories/alice/`,
          `${blob}/stories/alice/cover.png?download=1`,
          `${blob}/stories/alice%2Fcover.png`,
          `${blob}/stories/bob%2F..%2Falice/cover.png`,
          `${blob}/stories/bob/../alice/cover.png`,
          "https://evil.example.com/stories/alice/cover.png",
          "/uploads/bob/170000-abc.png",
          "/uploads/alice/../bob/x.png",
          "/uploads/alice/sub/x.png",
        ],
        "alice",
      ),
    ).toEqual([]);
    expect(ownedUploadUrls([`${blob}/stories/alice/a.png`], "")).toEqual([]);
  });
});

describe("storyInputSchema", () => {
  const base = {
    title: "Pongal",
    content: "<p>Text</p>",
    category: "festival",
    language: "ta",
    intent: "submit",
  } as const;

  it("accepts a minimal story", () => {
    expect(storyInputSchema.safeParse(base).success).toBe(true);
  });

  it("rejects unknown categories, languages and regions", () => {
    expect(storyInputSchema.safeParse({ ...base, category: "politics" }).success).toBe(false);
    expect(storyInputSchema.safeParse({ ...base, language: "xx" }).success).toBe(false);
    expect(storyInputSchema.safeParse({ ...base, region: "atlantis" }).success).toBe(false);
  });

  it("rejects media from outside our storage", () => {
    const result = storyInputSchema.safeParse({
      ...base,
      media: [{ kind: "image", url: "https://evil.example.com/x.png" }],
    });
    expect(result.success).toBe(false);
  });
});
