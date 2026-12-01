"use client";

import { useTransition } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { claimAdmin } from "@/actions/moderation";
import { Button } from "@/components/ui/button";

export function ClaimAdmin({ token, name }: { token: string; name: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      className="mt-8"
      disabled={isPending || !token}
      onClick={() =>
        startTransition(async () => {
          const res = await claimAdmin(token);
          if (!res.ok) return void toast.error(res.error);
          toast.success("You're now the archive's admin.");
          // Full navigation so every part of the page picks up the new role.
          window.location.assign("/moderation");
        })
      }
    >
      {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
      Make {name} the admin
    </Button>
  );
}
