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
          // Full navigation (not router.push) so the header, session cache and
          // every server component pick up the new role at once.
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.assign("/moderation");
        })
      }
    >
      {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
      Make {name} the admin
    </Button>
  );
}
