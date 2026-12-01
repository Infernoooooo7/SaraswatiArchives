import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About and guidelines",
  description: "Why Saraswati Archives exists, what belongs here, and how AI is used.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-14">
      <h1 className="font-display text-4xl font-semibold">About Saraswati Archives</h1>
      <div className="prose-story mt-8">
        <p>
          Saraswati is the goddess of knowledge, speech and music, and the river that went
          underground but never stopped flowing. Much of India&apos;s heritage lives the same way:
          not in museums but in kitchens, courtyards, fields and festival nights, carried from one
          voice to the next.
        </p>
        <p>
          This archive is a place to write those things down while the people who know them are
          still here to tell them. Anyone can share a story. Anyone can read it, in their own
          language.
        </p>

        <h2>What belongs here</h2>
        <ul>
          <li>Folk tales, legends and sayings, as they are told in your family or village.</li>
          <li>Songs and chants, ideally with a recording.</li>
          <li>Festivals, rituals and everyday customs, described by someone who takes part.</li>
          <li>Crafts and the people who practise them, and recipes with their history.</li>
        </ul>

        <h2>Telling stories with care</h2>
        <ul>
          <li>Name the person who told you the story, and ask before you share their voice or photo.</li>
          <li>Describe other communities&apos; traditions with respect. No slurs, no mockery.</li>
          <li>Keep private details out: phone numbers, addresses, anything a family wouldn&apos;t want public.</li>
          <li>Share only photos and recordings you made or have permission to use.</li>
        </ul>

        <h2>How AI is used</h2>
        <p>
          Translations are made by an AI model the first time someone asks for a language, then
          kept so everyone reads the same version. They are always marked as machine translations
          and the original stays one click away.
        </p>
        <p>
          When a story is shared, an AI check looks for spam and harmful content. Stories that pass
          are published straight away; anything uncertain waits for a human moderator. The AI can
          also suggest a summary and tags, transcribe recordings and tidy spelling, but only when
          the writer asks, and nothing changes without their approval.
        </p>
      </div>
      <Button asChild variant="haldi" size="lg" className="mt-10">
        <Link href="/contribute">Share a story</Link>
      </Button>
    </div>
  );
}
