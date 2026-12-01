import { parseLite } from "@/lib/text";

/** Renders markdown-lite (see lib/text.ts) as React elements: no innerHTML. */
export function LiteContent({ text, streaming = false }: { text: string; streaming?: boolean }) {
  const blocks = parseLite(text);
  return (
    <div className="prose-story">
      {blocks.map((b, i) => {
        const key = `${b.type}-${i}`;
        switch (b.type) {
          case "h":
            return <h2 key={key}>{b.text}</h2>;
          case "quote":
            return (
              <blockquote key={key}>
                <p>{b.text}</p>
              </blockquote>
            );
          case "list":
            return (
              <ul key={key}>
                {b.items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </ul>
            );
          default:
            return <p key={key}>{b.text}</p>;
        }
      })}
      {streaming ? (
        <span className="bg-haldi inline-block h-5 w-1.5 animate-pulse rounded-sm align-middle" aria-hidden="true" />
      ) : null}
    </div>
  );
}
