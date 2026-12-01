import Link from "next/link";
import { AudioLines, Languages, Mic, PenLine } from "lucide-react";

import { CategoryIcon } from "@/components/story/category-icon";
import { Motif } from "@/components/story/motif";
import { ScriptCycle } from "@/components/story/script-cycle";
import { StoryCard, StoryRow } from "@/components/story/story-card";
import { StoryCover } from "@/components/story/story-cover";
import { StoryMeta } from "@/components/story/story-meta";
import { Button } from "@/components/ui/button";
import {
  getArchiveStats,
  getCategoryCounts,
  getFeaturedStories,
  getRecentStories,
  getRegionCounts,
  getStoriesWithAudio,
} from "@/db/queries";
import { CATEGORIES, getLanguage, regionLabel } from "@/lib/constants";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Traditions />
      <Featured />
      <Listen />
      <Regions />
      <HowItWorks />
    </>
  );
}

async function Hero() {
  const [lead] = await getFeaturedStories(1);
  const stats = await getArchiveStats();

  return (
    <section className="bg-indigo-deep text-indigo-deep-foreground relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-10 opacity-[0.07]">
        <Motif category="folklore" seed="hero" scale={1.6} />
      </div>
      <div className="mx-auto grid max-w-7xl gap-12 px-4 pt-14 pb-16 sm:px-6 md:pt-20 lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:pb-24">
        <div className="flex flex-col justify-center">
          <ScriptCycle />
          <h1 className="font-display mt-6 max-w-2xl text-4xl leading-[1.1] font-semibold text-balance sm:text-5xl">
            The stories India keeps, told by the people who carry them.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/75">
            Folk tales, songs, rituals, crafts and recipes from every region. Read them in the
            teller&apos;s words, listen to their recordings, and translate any story into your own
            language.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="haldi" size="lg">
              <Link href="/explore">Explore the archive</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white dark:bg-transparent"
            >
              <Link href="/contribute">Share a story</Link>
            </Button>
          </div>
          {stats && stats.stories > 0 ? (
            <p className="mt-8 text-sm text-white/60">
              {stats.stories} {stats.stories === 1 ? "story" : "stories"} from {stats.regions}{" "}
              {stats.regions === 1 ? "region" : "regions"} in {stats.languages}{" "}
              {stats.languages === 1 ? "language" : "languages"}
              {stats.recordings > 0
                ? `, with ${stats.recordings} recorded ${stats.recordings === 1 ? "telling" : "tellings"}.`
                : "."}
            </p>
          ) : null}
        </div>

        {lead ? (
          <article className="group relative self-center rounded-xl bg-white/[0.06] p-3 ring-1 ring-white/10 backdrop-blur-sm">
            <StoryCover
              story={lead}
              priority
              motifScale={1.5}
              className="aspect-[16/10] rounded-lg"
              sizes="(min-width: 1024px) 40vw, 100vw"
            />
            <div className="px-2 pt-4 pb-2">
              <p className="text-haldi text-sm font-medium">Featured story</p>
              <h2
                className="font-display mt-1 text-2xl leading-snug font-semibold text-balance"
                lang={getLanguage(lead.language)?.code}
              >
                <Link
                  href={`/stories/${lead.slug}`}
                  className="decoration-haldi underline-offset-4 after:absolute after:inset-0 group-hover:underline"
                >
                  {lead.title}
                </Link>
              </h2>
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-white/70">{lead.blurb}</p>
              <StoryMeta story={lead} className="mt-3 text-white/60" />
            </div>
          </article>
        ) : null}
      </div>
    </section>
  );
}

