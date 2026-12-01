import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { Suspense } from "react";

import { SettingsForm } from "@/components/settings/settings-form";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/db";
import { user as userTable } from "@/db/schema";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 md:py-14">
      <h1 className="font-display text-4xl font-semibold">Settings</h1>
      <p className="text-muted-foreground mt-2">How you appear next to the stories you share.</p>
      <div className="mt-10">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <Form />
        </Suspense>
      </div>
    </div>
  );
}

async function Form() {
  const current = await requireUser("/me/settings");
  const row = await db.query.user.findFirst({
    where: eq(userTable.id, current.id),
    columns: { id: true, name: true, email: true, image: true, bio: true },
  });
  if (!row) return null;
  return <SettingsForm user={{ ...row, bio: row.bio ?? "" }} />;
}
