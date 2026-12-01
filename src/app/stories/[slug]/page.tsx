import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { format } from "date-fns";
import { Sparkles } from "lucide-react";

import { AudioPlayer } from "@/components/story/audio-player";
import { Comments } from "@/components/story/comments";
import { Gallery } from "@/components/story/gallery";
import { StoryActions } from "@/components/story/story-actions";
import { StoryCard } from "@/components/story/story-card";
import { StoryCover } from "@/components/story/story-cover";
import { StoryMeta } from "@/components/story/story-meta";
import { StoryReader } from "@/components/story/story-reader";
import { ViewBeacon } from "@/components/story/view-beacon";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getComments,
  getRelatedStories,
  getStoryBySlug,
  getViewerState,
  type StoryDetail,
} from "@/db/queries";
import { categoryLabel, getLanguage, regionLabel, SITE } from "@/lib/constants";
import { sanitizeStoryHtml } from "@/lib/sanitize";
import { getCurrentUser, isModerator } from "@/lib/session";
import { excerpt, initials } from "@/lib/text";

export async function generateMetadata({ params }: PageProps<"/stories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const story = await getStoryBySlug(decodeURIComponent(slug));
  if (!story || story.status !== "published") return { title: "Story", robots: { index: false } };
  const description = story.summary ?? excerpt(story.contentText, 180);
  return {
    title: story.title,
    description,
    alternates: { canonical: `/stories/${story.slug}` },
    openGraph: {
      type: "article",
      title: story.title,
      description,
      publishedTime: story.publishedAt?.toISOString(),
      authors: [story.author.name],
      tags: story.tags,
      images: story.coverImageUrl ? [{ url: story.coverImageUrl }] : undefined,
    },
  };
}

export default function StoryPage({ params }: PageProps<"/stories/[slug]">) {
  return (
    <Suspense fallback={<StorySkeleton />}>
      <StoryLoader params={params} />
    </Suspense>
  );
}

async function StoryLoader({ params }: { params: PageProps<"/stories/[slug]">["params"] }) {
  const { slug } = await params;
  const story = await getStoryBySlug(decodeURIComponent(slug));
  if (!story) notFound();

  if (story.status !== "published") {
    return <PrivateStory story={story} />;
  }
  return <StoryView story={story} />;
}

/** Drafts and stories in review are visible only to their author and moderators. */
async function PrivateStory({ story }: { story: StoryDetail }) {
  const viewer = await getCurrentUser();
  if (!viewer || (viewer.id !== story.authorId && !isModerator(viewer))) notFound();

  const message =
    story.status === "draft"
      ? "This is a draft. Only you can see it."
      : story.status === "pending"
        ? "This story is waiting for a moderator. Only you and moderators can see it."
        : `This story wasn't published.${story.moderationNote ? ` Moderator's note: ${story.moderationNote}` : ""}`;

  return (
    <>
      <div className="bg-haldi/20 border-haldi/40 border-b">
        <p className="mx-auto max-w-3xl px-4 py-3 text-sm sm:px-6">
          {message}{" "}
          <Link href={`/stories/${story.slug}/edit`} className="font-medium underline underline-offset-4">
            Edit story
          </Link>
        </p>
      </div>
      <StoryView story={story} preview />
    </>
  );
}