async function Traditions() {
  const counts = await getCategoryCounts();
  return (
    <section aria-labelledby="traditions-heading" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
      <div className="flex items-end justify-between gap-4">
        <h2 id="traditions-heading" className="font-display text-3xl font-semibold">
          Browse by tradition
        </h2>
        <Link href="/explore" className="text-primary hidden text-sm font-medium hover:underline sm:block">
          All stories
        </Link>
      </div>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORIES.filter((c) => c.value !== "other").map((c) => (
          <li key={c.value}>
            <Link
              href={`/explore?category=${c.value}`}
              className="group relative flex h-full overflow-hidden rounded-lg border bg-card"
            >
              <span className="w-14 shrink-0 sm:w-16">
                <Motif category={c.value} seed={`swatch-${c.value}`} />
              </span>
              <span className="flex min-w-0 flex-col justify-center gap-0.5 px-4 py-4">
                <span className="flex items-center gap-2 font-medium">
                  <CategoryIcon category={c.value} className="text-muted-foreground size-4" />
                  {c.label}
                </span>
                <span className="text-muted-foreground line-clamp-2 text-xs leading-snug">{c.blurb}</span>
                <span className="text-muted-foreground mt-1 text-xs">
                  {counts[c.value] ?? 0} {(counts[c.value] ?? 0) === 1 ? "story" : "stories"}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Featured() {
  // The hero already shows the top featured story; don't repeat it here.
  const [[lead], latest] = await Promise.all([getFeaturedStories(1), getRecentStories(9)]);
  const recent = latest.filter((s) => s.id !== lead?.id).slice(0, 8);
  if (recent.length === 0) {
    return (
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="rounded-xl border border-dashed p-10 text-center">
          <h2 className="font-display text-2xl font-semibold">The archive is waiting for its first story</h2>
          <p className="text-muted-foreground mx-auto mt-2 max-w-md">
            A song your grandmother sang, a festival in your village, a recipe that only your family
            makes. Start the archive with it.
          </p>
          <Button asChild variant="haldi" className="mt-6">
            <Link href="/contribute">Share the first story</Link>
          </Button>
        </div>
      </section>
    );
  }
  const [first, ...rest] = recent;
  return (
    <section aria-labelledby="recent-heading" className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
      <h2 id="recent-heading" className="font-display text-3xl font-semibold">
        Recently added
      </h2>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1.3fr_1fr]">
        <StoryCard story={first} />
        <div className="flex flex-col gap-6">
          {rest.slice(0, 4).map((s) => (
            <StoryRow key={s.id} story={s} />
          ))}
        </div>
      </div>
      {rest.length > 4 ? (
        <div className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {rest.slice(4, 7).map((s) => (
            <StoryCard key={s.id} story={s} />
          ))}
        </div>
      ) : null}
    </section>
  );
}

async function Listen() {
  const stories = await getStoriesWithAudio(3);
  if (stories.length === 0) return null;
  return (
    <section aria-labelledby="listen-heading" className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
      <div className="bg-secondary rounded-2xl px-6 py-10 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="listen-heading" className="font-display flex items-center gap-3 text-3xl font-semibold">
              <AudioLines className="text-primary size-7" aria-hidden="true" />
              Hear it told
            </h2>
            <p className="text-muted-foreground mt-2 max-w-xl">
              Some stories are meant to be heard. These come with recordings of the teller.
            </p>
          </div>
          <Link href="/explore?audio=1" className="text-primary text-sm font-medium hover:underline">
            All recordings
          </Link>
        </div>
        <div className="mt-8 grid gap-10 md:grid-cols-3">
          {stories.map((s) => (
            <StoryCard key={s.id} story={s} />
          ))}
        </div>
      </div>
    </section>
  );
}

async function Regions() {
  const regions = await getRegionCounts();
  if (regions.length === 0) return null;
  return (
    <section aria-labelledby="regions-heading" className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
      <div className="flex items-end justify-between gap-4">
        <h2 id="regions-heading" className="font-display text-3xl font-semibold">
          Where the stories come from
        </h2>
        <Link href="/regions" className="text-primary text-sm font-medium hover:underline">
          All regions
        </Link>
      </div>
      <ul className="mt-6 flex flex-wrap gap-2">
        {regions.slice(0, 18).map((r) => (
          <li key={r.region}>
            <Link
              href={`/explore?region=${r.region}`}
              className="hover:border-primary hover:text-primary inline-flex items-baseline gap-2 rounded-full border bg-card px-4 py-2 text-sm transition-colors"
            >
              {regionLabel(r.region)}
              <span className="text-muted-foreground text-xs">{r.n}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      icon: Mic,
      title: "Record or write it down",
      body: "Type the story in any Indian language, or upload a recording of someone telling it. The archive can transcribe recordings for you.",
    },
    {
      icon: PenLine,
      title: "Add where it comes from",
      body: "Name the place, the tradition and the people it belongs to. Photos help. An AI helper can suggest a summary and tags.",
    },
    {
      icon: Languages,
      title: "Share it in every language",
      body: "Once published, anyone can read it in Hindi, Tamil, Bengali or a dozen other languages, while your original stays as you wrote it.",
    },
  ];
  return (
    <section aria-labelledby="how-heading" className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
      <h2 id="how-heading" className="font-display text-3xl font-semibold">
        How sharing a story works
      </h2>
      <ol className="mt-8 grid gap-8 md:grid-cols-3">
        {steps.map((step, i) => (
          <li key={step.title} className="flex gap-4">
            <span className="font-display text-haldi text-4xl leading-none font-bold" aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <h3 className="flex items-center gap-2 text-lg font-semibold">
                <step.icon className="text-muted-foreground size-4" aria-hidden="true" />
                {step.title}
              </h3>
              <p className="text-muted-foreground mt-1.5 leading-relaxed">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <Button asChild variant="haldi" size="lg" className="mt-10">
        <Link href="/contribute">Share a story</Link>
      </Button>
    </section>
  );
}
