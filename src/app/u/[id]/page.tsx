import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { format } from "date-fns";

import { StoryCard } from "@/components/story/story-card";
import { StoryGridSkeleton } from "@/components/story/story-grid-skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { getAuthorStories, getPublicProfile } from "@/db/queries";
import { initials } from "@/lib/text";

export async function generateMetadata({ params }: PageProps<"/u/[id]">): Promise<Metadata> {
  const { id } = await params;
  const profile = await getPublicProfile(id);
  return profile ? { title: profile.name, description: profile.bio ?? undefined } : { title: "Profile" };
}

export default function ProfilePage({ params }: PageProps<"/u/[id]">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14">
      <Suspense fallback={<StoryGridSkeleton count={3} />}>
        <Profile params={params} />
      </Suspense>
    </div>
  );
}

async function Profile({ params }: { params: PageProps<"/u/[id]">["params"] }) {
  const { id } = await params;
  const profile = await getPublicProfile(id);
  if (!profile) notFound();
  const stories = await getAuthorStories(id);

  return (
    <>
      <header className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <Avatar className="size-24">
          {profile.image ? <AvatarImage src={profile.image} alt="" /> : null}
          <AvatarFallback className="text-2xl">{initials(profile.name)}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="font-display flex flex-wrap items-center gap-3 text-4xl font-semibold">
            {profile.name}
            {profile.role !== "user" ? (
              <Badge variant="haldi" className="text-xs">
                {profile.role === "admin" ? "Archive admin" : "Moderator"}
              </Badge>
            ) : null}
          </h1>
          {profile.bio ? <p className="text-muted-foreground mt-2 max-w-2xl leading-relaxed">{profile.bio}</p> : null}
          <p className="text-muted-foreground mt-2 text-sm">
            Member since {format(profile.createdAt, "MMMM yyyy")}. {stories.length}{" "}
            {stories.length === 1 ? "story" : "stories"} shared.
          </p>
        </div>
      </header>
      <section aria-label="Stories" className="mt-12">
        {stories.length === 0 ? (
          <p className="text-muted-foreground">No published stories yet.</p>
        ) : (
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {stories.map((s) => (
              <StoryCard key={s.id} story={s} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
