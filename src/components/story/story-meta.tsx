import { AudioLines, Clock, Heart, MapPin } from "lucide-react";

import { CategoryIcon } from "@/components/story/category-icon";
import { categoryLabel, getLanguage, regionLabel } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function StoryMeta({
  story,
  className,
  showLikes = false,
}: {
  story: {
    category: string;
    region: string | null;
    place: string | null;
    language: string;
    readingMinutes: number;
    hasAudio: boolean;
    likesCount?: number;
  };
  className?: string;
  showLikes?: boolean;
}) {
  const where = [story.place, regionLabel(story.region)].filter(Boolean).join(", ");
  const lang = getLanguage(story.language);
  return (
    <ul className={cn("text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs", className)}>
      <li className="flex items-center gap-1">
        <CategoryIcon category={story.category} className="size-3.5" />
        {categoryLabel(story.category)}
      </li>
      {where ? (
        <li className="flex items-center gap-1">
          <MapPin className="size-3.5" aria-hidden="true" />
          {where}
        </li>
      ) : null}
      {lang && lang.code !== "en" ? (
        <li lang={lang.code} title={lang.name}>
          {lang.native}
        </li>
      ) : null}
      <li className="flex items-center gap-1">
        <Clock className="size-3.5" aria-hidden="true" />
        {story.readingMinutes} min read
      </li>
      {story.hasAudio ? (
        <li className="text-foreground flex items-center gap-1 font-medium">
          <AudioLines className="size-3.5" aria-hidden="true" />
          Recording
        </li>
      ) : null}
      {showLikes && story.likesCount ? (
        <li className="flex items-center gap-1">
          <Heart className="size-3.5" aria-hidden="true" />
          {story.likesCount}
        </li>
      ) : null}
    </ul>
  );
}
