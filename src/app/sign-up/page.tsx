import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { enabledSocialProviders } from "@/lib/auth";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <AuthShell
      title="Join the archive"
      description="An account lets you share stories, save the ones you love and join the conversation."
    >
      <Suspense fallback={<Skeleton className="h-80 w-full" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/sign-up">["searchParams"] }) {
  const { next } = await searchParams;
  return (
    <AuthForm
      mode="sign-up"
      next={typeof next === "string" ? next : null}
      providers={enabledSocialProviders}
    />
  );
}
