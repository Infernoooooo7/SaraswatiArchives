import { describe, expect, it } from "vitest";

import {
  excerpt,
  htmlToLite,
  htmlToText,
  liteToHtml,
  makeStorySlug,
  normalizeTags,
  parseLite,
  readingMinutes,
  slugify,
  toPrefixTsQuery,
} from "@/lib/text";

describe("htmlToText", () => {
  it("keeps paragraph breaks and decodes entities", () => {
    expect(htmlToText("<p>Rice &amp; jaggery</p><p>Pongalo&nbsp;Pongal!</p>")).toBe(
      "Rice & jaggery\nPongalo Pongal!",
    );
  });

  it("turns list items into bullets", () => {
    expect(htmlToText("<ul><li>dhol</li><li>pepa</li></ul>")).toBe("• dhol\n• pepa");
  });
});

describe("slugs", () => {
  it("keeps letters from Indian scripts", () => {
    expect(slugify("बंदर और मगरमच्छ")).toBe("बंदर-और-मगरमच्छ");
    expect(slugify("ಮೈಸೂರು ದಸರಾ!")).toBe("ಮೈಸೂರು-ದಸರಾ");
  });

  it("adds a short random suffix", () => {
    expect(makeStorySlug("Bihu: the songs of Bohag")).toMatch(/^bihu-the-songs-of-bohag-[a-z2-9]{6}$/);
    expect(makeStorySlug("!!!")).toMatch(/^story-[a-z2-9]{6}$/);
  });
});

describe("normalizeTags", () => {
  it("trims, lowercases, de-duplicates and caps", () => {
    expect(normalizeTags(["  Bihu ", "#bihu", "Harvest   Festival", ""])).toEqual(["bihu", "harvest festival"]);
    expect(normalizeTags(Array.from({ length: 20 }, (_, i) => `t${i}`))).toHaveLength(12);
  });
});

describe("toPrefixTsQuery", () => {
  it("builds a prefix query from words in any script", () => {
    expect(toPrefixTsQuery("Rath yatra")).toBe("rath:* & yatra:*");
    expect(toPrefixTsQuery("कथा")).toBe("कथा:*");
  });

  it("drops tsquery operators so input can't change the query", () => {
    expect(toPrefixTsQuery("a & b | !c ) (d:* <-> e'")).toBe("a:* & b:* & c:* & d:* & e:*");
    expect(toPrefixTsQuery("&|!()")).toBeNull();
  });
});

describe("excerpt and reading time", () => {
  it("cuts on a word boundary", () => {
    const text = "word ".repeat(100);
    const out = excerpt(text, 50);
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(51);
  });

  it("estimates at least one minute", () => {
    expect(readingMinutes("short")).toBe(1);
    expect(readingMinutes("w ".repeat(1000))).toBe(5);
  });
});

describe("markdown-lite", () => {
  it("parses headings, quotes and lists", () => {
    expect(parseLite("## Song\n\n> a verse\n\n- one\n- two\n\nplain")).toEqual([
      { type: "h", text: "Song" },
      { type: "quote", text: "a verse" },
      { type: "list", items: ["one", "two"] },
      { type: "p", text: "plain" },
    ]);
  });

  it("escapes markup when converting to HTML", () => {
    const html = liteToHtml('<img src=x onerror="alert(1)">\n\n## <script>x</script>');
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;img");
  });

  it("round-trips story HTML through lite", () => {
    const lite = htmlToLite("<h2>Origins</h2><p>First &amp; second.</p><blockquote><p>A line</p></blockquote>");
    expect(lite).toBe("## Origins\n\nFirst & second.\n\n> A line");
    expect(liteToHtml(lite)).toBe(
      "<h2>Origins</h2><p>First &amp; second.</p><blockquote><p>A line</p></blockquote>",
    );
  });
});