function StoryView({ story, preview = false }: { story: StoryDetail; preview?: boolean }) {
  const lang = getLanguage(story.language);
  const audio = story.media.filter((m) => m.kind === "audio");
  const video = story.media.filter((m) => m.kind === "video");
  const images = story.media.filter((m) => m.kind === "image" && m.url !== story.coverImageUrl);
  const place = [story.place, regionLabel(story.region)].filter(Boolean).join(", ");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: story.title,
    description: story.summary ?? undefined,
    inLanguage: story.language,
    datePublished: story.publishedAt?.toISOString(),
    dateModified: story.updatedAt.toISOString(),
    author: { "@type": "Person", name: story.author.name },
    publisher: { "@type": "Organization", name: SITE.name },
    keywords: story.tags.join(", "),
    contentLocation: place ? { "@type": "Place", name: place } : undefined,
    image: story.coverImageUrl ?? undefined,
  };

  return (
    <article className="pb-10">
      {!preview ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      ) : null}
      {!preview ? <ViewBeacon storyId={story.id} /> : null}

      <header className="mx-auto max-w-3xl px-4 pt-10 sm:px-6 md:pt-14">
        <Link
          href={`/explore?category=${story.category}`}
          className="text-primary text-sm font-medium hover:underline"
        >
          {categoryLabel(story.category)}
        </Link>
        <h1
          className="font-display mt-3 text-4xl leading-[1.12] font-semibold text-balance sm:text-5xl"
          lang={lang?.code}
          dir={lang?.dir}
        >
          {story.title}
        </h1>
        {story.summary ? (
          <p className="text-muted-foreground mt-5 text-lg leading-relaxed" lang={lang?.code} dir={lang?.dir}>
            {story.summary}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href={`/u/${story.author.id}`} className="flex items-center gap-3">
            <Avatar className="size-10">
              {story.author.image ? <AvatarImage src={story.author.image} alt="" /> : null}
              <AvatarFallback>{initials(story.author.name)}</AvatarFallback>
            </Avatar>
            <span className="flex flex-col">
              <span className="text-sm font-semibold">{story.author.name}</span>
              <span className="text-muted-foreground text-xs">
                {story.publishedAt ? `Shared ${format(story.publishedAt, "d MMMM yyyy")}` : "Not yet published"}
              </span>
            </span>
          </Link>
          <StoryMeta story={story} />
        </div>

        <div className="mt-6">
          {preview ? null : (
            <Suspense
              fallback={
                <div className="flex gap-2" aria-hidden="true">
                  <Skeleton className="h-8 w-16" />
                  <Skeleton className="h-8 w-20" />
                  <Skeleton className="h-8 w-20" />
                </div>
              }
            >
              <ViewerActions story={story} />
            </Suspense>
          )}
        </div>
      </header>

      <div className="mx-auto mt-8 max-w-5xl px-4 sm:px-6">
        <StoryCover
          story={story}
          priority
          sizes="(min-width: 1024px) 1024px, 100vw"
          motifScale={story.coverImageUrl ? 1 : 1.6}
          className={story.coverImageUrl ? "aspect-[16/9] rounded-xl" : "aspect-[21/5] rounded-xl"}
        />
      </div>

      <div className="mx-auto mt-10 max-w-3xl px-4 sm:px-6">
        {audio.length > 0 ? (
          <section aria-label="Recordings" className="mb-10 flex flex-col gap-3">
            <h2 className="font-display text-xl font-semibold">Listen to the telling</h2>
            {audio.map((m) => (
              <div key={m.id} className="flex flex-col gap-2">
                <AudioPlayer url={m.url} caption={m.caption} size={m.size} />
                {m.transcript ? (
                  <details className="text-sm">
                    <summary className="text-primary cursor-pointer font-medium">Read the transcript</summary>
                    <p className="text-muted-foreground mt-2 leading-relaxed whitespace-pre-line">{m.transcript}</p>
                  </details>
                ) : null}
              </div>
            ))}
          </section>
        ) : null}

        <StoryReader
          storyId={story.id}
          title={story.title}
          html={sanitizeStoryHtml(story.content)}
          language={story.language}
          translated={story.translations.map((t) => t.language)}
        />

        {video.length > 0 ? (
          <section aria-label="Videos" className="mt-10 flex flex-col gap-4">
            {video.map((m) => (
              <figure key={m.id}>
                <video controls preload="metadata" src={m.url} className="w-full rounded-lg bg-black" />
                {m.caption ? <figcaption className="text-muted-foreground mt-2 text-sm">{m.caption}</figcaption> : null}
              </figure>
            ))}
          </section>
        ) : null}

        {images.length > 0 ? (
          <section aria-labelledby="photos-heading" className="mt-12">
            <h2 id="photos-heading" className="font-display mb-4 text-xl font-semibold">
              Photographs
            </h2>
            <Gallery images={images.map((m) => ({ url: m.url, caption: m.caption }))} />
          </section>
        ) : null}

        {story.tags.length > 0 ? (
          <section aria-label="Tags" className="mt-10 flex flex-wrap items-center gap-2">
            {story.tags.map((tag) => (
              <Badge key={tag} variant="outline" asChild className="text-sm">
                <Link href={`/explore?tag=${encodeURIComponent(tag)}`}>{tag}</Link>
              </Badge>
            ))}
          </section>
        ) : null}

        {story.summary && story.aiReview ? (
          <p className="text-muted-foreground mt-6 flex items-center gap-1.5 text-xs">
            <Sparkles className="size-3.5" aria-hidden="true" />
            Summary and tags may be AI-assisted.
          </p>
        ) : null}

        {story.author.bio ? (
          <aside className="bg-secondary mt-12 flex gap-4 rounded-xl p-5">
            <Avatar className="size-12">
              {story.author.image ? <AvatarImage src={story.author.image} alt="" /> : null}
              <AvatarFallback>{initials(story.author.name)}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-semibold">About {story.author.name}</p>
              <p className="text-muted-foreground mt-1 text-sm leading-relaxed">{story.author.bio}</p>
            </div>
          </aside>
        ) : null}

        {!preview ? (
          <div className="mt-14">
            <Suspense fallback={<Skeleton className="h-40 w-full rounded-lg" />}>
              <CommentsLoader storyId={story.id} slug={story.slug} />
            </Suspense>
          </div>
        ) : null}
      </div>

      {!preview ? (
        <Suspense fallback={null}>
          <Related story={story} />
        </Suspense>
      ) : null}
    </article>
  );
}

