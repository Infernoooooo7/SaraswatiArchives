import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { EditorSkeleton } from "@/components/editor/editor-skeleton";
import { StoryEditor, type EditorInitial } from "@/components/editor/story-editor";
import { getStoryForEdit } from "@/db/queries";
import { isAiConfigured } from "@/lib/ai";
import type { CategoryValue, LanguageCode, RegionValue } from "@/lib/constants";
import { isModerator, requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Edit story", robots: { index: false } };

export default function EditStoryPage({ params }: PageProps<"/stories/[slug]/edit">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14">
      <Suspense fallback={<EditorSkeleton />}>
        <EditForm params={params} />
      </Suspense>
    </div>
  );
}

async function EditForm({ params }: { params: PageProps<"/stories/[slug]/edit">["params"] }) {
  const { slug: raw } = await params;
  const slug = decodeURIComponent(raw);
  const user = await requireUser(`/stories/${raw}/edit`);
  const story = await getStoryForEdit(slug);
  if (!story) notFound();
  if (story.authorId !== user.id && !isModerator(user)) notFound();

  const initial: EditorInitial = {
    title: story.title,
    content: story.content,
    summary: story.summary ?? "",
    category: story.category as CategoryValue,
    language: story.language as LanguageCode,
    region: (story.region as RegionValue | null) ?? null,
    place: story.place ?? "",
    tags: story.tags,
    coverImageUrl: story.coverImageUrl,
    media: story.media.map((m) => ({
      key: m.id,
      kind: m.kind,
      url: m.url,
      pathname: m.pathname,
      contentType: m.contentType,
      size: m.size,
      caption: m.caption,
      transcript: m.transcript,
    })),
  };

  const statusText: Record<string, string> = {
    draft: "Draft, only you can see it.",
    pending: "Waiting for a moderator.",
    published: "Published. Changes are checked again before they go live.",
    rejected: story.moderationNote ? `Not published. Moderator's note: ${story.moderationNote}` : "Not published.",
  };

  return (
    <>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold">Edit story</h1>
          <p className="text-muted-foreground mt-2">{statusText[story.status]}</p>
        </div>
        <Link href={`/stories/${story.slug}`} className="text-primary text-sm font-medium hover:underline">
          View story
        </Link>
      </header>
      <StoryEditor
        mode="edit"
        storyId={story.id}
        status={story.status}
        initial={initial}
        userId={user.id}
        isModerator={isModerator(user)}
        aiEnabled={isAiConfigured()}
      />
    </>
  );
}
