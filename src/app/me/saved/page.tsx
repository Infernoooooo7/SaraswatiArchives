import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { StoryCard } from "@/components/story/story-card";
import { StoryGridSkeleton } from "@/components/story/story-grid-skeleton";
import { Button } from "@/components/ui/button";
import { getBookmarkedStories } from "@/db/queries";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Saved stories", robots: { index: false } };

export default function SavedPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14">
      <h1 className="font-display text-4xl font-semibold">Saved stories</h1>
      <p className="text-muted-foreground mt-2">Stories you&apos;ve kept to read or listen to again.</p>
      <div className="mt-10">
        <Suspense fallback={<StoryGridSkeleton count={3} />}>
          <List />
        </Suspense>
      </div>
    </div>
  );
}

async function List() {
  const user = await requireUser("/me/saved");
  const stories = await getBookmarkedStories(user.id);
  if (stories.length === 0) {
    return (
      <div className="rounded-xl border border-dashed px-6 py-14 text-center">
        <h2 className="font-display text-2xl font-semibold">Nothing saved yet</h2>
        <p className="text-muted-foreground mx-auto mt-2 max-w-md">
          Use Save on any story to keep it here.
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link href="/explore">Explore the archive</Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {stories.map((s) => (
        <StoryCard key={s.id} story={s} />
      ))}
    </div>
  );
}
