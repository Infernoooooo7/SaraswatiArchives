const ENTITY_MAP: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  "#39": "'",
};

function decodeEntities(input: string) {
  return input.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
    const lower = entity.toLowerCase();
    if (lower in ENTITY_MAP) return ENTITY_MAP[lower];
    if (lower.startsWith("#x")) {
      const code = Number.parseInt(lower.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    if (lower.startsWith("#")) {
      const code = Number.parseInt(lower.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return match;
  });
}

/** Plain-text projection of story HTML, keeping paragraph breaks. */
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<\s*br\s*\/?>/gi, "\n")
      .replace(/<\/(p|h[1-6]|li|blockquote|div)>/gi, "\n")
      .replace(/<li[^>]*>/gi, "• ")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function countWords(text: string) {
  const words = text.trim().split(/\s+/u).filter(Boolean);
  return words.length;
}

export function readingMinutes(text: string) {
  return Math.max(1, Math.round(countWords(text) / 200));
}

/** A short excerpt that ends on a word boundary. */
export function excerpt(text: string, max = 220) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

/**
 * URL slug that keeps letters from every script (so Hindi or Tamil titles
 * still produce readable slugs) and appends a short random suffix.
 */
export function slugify(title: string) {
  return title
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72)
    .replace(/-+$/g, "");
}

const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

export function shortId(length = 6) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

export function makeStorySlug(title: string) {
  const base = slugify(title) || "story";
  return `${base}-${shortId()}`;
}

/** Normalizes free-form tags: trimmed, lowercased, de-duplicated. */
export function normalizeTags(tags: string[], max = 12) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    const tag = raw
      .normalize("NFKC")
      .replace(/^#/, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase()
      .slice(0, 40);
    if (tag && !seen.has(tag)) {
      seen.add(tag);
      out.push(tag);
    }
    if (out.length >= max) break;
  }
  return out;
}

export function initials(name: string | null | undefined) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => Array.from(p)[0]?.toUpperCase() ?? "").join("") || "?";
}

/** Builds a prefix tsquery from user input, safe to pass as a parameter. */
export function toPrefixTsQuery(input: string) {
  const tokens = input
    .normalize("NFKC")
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter((t) => t.length > 0)
    .slice(0, 8);
  if (tokens.length === 0) return null;
  return tokens.map((t) => `${t}:*`).join(" & ");
}

/* -------------------------------------------------------------------------- */
/* "Markdown-lite": the plain-text exchange format between stories and AI.     */
/* Paragraphs are separated by blank lines; "## " starts a heading, "> " a     */
/* quote and "- " a list item. It is rendered without innerHTML on the client  */
/* and converted to escaped HTML on the server, so AI output can't inject      */
/* markup.                                                                     */
/* -------------------------------------------------------------------------- */

export type LiteBlock =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "quote"; text: string }
  | { type: "list"; items: string[] };

export function htmlToLite(html: string): string {
  const withMarkers = html
    .replace(/<h[1-6][^>]*>/gi, "\n\n## ")
    .replace(/<\/h[1-6]>/gi, "\n\n")
    .replace(/<blockquote[^>]*>\s*(<p[^>]*>)?/gi, "\n\n> ")
    .replace(/(<\/p>)?\s*<\/blockquote>/gi, "\n\n")
    .replace(/<li[^>]*>\s*(<p[^>]*>)?/gi, "\n- ")
    .replace(/(<\/p>)?\s*<\/li>/gi, "")
    .replace(/<\/?(ul|ol)[^>]*>/gi, "\n\n")
    .replace(/<p[^>]*>/gi, "\n\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\s*br\s*\/?>/gi, "\n");
  return decodeEntities(withMarkers.replace(/<[^>]+>/g, ""))
    .split("\n")
    .map((l) => l.replace(/[ \t\u00a0]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function parseLite(input: string): LiteBlock[] {
  const blocks: LiteBlock[] = [];
  for (const chunk of input.replace(/\r\n/g, "\n").split(/\n{2,}/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    if (lines.every((l) => /^[-*•]\s+/.test(l))) {
      blocks.push({ type: "list", items: lines.map((l) => l.replace(/^[-*•]\s+/, "")) });
      continue;
    }
    const first = lines[0];
    if (/^#{1,6}\s+/.test(first)) {
      blocks.push({ type: "h", text: first.replace(/^#{1,6}\s+/, "") });
      const rest = lines.slice(1).join(" ");
      if (rest) blocks.push({ type: "p", text: rest });
      continue;
    }
    if (/^>\s?/.test(first)) {
      blocks.push({ type: "quote", text: lines.map((l) => l.replace(/^>\s?/, "")).join(" ") });
      continue;
    }
    blocks.push({ type: "p", text: lines.join(" ") });
  }
  return blocks;
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Escaped HTML from markdown-lite. Safe to store and render. */
export function liteToHtml(input: string): string {
  return parseLite(input)
    .map((b) => {
      switch (b.type) {
        case "h":
          return `<h2>${escapeHtml(b.text)}</h2>`;
        case "quote":
          return `<blockquote><p>${escapeHtml(b.text)}</p></blockquote>`;
        case "list":
          return `<ul>${b.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`;
        default:
          return `<p>${escapeHtml(b.text)}</p>`;
      }
    })
    .join("");
}
