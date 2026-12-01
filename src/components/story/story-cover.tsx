import Image from "next/image";

import { CategoryIcon } from "@/components/story/category-icon";
import { Motif, motifColors } from "@/components/story/motif";
import { cn } from "@/lib/utils";

export function StoryCover({
  story,
  className,
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
  priority = false,
  showIcon = true,
  motifScale = 1,
}: {
  story: { id: string; category: string; coverImageUrl: string | null; title: string };
  className?: string;
  sizes?: string;
  priority?: boolean;
  showIcon?: boolean;
  motifScale?: number;
}) {
  const colors = motifColors(story.category, story.id);
  return (
    <div className={cn("bg-muted relative overflow-hidden", className)}>
      {story.coverImageUrl ? (
        <Image
          src={story.coverImageUrl}
          alt=""
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      ) : (
        <>
          <Motif category={story.category} seed={story.id} scale={motifScale} />
          {showIcon ? (
            <span
              className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-full shadow-sm"
              style={{ background: colors.fg, color: colors.bg }}
            >
              <CategoryIcon category={story.category} className="size-4" />
            </span>
          ) : null}
        </>
      )}
    </div>
  );
}
