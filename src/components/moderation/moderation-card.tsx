"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, LoaderCircle, Sparkles, X } from "lucide-react";
import { toast } from "sonner";

import { moderateStory } from "@/actions/moderation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { categoryLabel, languageName, regionLabel } from "@/lib/constants";

export function ModerationCard({
  story,
}: {
  story: {
    id: string;
    slug: string;
    title: string;
    preview: string;
    category: string;
    region: string | null;
    language: string;
    author: { id: string; name: string };
    submittedAgo: string;
    aiReasons: string[];
    aiVerdict: "publish" | "review" | "reject" | null;
  };
}) {
  const [note, setNote] = useState("");
  const [done, setDone] = useState<null | "publish" | "reject">(null);
  const [isPending, startTransition] = useTransition();

  const decide = (decision: "publish" | "reject") => {
    if (decision === "reject" && !note.trim()) {
      toast.error("Add a short note so the teller knows what to change.");
      return;
    }
    startTransition(async () => {
      const res = await moderateStory({ storyId: story.id, decision, note: note || null });
      if (!res.ok) return void toast.error(res.error);
      setDone(decision);
      toast.success(decision === "publish" ? "Published." : "Rejected with your note.");
    });
  };

  if (done) {
    return (
      <div className="text-muted-foreground rounded-xl border border-dashed p-5 text-sm">
        “{story.title}” was {done === "publish" ? "published" : "rejected"}.
      </div>
    );
  }

  return (
    <article className="bg-card rounded-xl border p-5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Badge variant="secondary">{categoryLabel(story.category)}</Badge>
        {story.region ? <Badge variant="outline">{regionLabel(story.region)}</Badge> : null}
        <Badge variant="outline">{languageName(story.language)}</Badge>
        <span className="text-muted-foreground ml-auto">
          by{" "}
          <Link href={`/u/${story.author.id}`} className="hover:underline">
            {story.author.name}
          </Link>{" "}
          {story.submittedAgo}
        </span>
      </div>
      <h3 className="font-display mt-3 text-xl font-semibold">
        <Link href={`/stories/${story.slug}`} className="hover:underline" target="_blank">
          {story.title}
        </Link>
      </h3>
      <p className="text-muted-foreground mt-2 text-sm leading-relaxed whitespace-pre-line">{story.preview}</p>

      {story.aiVerdict ? (
        <div className="bg-secondary mt-4 rounded-lg p-3 text-sm">
          <p className="flex items-center gap-1.5 font-medium">
            <Sparkles className="size-4" aria-hidden="true" />
            AI check: {story.aiVerdict === "publish" ? "looked fine" : "asked for a human look"}
          </p>
          {story.aiReasons.length > 0 ? (
            <ul className="text-muted-foreground mt-1 list-disc pl-5">
              {story.aiReasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : (
        <p className="text-muted-foreground mt-4 text-xs">No AI check was run for this story.</p>
      )}

      <div className="mt-4 flex flex-col gap-3">
        <Textarea
          aria-label="Note to the teller"
          placeholder="Note to the teller (required when rejecting)"
          value={note}
          maxLength={500}
          rows={2}
          onChange={(e) => setNote(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => decide("publish")} disabled={isPending}>
            {isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}
            Publish
          </Button>
          <Button variant="outline" onClick={() => decide("reject")} disabled={isPending}>
            <X className="size-4" /> Reject
          </Button>
        </div>
      </div>
    </article>
  );
}
