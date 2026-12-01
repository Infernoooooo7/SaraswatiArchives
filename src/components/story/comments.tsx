"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { addComment, deleteComment } from "@/actions/engagement";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/lib/auth-client";
import { initials } from "@/lib/text";

type CommentItem = {
  id: string;
  body: string;
  createdAt: Date | string;
  user: { id: string; name: string; image: string | null };
};

export function Comments({
  storyId,
  slug,
  initial,
}: {
  storyId: string;
  slug: string;
  initial: CommentItem[];
}) {
  const { data: session, isPending: sessionPending } = useSession();
  const [comments, setComments] = useState(initial);
  const [body, setBody] = useState("");
  const [isPending, startTransition] = useTransition();

  const me = session?.user;
  const role = (me as { role?: string } | undefined)?.role;
  const canModerate = role === "moderator" || role === "admin";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    startTransition(async () => {
      const res = await addComment({ storyId, body: text });
      if (!res.ok) return void toast.error(res.error);
      setComments((c) => [res.data, ...c]);
      setBody("");
    });
  };

  const remove = (id: string) => {
    startTransition(async () => {
      const res = await deleteComment(id);
      if (!res.ok) return void toast.error(res.error);
      setComments((c) => c.filter((x) => x.id !== id));
    });
  };

  return (
    <section id="comments" aria-labelledby="comments-heading" className="scroll-mt-24">
      <h2 id="comments-heading" className="font-display text-2xl font-semibold">
        Conversation
        <span className="text-muted-foreground ml-2 text-base font-normal">{comments.length}</span>
      </h2>

      {me ? (
        <form onSubmit={submit} className="mt-5 flex flex-col gap-3">
          <label htmlFor="comment-body" className="sr-only">
            Add to the conversation
          </label>
          <Textarea
            id="comment-body"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Do you know this story too? Share your version, a memory, or a question for the teller."
            maxLength={2000}
            rows={3}
          />
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-xs">{body.length}/2000</span>
            <Button type="submit" disabled={isPending || !body.trim()}>
              {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
              Post comment
            </Button>
          </div>
        </form>
      ) : sessionPending ? null : (
        <p className="text-muted-foreground mt-4 rounded-lg border border-dashed p-4 text-sm">
          <Link href={`/sign-in?next=/stories/${slug}%23comments`} className="text-primary font-medium hover:underline">
            Sign in
          </Link>{" "}
          to add your memory or ask the teller a question.
        </p>
      )}

      {comments.length === 0 ? (
        <p className="text-muted-foreground mt-6 text-sm">No one has commented yet.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-6">
          {comments.map((c) => (
            <li key={c.id} className="flex gap-3">
              <Avatar className="size-9">
                {c.user.image ? <AvatarImage src={c.user.image} alt="" /> : null}
                <AvatarFallback>{initials(c.user.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <Link href={`/u/${c.user.id}`} className="text-sm font-semibold hover:underline">
                    {c.user.name}
                  </Link>
                  <time className="text-muted-foreground text-xs" dateTime={new Date(c.createdAt).toISOString()}>
                    {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
                  </time>
                  {me && (me.id === c.user.id || canModerate) ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-muted-foreground ml-auto"
                      onClick={() => remove(c.id)}
                      aria-label="Delete comment"
                      disabled={isPending}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  ) : null}
                </div>
                <p className="mt-1 text-sm leading-relaxed break-words whitespace-pre-line">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
