import { describe, expect, it } from "vitest";

import { parseTranslation } from "@/lib/ai/parse";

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
