import Link from "next/link";

import { Motif } from "@/components/story/motif";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center sm:px-6">
      <div className="size-24 overflow-hidden rounded-full">
        <Motif category="festival" seed="404" />
      </div>
      <h1 className="font-display mt-8 text-4xl font-semibold">This page isn&apos;t in the archive</h1>
      <p className="text-muted-foreground mt-3">
        The link may be old, or the story may have been moved or kept private by its teller.
      </p>
      <div className="mt-8 flex gap-3">
        <Button asChild>
          <Link href="/explore">Explore stories</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Go home</Link>
        </Button>
      </div>
    </div>
  );
}