async function ViewerActions({ story }: { story: StoryDetail }) {
  const viewer = await getCurrentUser();
  const state = await getViewerState(story.id, viewer?.id ?? null);
  return (
    <StoryActions
      storyId={story.id}
      slug={story.slug}
      title={story.title}
      initial={{ liked: state.liked, likesCount: state.likesCount, bookmarked: state.bookmarked }}
      views={state.views}
      commentsCount={state.commentsCount}
      signedIn={Boolean(viewer)}
      canEdit={Boolean(viewer && (viewer.id === story.authorId || isModerator(viewer)))}
      canModerate={isModerator(viewer)}
      featured={story.featured}
    />
  );
}

async function CommentsLoader({ storyId, slug }: { storyId: string; slug: string }) {
  const comments = await getComments(storyId);
  return <Comments storyId={storyId} slug={slug} initial={comments} />;
}

async function Related({ story }: { story: StoryDetail }) {
  const related = await getRelatedStories(story.id, story.category, story.region);
  if (related.length === 0) return null;
  return (
    <section aria-labelledby="related-heading" className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
      <h2 id="related-heading" className="font-display text-2xl font-semibold">
        More from {regionLabel(story.region) ?? categoryLabel(story.category).toLowerCase()}
      </h2>
      <div className="mt-6 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
        {related.map((s) => (
          <StoryCard key={s.id} story={s} />
        ))}
      </div>
    </section>
  );
}

function StorySkeleton() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-14 sm:px-6" aria-hidden="true">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-4 h-12 w-full" />
      <Skeleton className="mt-3 h-12 w-2/3" />
      <Skeleton className="mt-6 h-5 w-full" />
      <Skeleton className="mt-2 h-5 w-5/6" />
      <Skeleton className="mt-10 aspect-[21/9] w-full rounded-xl" />
    </div>
  );
}
