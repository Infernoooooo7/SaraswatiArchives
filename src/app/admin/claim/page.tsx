import type { Metadata } from "next";
import { Suspense } from "react";

import { ClaimAdmin } from "@/components/moderation/claim-admin";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Claim admin", robots: { index: false } };

export default function ClaimPage({ searchParams }: PageProps<"/admin/claim">) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-3xl font-semibold">Become the archive&apos;s admin</h1>
      <p className="text-muted-foreground mt-2">
        This one-time link makes the signed-in account the first admin. It stops working once an
        admin exists.
      </p>
      <Suspense fallback={<Skeleton className="mt-8 h-10 w-40" />}>
        <Claim searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Claim({ searchParams }: { searchParams: PageProps<"/admin/claim">["searchParams"] }) {
  const { token } = await searchParams;
  const tokenValue = typeof token === "string" ? token : "";
  const user = await requireUser(`/admin/claim?token=${encodeURIComponent(tokenValue)}`);
  return <ClaimAdmin token={tokenValue} name={user.name} />;
}
