/** Splits "TITLE: ...\n\nbody" (the translator's output format) into its parts. */
export function parseTranslation(text: string) {
  const match = text.match(/^\s*TITLE:\s*(.+?)\s*(?:\n|$)/);
  if (!match) return { title: null as string | null, body: text.trim() };
  return { title: match[1].trim() as string | null, body: text.slice(match[0].length).trim() };
}
