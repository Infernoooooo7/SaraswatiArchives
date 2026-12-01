import Link from "next/link";

import { StoryCover } from "@/components/story/story-cover";
import { StoryMeta } from "@/components/story/story-meta";
import { Badge } from "@/components/ui/badge";
import type { StoryCard as StoryCardData } from "@/db/queries";
import { getLanguage } from "@/lib/constants";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  pending: "In review",
  rejected: "Not published",
};

/** Editorial card: picture, title, blurb. No box around it. */
export function StoryCard({
  story,
  className,
  priority,
  showStatus = false,
}: {
  story: StoryCardData;
  className?: string;
  priority?: boolean;
  showStatus?: boolean;
}) {
  const lang = getLanguage(story.language);
  return (
    <article className={cn("group relative flex flex-col gap-3", className)}>
      <StoryCover story={story} priority={priority} motifScale={1.25} className="aspect-[3/2] rounded-lg" />
      <div className="flex flex-col gap-1.5">
        {showStatus && STATUS_LABEL[story.status] ? (
          <Badge variant={story.status === "rejected" ? "destructive" : "secondary"} className="mb-1">
            {STATUS_LABEL[story.status]}
          </Badge>
        ) : null}
        <h3 className="font-display text-lg leading-snug font-semibold text-balance" lang={lang?.code} dir={lang?.dir}>
          <Link
            href={`/stories/${story.slug}`}
            className="decoration-haldi underline-offset-4 after:absolute after:inset-0 group-hover:underline"
          >
            {story.title}
          </Link>
        </h3>
        <p className="text-muted-foreground line-clamp-3 text-sm leading-relaxed" lang={lang?.code} dir={lang?.dir}>
          {story.blurb}
        </p>
        <StoryMeta story={story} className="mt-1" />
      </div>
    </article>
  );
}

/** Compact horizontal variant for lists and sidebars. */
export function StoryRow({ story, className }: { story: StoryCardData; className?: string }) {
  const lang = getLanguage(story.language);
  return (
    <article className={cn("group relative flex gap-4", className)}>
      <StoryCover story={story} showIcon={false} sizes="128px" className="aspect-square w-24 shrink-0 rounded-md sm:w-28" />
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="font-display leading-snug font-semibold" lang={lang?.code} dir={lang?.dir}>
          <Link
            href={`/stories/${story.slug}`}
            className="decoration-haldi underline-offset-4 after:absolute after:inset-0 group-hover:underline"
          >
            {story.title}
          </Link>
        </h3>
        <p className="text-muted-foreground line-clamp-2 text-sm" lang={lang?.code} dir={lang?.dir}>
          {story.blurb}
        </p>
        <StoryMeta story={story} className="mt-auto" />
      </div>
    </article>
  );
}
