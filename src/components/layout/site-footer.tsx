import Link from "next/link";

import { LotusMark } from "@/components/layout/logo";
import { CATEGORIES } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="bg-indigo-deep text-indigo-deep-foreground mt-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <div className="flex items-center gap-2">
            <LotusMark className="text-haldi" />
            <span className="font-display text-xl font-semibold">Saraswati Archives</span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            A people&apos;s archive of India&apos;s living heritage. Stories stay with the people who
            tell them; the archive helps them travel across languages.
          </p>
        </div>
        <div>
          <h2 className="font-display text-base font-semibold">Traditions</h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-white/70">
            {CATEGORIES.slice(0, 8).map((c) => (
              <li key={c.value}>
                <Link className="hover:text-haldi" href={`/explore?category=${c.value}`}>
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-display text-base font-semibold">Archive</h2>
          <ul className="mt-3 space-y-2 text-sm text-white/70">
            <li>
              <Link className="hover:text-haldi" href="/contribute">Share a story</Link>
            </li>
            <li>
              <Link className="hover:text-haldi" href="/regions">Browse by region</Link>
            </li>
            <li>
              <Link className="hover:text-haldi" href="/about">About and guidelines</Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-white/50 sm:px-6">
          Stories belong to their tellers. Translations are machine-made and marked as such.
        </p>
      </div>
    </footer>
  );
}
