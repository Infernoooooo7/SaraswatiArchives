"use client";

import { useEffect, useState } from "react";
import { Check, ChevronDown, Languages, LoaderCircle, Undo2 } from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import { toast } from "sonner";

import { LiteContent } from "@/components/story/lite-content";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getLanguage, LANGUAGES } from "@/lib/constants";

type Translation =
  | { lang: string; kind: "html"; title: string; html: string }
  | { lang: string; kind: "stream"; title: string | null; body: string; done: boolean };

function splitStream(text: string) {
  const match = text.match(/^\s*TITLE:\s*(.+?)\s*\n/);
  if (match) return { title: match[1].trim(), body: text.slice(match[0].length) };
  if (/^\s*TITLE:/.test(text)) return { title: null, body: "" };
  return { title: null, body: text };
}

export function StoryReader({
  storyId,
  title,
  html,
  language,
  translated,
}: {
  storyId: string;
  title: string;
  html: string;
  language: string;
  translated: string[];
}) {
  const [lang, setLang] = useQueryState("lang", parseAsString.withOptions({ history: "replace", scroll: false }));
  const [translation, setTranslation] = useState<Translation | null>(null);
  const [ready, setReady] = useState<string[]>(translated);

  const original = getLanguage(language);
  const target = lang && lang !== language ? getLanguage(lang) : undefined;
  const targetCode = target?.code ?? null;

  // Only a translation for the language currently chosen is shown; anything
  // else (an older choice, or none) falls back to the original text.
  const current = translation && translation.lang === targetCode ? translation : null;
  const loading = Boolean(targetCode) && (!current || (current.kind === "stream" && !current.done));

  useEffect(() => {
    if (!targetCode) return;
    const controller = new AbortController();

    (async () => {
      try {
        const res = await fetch("/api/ai/translate", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ storyId, language: targetCode }),
          signal: controller.signal,
        });
        const type = res.headers.get("content-type") ?? "";
        if (type.includes("application/json")) {
          const json = (await res.json()) as { title?: string; html?: string; error?: string };
          if (!res.ok || !json.html) throw new Error(json.error ?? "Translation failed.");
          setTranslation({ lang: targetCode, kind: "html", title: json.title ?? title, html: json.html });
          setReady((r) => (r.includes(targetCode) ? r : [...r, targetCode]));
          return;
        }
        if (!res.ok || !res.body) throw new Error("Translation failed.");

        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let text = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          text += value;
          const { title: t, body } = splitStream(text);
          setTranslation({ lang: targetCode, kind: "stream", title: t, body, done: false });
        }
        const { title: t, body } = splitStream(text);
        if (!body.trim()) throw new Error("Translation failed. Please try again.");
        setTranslation({ lang: targetCode, kind: "stream", title: t, body, done: true });
        setReady((r) => (r.includes(targetCode) ? r : [...r, targetCode]));
      } catch (error) {
        if (controller.signal.aborted) return;
        toast.error(error instanceof Error ? error.message : "Translation failed.");
        void setLang(null);
      }
    })();

    return () => controller.abort();
  }, [targetCode, storyId, title, setLang]);

  const showingTitle = current ? (current.title ?? title) : title;
  const textLang = target && current ? target : original;

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center gap-3 border-y py-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" aria-label="Read this story in another language">
              {loading ? <LoaderCircle className="size-4 animate-spin" /> : <Languages className="size-4" />}
              {target ? `Reading in ${target.name}` : "Read in your language"}
              <ChevronDown className="size-4 opacity-60" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-80 w-64">
            <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">
              Translations are made by AI and kept for everyone.
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {LANGUAGES.filter((l) => l.code !== language).map((l) => (
              <DropdownMenuItem key={l.code} onSelect={() => void setLang(l.code)}>
                <span lang={l.code} dir={l.dir} className="flex-1">
                  {l.native}
                  {l.code !== "en" ? <span className="text-muted-foreground ml-2 text-xs">{l.name}</span> : null}
                </span>
                {ready.includes(l.code) ? <Check className="text-primary size-4" aria-label="Ready" /> : null}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {target ? (
          <>
            <p className="text-muted-foreground text-sm">
              Machine translation from {original?.name ?? "the original"}.
            </p>
            <Button variant="ghost" size="sm" onClick={() => void setLang(null)}>
              <Undo2 className="size-4" /> Show original
            </Button>
          </>
        ) : (
          <p className="text-muted-foreground text-sm">
            Told in <span lang={original?.code}>{original?.native ?? language}</span>
            {original && original.code !== "en" ? ` (${original.name})` : ""}
          </p>
        )}
      </div>

      <div lang={textLang?.code} dir={textLang?.dir} aria-busy={loading}>
        <h2 className="sr-only">{showingTitle}</h2>
        {target && current?.title ? (
          <p className="font-display mb-6 text-2xl leading-snug font-semibold">{current.title}</p>
        ) : null}

        {!target ? (
          <div className="prose-story" dangerouslySetInnerHTML={{ __html: html }} />
        ) : current?.kind === "html" ? (
          <div className="prose-story" dangerouslySetInnerHTML={{ __html: current.html }} />
        ) : current?.kind === "stream" ? (
          <LiteContent text={current.body} streaming={!current.done} />
        ) : (
          <div className="space-y-4" aria-label="Translating">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="bg-muted h-4 animate-pulse rounded" style={{ width: `${92 - i * 9}%` }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
