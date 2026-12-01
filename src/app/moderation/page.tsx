import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatDistanceToNow } from "date-fns";

import { ModerationCard } from "@/components/moderation/moderation-card";
import { RoleManager } from "@/components/moderation/role-manager";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getModerationQueue, getRecentlyModerated } from "@/db/queries";
import { isAdmin, isModerator, requireUser } from "@/lib/session";
import { excerpt } from "@/lib/text";

export const metadata: Metadata = { title: "Moderation", robots: { index: false } };

export default function ModerationPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 md:py-14">
      <h1 className="font-display text-4xl font-semibold">Moderation</h1>
      <p className="text-muted-foreground mt-2 max-w-2xl">
        Stories the AI check wasn&apos;t sure about, or that were sent while it was unavailable.
        Publish what belongs in the archive; explain anything you reject so the teller can fix it.
      </p>
      <Suspense fallback={<Skeleton className="mt-10 h-96 w-full rounded-xl" />}>
        <Queue />
      </Suspense>
    </div>
  );
}

async function Queue() {
  const user = await requireUser("/moderation");
  if (!isModerator(user)) notFound();

  const [queue, recent] = await Promise.all([getModerationQueue(), getRecentlyModerated()]);

  return (
    <>
      <section aria-labelledby="queue-heading" className="mt-10">
        <h2 id="queue-heading" className="font-display text-2xl font-semibold">
          Waiting for review <span className="text-muted-foreground text-base font-normal">{queue.length}</span>
        </h2>
        {queue.length === 0 ? (
          <p className="text-muted-foreground mt-4 rounded-lg border border-dashed p-6 text-center">
            Nothing is waiting. New stories that need a look will appear here.
          </p>
        ) : (
          <ul className="mt-6 flex flex-col gap-5">
            {queue.map((s) => (
              <li key={s.id}>
                <ModerationCard
                  story={{
                    id: s.id,
                    slug: s.slug,
                    title: s.title,
                    preview: s.summary ?? excerpt(s.contentText, 400),
                    category: s.category,
                    region: s.region,
                    language: s.language,
                    author: { id: s.author.id, name: s.author.name },
                    submittedAgo: formatDistanceToNow(s.updatedAt, { addSuffix: true }),
                    aiReasons: s.aiReview?.reasons ?? [],
                    aiVerdict: s.aiReview?.verdict ?? null,
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="recent-heading" className="mt-14">
        <h2 id="recent-heading" className="font-display text-2xl font-semibold">
          Recent decisions
        </h2>
        <ul className="mt-4 divide-y rounded-lg border">
          {recent.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
              <Link href={`/stories/${s.slug}`} className="font-medium hover:underline">
                {s.title}
              </Link>
              <Badge variant={s.status === "published" ? "secondary" : s.status === "rejected" ? "destructive" : "outline"}>
                {s.status === "published" ? "Published" : s.status === "rejected" ? "Rejected" : s.status === "pending" ? "In review" : "Draft"}
              </Badge>
              {s.aiReview ? (
                <span className="text-muted-foreground text-xs">
                  AI check: {s.aiReview.verdict === "publish" ? "passed" : "flagged for review"}
                </span>
              ) : null}
              <span className="text-muted-foreground ml-auto text-xs">
                {formatDistanceToNow(s.updatedAt, { addSuffix: true })}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {isAdmin(user) ? (
        <section aria-labelledby="roles-heading" className="mt-14">
          <h2 id="roles-heading" className="font-display text-2xl font-semibold">
            Moderators
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">Find someone by their email address and change their role.</p>
          <RoleManager />
        </section>
      ) : null}
    </>
  );
}
