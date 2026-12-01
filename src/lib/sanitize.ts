import sanitizeHtml from "sanitize-html";

/**
 * The only HTML a story may contain. Mirrors what the editor can produce, so
 * anything else (scripts, styles, iframes, event handlers) is dropped.
 */
const STORY_HTML: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "br",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "h2",
    "h3",
    "blockquote",
    "ul",
    "ol",
    "li",
    "a",
    "hr",
  ],
  allowedAttributes: {
    a: ["href", "rel", "target"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowProtocolRelative: false,
  transformTags: {
    b: "strong",
    i: "em",
    h1: "h2",
    h4: "h3",
    h5: "h3",
    h6: "h3",
    a: (tagName, attribs) => ({
      tagName,
      attribs: {
        href: attribs.href ?? "#",
        rel: "noopener noreferrer nofollow ugc",
        target: "_blank",
      },
    }),
  },
  exclusiveFilter: (frame) =>
    frame.tag === "p" && !frame.text.trim() && !frame.mediaChildren?.length,
};

export function sanitizeStoryHtml(html: string) {
  return sanitizeHtml(html, STORY_HTML).trim();
}

function escapeText(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Turns plain text (for example a transcript) into paragraphs. Text that
 * looks like markup is escaped, never interpreted or dropped.
 */
export function textToHtml(text: string) {
  return text
    .split(/\n{2,}/)
    .map((para) => para.trim())
    .filter(Boolean)
    .map((para) => `<p>${escapeText(para).replace(/\n/g, "<br>")}</p>`)
    .join("");
}
