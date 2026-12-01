import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ExploreFilters } from "@/components/explore/filters";
import { StoryCard } from "@/components/story/story-card";
import { StoryGridSkeleton } from "@/components/story/story-grid-skeleton";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { searchStories } from "@/db/queries";
import { categoryLabel, languageName, regionLabel } from "@/lib/constants";
import { loadExploreParams } from "@/lib/search-params";

export const metadata: Metadata = {
  title: "Explore the archive",
  description: "Search and browse folk tales, songs, festivals, rituals, crafts and food from across India.",
};

export default function ExplorePage({ searchParams }: PageProps<"/explore">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14">
      <h1 className="font-display text-4xl font-semibold">Explore the archive</h1>
      <p className="text-muted-foreground mt-2 max-w-2xl text-lg">
        Search in English or in any Indian script. Filter by tradition, region and language.
      </p>
      <div className="mt-8">
        <Suspense fallback={<Skeleton className="h-[8.5rem] w-full rounded-lg" />}>
          <ExploreFilters />
        </Suspense>
      </div>
      <div className="mt-10">
        <Suspense fallback={<StoryGridSkeleton />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/explore">["searchParams"] }) {
  const params = await loadExploreParams(searchParams);
  const result = await searchStories({
    q: params.q || undefined,
    category: params.category ?? undefined,
    region: params.region ?? undefined,
    language: params.language ?? undefined,
    tag: params.tag ?? undefined,
    audio: params.audio,
    sort: params.sort,
    page: params.page,
  });

  const described = [
    params.category ? categoryLabel(params.category) : null,
    params.region ? `from ${regionLabel(params.region)}` : null,
    params.language ? `in ${languageName(params.language)}` : null,
    params.audio ? "with recordings" : null,
  ]
    .filter(Boolean)
    .join(" ");

  if (result.total === 0) {
    return (
      <div className="rounded-xl border border-dashed px-6 py-14 text-center">
        <h2 className="font-display text-2xl font-semibold">No stories match yet</h2>
        <p className="text-muted-foreground mx-auto mt-2 max-w-md">
          {params.q
            ? `Nothing found for “${params.q}”. Try a shorter word, another spelling, or fewer filters.`
            : "Nothing has been shared here yet. If you know a story from this place or tradition, it could be the first."}
        </p>
        <Button asChild variant="haldi" className="mt-6">
          <Link href="/contribute">Share a story</Link>
        </Button>
      </div>
    );
  }

  const pageHref = (page: number) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set("q", params.q);
    if (params.category) sp.set("category", params.category);
    if (params.region) sp.set("region", params.region);
    if (params.language) sp.set("language", params.language);
    if (params.tag) sp.set("tag", params.tag);
    if (params.audio) sp.set("audio", "true");
    if (params.sort !== "recent") sp.set("sort", params.sort);
    if (page > 1) sp.set("page", String(page));
    const qs = sp.toString();
    return qs ? `/explore?${qs}` : "/explore";
  };

  return (
    <section aria-label="Results">
      <p className="text-muted-foreground mb-6 text-sm" aria-live="polite">
        {result.total} {result.total === 1 ? "story" : "stories"}
        {described ? `: ${described}` : ""}
        {params.q ? ` matching “${params.q}”` : ""}
      </p>
      <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {result.items.map((s, i) => (
          <StoryCard key={s.id} story={s} priority={i < 3} />
        ))}
      </div>
      {result.pageCount > 1 ? (
        <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-2">
          {result.page > 1 ? (
            <Button asChild variant="outline">
              <Link href={pageHref(result.page - 1)} rel="prev">
                Previous
              </Link>
            </Button>
          ) : null}
          <span className="text-muted-foreground px-3 text-sm">
            Page {result.page} of {result.pageCount}
          </span>
          {result.page < result.pageCount ? (
            <Button asChild variant="outline">
              <Link href={pageHref(result.page + 1)} rel="next">
                Next
              </Link>
            </Button>
          ) : null}
        </nav>
      ) : null}
    </section>
  );
}
