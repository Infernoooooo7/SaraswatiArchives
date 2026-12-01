"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { signIn, signUp } from "@/lib/auth-client";

function safeNext(next: string | null | undefined) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next;
}

export function AuthForm({
  mode,
  next,
  providers,
}: {
  mode: "sign-in" | "sign-up";
  next?: string | null;
  providers: Array<"google" | "github">;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const destination = safeNext(next);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();
    setError(null);

    startTransition(async () => {
      const result =
        mode === "sign-up"
          ? await signUp.email({ email, password, name })
          : await signIn.email({ email, password });
      if (result.error) {
        setError(
          result.error.status === 429
            ? "Too many attempts. Wait a minute and try again."
            : (result.error.message ?? "Something went wrong. Please try again."),
        );
        return;
      }
      toast.success(mode === "sign-up" ? "Welcome to the archive." : "Signed in.");
      router.push(destination);
      router.refresh();
    });
  };

  const social = (provider: "google" | "github") => {
    startTransition(async () => {
      const result = await signIn.social({ provider, callbackURL: destination });
      if (result?.error) setError(result.error.message ?? "Couldn't sign in.");
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {providers.length > 0 ? (
        <>
          <div className="grid gap-2">
            {providers.map((p) => (
              <Button key={p} type="button" variant="outline" disabled={isPending} onClick={() => social(p)}>
                Continue with {p === "google" ? "Google" : "GitHub"}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-muted-foreground text-xs">or with email</span>
            <Separator className="flex-1" />
          </div>
        </>
      ) : null}

      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate={false}>
        {mode === "sign-up" ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Your name</Label>
            <Input id="name" name="name" autoComplete="name" required maxLength={80} />
            <p className="text-muted-foreground text-xs">Shown next to the stories you share.</p>
          </div>
        ) : null}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
            minLength={8}
            maxLength={128}
            required
          />
          {mode === "sign-up" ? <p className="text-muted-foreground text-xs">At least 8 characters.</p> : null}
        </div>
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : null}
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
          {mode === "sign-up" ? "Create account" : "Sign in"}
        </Button>
      </form>

      <p className="text-muted-foreground text-center text-sm">
        {mode === "sign-up" ? "Already have an account?" : "New to the archive?"}{" "}
        <Link
          href={`${mode === "sign-up" ? "/sign-in" : "/sign-up"}${next ? `?next=${encodeURIComponent(destination)}` : ""}`}
          className="text-primary font-medium hover:underline"
        >
          {mode === "sign-up" ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </div>
  );
}
