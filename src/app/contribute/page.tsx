import type { Metadata } from "next";
import { Suspense } from "react";

import { StoryEditor } from "@/components/editor/story-editor";
import { EditorSkeleton } from "@/components/editor/editor-skeleton";
import { isAiConfigured } from "@/lib/ai";
import { isModerator, requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Share a story",
  description: "Add a folk tale, song, festival, ritual, craft or recipe to the archive.",
};

export default function ContributePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14">
      <header className="mb-8 max-w-2xl">
        <h1 className="font-display text-4xl font-semibold">Share a story</h1>
        <p className="text-muted-foreground mt-2 text-lg leading-relaxed">
          Write it the way it was told to you, in any language. Add a recording if you have one.
          Credit the person who told it, and only share what they&apos;re happy to share.
        </p>
      </header>
      <Suspense fallback={<EditorSkeleton />}>
        <ContributeForm />
      </Suspense>
    </div>
  );
}

async function ContributeForm() {
  const user = await requireUser("/contribute");
  return (
    <StoryEditor
      mode="create"
      userId={user.id}
      isModerator={isModerator(user)}
      aiEnabled={isAiConfigured()}
    />
  );
}
