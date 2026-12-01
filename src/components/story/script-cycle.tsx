"use client";

import { useEffect, useState } from "react";

/**
 * "Katha" (story) written in nine of India's scripts. The same word, carried
 * across languages, is the archive's whole idea in one line.
 */
const WORDS = [
  { text: "कथा", lang: "hi", script: "Devanagari" },
  { text: "கதை", lang: "ta", script: "Tamil" },
  { text: "ಕಥೆ", lang: "kn", script: "Kannada" },
  { text: "కథ", lang: "te", script: "Telugu" },
  { text: "কথা", lang: "bn", script: "Bengali" },
  { text: "കഥ", lang: "ml", script: "Malayalam" },
  { text: "કથા", lang: "gu", script: "Gujarati" },
  { text: "ਕਥਾ", lang: "pa", script: "Gurmukhi" },
  { text: "କଥା", lang: "or", script: "Odia" },
];

export function ScriptCycle() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % WORDS.length), 2400);
    return () => window.clearInterval(id);
  }, []);

  const word = WORDS[index];

  return (
    <div className="flex flex-col gap-2">
      <span className="sr-only">Katha, the word for story, in nine Indian scripts.</span>
      <span
        key={word.text}
        lang={word.lang}
        aria-hidden="true"
        className="text-haldi animate-script-in block font-sans text-[clamp(4.5rem,13vw,10rem)] leading-[1.05] font-bold"
      >
        {word.text}
      </span>
      <span aria-hidden="true" className="text-sm text-white/60">
        katha, in {word.script} script
      </span>
    </div>
  );
}
