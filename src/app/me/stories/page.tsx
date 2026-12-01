import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { StoryCard } from "@/components/story/story-card";
import { StoryGridSkeleton } from "@/components/story/story-grid-skeleton";
import { Button } from "@/components/ui/button";
import { getOwnStories } from "@/db/queries";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Your stories", robots: { index: false } };

export default function MyStoriesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold">Your stories</h1>
          <p className="text-muted-foreground mt-2">Drafts, stories in review and everything you&apos;ve published.</p>
        </div>
        <Button asChild variant="haldi">
          <Link href="/contribute">Share a story</Link>
        </Button>
      </div>
      <div className="mt-10">
        <Suspense fallback={<StoryGridSkeleton count={3} />}>
          <List />
        </Suspense>
      </div>
    </div>
  );
}

async function List() {
  const user = await requireUser("/me/stories");
  const stories = await getOwnStories(user.id);
  if (stories.length === 0) {
    return (
      <div className="rounded-xl border border-dashed px-6 py-14 text-center">
        <h2 className="font-display text-2xl font-semibold">You haven&apos;t shared a story yet</h2>
        <p className="text-muted-foreground mx-auto mt-2 max-w-md">
          Start with something small: a saying from your grandparents, a dish from a festival, a
          song you remember.
        </p>
        <Button asChild variant="haldi" className="mt-6">
          <Link href="/contribute">Write your first story</Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {stories.map((s) => (
        <div key={s.id} className="flex flex-col gap-2">
          <StoryCard story={s} showStatus />
          <Link href={`/stories/${s.slug}/edit`} className="text-primary relative z-10 text-sm font-medium hover:underline">
            Edit
          </Link>
        </div>
      ))}
    </div>
  );
}
