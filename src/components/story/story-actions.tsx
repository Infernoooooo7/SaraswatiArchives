"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Eye, Heart, Link2, MessageCircle, Pencil, Share2, Star } from "lucide-react";
import { toast } from "sonner";

import { toggleBookmark, toggleLike } from "@/actions/engagement";
import { setFeatured } from "@/actions/moderation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type State = {
  liked: boolean;
  likesCount: number;
  bookmarked: boolean;
};

export function StoryActions({
  storyId,
  slug,
  title,
  initial,
  views,
  commentsCount,
  signedIn,
  canEdit,
  canModerate,
  featured,
}: {
  storyId: string;
  slug: string;
  title: string;
  initial: State;
  views: number;
  commentsCount: number;
  signedIn: boolean;
  canEdit: boolean;
  canModerate: boolean;
  featured: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [optimistic, setOptimistic] = useOptimistic(state);
  const [, startTransition] = useTransition();
  const [isFeatured, setIsFeatured] = useState(featured);

  const needSignIn = () => {
    toast("Sign in to keep stories and show appreciation.", {
      action: { label: "Sign in", onClick: () => router.push(`/sign-in?next=/stories/${slug}`) },
    });
  };

  const like = () => {
    if (!signedIn) return needSignIn();
    startTransition(async () => {
      setOptimistic((s) => ({
        ...s,
        liked: !s.liked,
        likesCount: s.likesCount + (s.liked ? -1 : 1),
      }));
      const res = await toggleLike(storyId);
      if (!res.ok) return void toast.error(res.error);
      setState((s) => ({ ...s, ...res.data }));
    });
  };

  const save = () => {
    if (!signedIn) return needSignIn();
    startTransition(async () => {
      setOptimistic((s) => ({ ...s, bookmarked: !s.bookmarked }));
      const res = await toggleBookmark(storyId);
      if (!res.ok) return void toast.error(res.error);
      setState((s) => ({ ...s, bookmarked: res.data.bookmarked }));
      toast.success(res.data.bookmarked ? "Saved to your list." : "Removed from your list.");
    });
  };

  const share = async () => {
    const url = `${window.location.origin}/stories/${slug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // fall through to copy
      }
    }
    await navigator.clipboard.writeText(url);
    toast.success("Link copied.");
  };

  const feature = () => {
    startTransition(async () => {
      const res = await setFeatured(storyId, !isFeatured);
      if (!res.ok) return void toast.error(res.error);
      setIsFeatured(!isFeatured);
      toast.success(!isFeatured ? "Featured on the home page." : "No longer featured.");
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={like}
        aria-pressed={optimistic.liked}
        className={cn(optimistic.liked && "border-kumkum/40 text-kumkum hover:text-kumkum")}
      >
        <Heart className={cn("size-4", optimistic.liked && "fill-current")} aria-hidden="true" />
        {optimistic.likesCount}
        <span className="sr-only">{optimistic.liked ? "Remove appreciation" : "Appreciate this story"}</span>
      </Button>
      <Button variant="outline" size="sm" onClick={save} aria-pressed={optimistic.bookmarked}>
        <Bookmark className={cn("size-4", optimistic.bookmarked && "fill-current")} aria-hidden="true" />
        {optimistic.bookmarked ? "Saved" : "Save"}
      </Button>
      <Button variant="outline" size="sm" onClick={share}>
        {typeof navigator !== "undefined" && "share" in navigator ? (
          <Share2 className="size-4" aria-hidden="true" />
        ) : (
          <Link2 className="size-4" aria-hidden="true" />
        )}
        Share
      </Button>
      <Button asChild variant="ghost" size="sm">
        <a href="#comments">
          <MessageCircle className="size-4" aria-hidden="true" />
          {commentsCount}
          <span className="sr-only">comments</span>
        </a>
      </Button>
      <span className="text-muted-foreground ml-1 flex items-center gap-1 text-sm">
        <Eye className="size-4" aria-hidden="true" />
        {views.toLocaleString("en-IN")}
        <span className="sr-only">reads</span>
      </span>
      {canEdit || canModerate ? (
        <span className="ml-auto flex gap-2">
          {canModerate ? (
            <Button variant="ghost" size="sm" onClick={feature} aria-pressed={isFeatured}>
              <Star className={cn("size-4", isFeatured && "fill-haldi text-haldi")} aria-hidden="true" />
              {isFeatured ? "Featured" : "Feature"}
            </Button>
          ) : null}
          {canEdit ? (
            <Button asChild variant="ghost" size="sm">
              <Link href={`/stories/${slug}/edit`}>
                <Pencil className="size-4" aria-hidden="true" /> Edit
              </Link>
            </Button>
          ) : null}
        </span>
      ) : null}
    </div>
  );
}
