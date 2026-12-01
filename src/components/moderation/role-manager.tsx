"use client";

import { useState, useTransition } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { findUserByEmail, setUserRole } from "@/actions/moderation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Role } from "@/lib/constants";

type Found = { id: string; name: string; email: string; role: string };

export function RoleManager() {
  const [email, setEmail] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [isPending, startTransition] = useTransition();

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const user = await findUserByEmail(email);
      if (!user) {
        setFound(null);
        toast.error("No account uses that email.");
        return;
      }
      setFound(user);
    });
  };

  const change = (role: Role) => {
    if (!found) return;
    startTransition(async () => {
      const res = await setUserRole(found.id, role);
      if (!res.ok) return void toast.error(res.error);
      setFound({ ...found, role });
      toast.success(`${found.name} is now ${role === "user" ? "a member" : `a ${role}`}.`);
    });
  };

  return (
    <div className="mt-4 flex flex-col gap-4">
      <form onSubmit={search} className="flex max-w-md gap-2">
        <Input
          type="email"
          required
          aria-label="Email address"
          placeholder="name@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Button type="submit" variant="outline" disabled={isPending}>
          {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
          Find
        </Button>
      </form>
      {found ? (
        <div className="bg-card flex flex-wrap items-center gap-4 rounded-lg border p-4">
          <div>
            <p className="font-medium">{found.name}</p>
            <p className="text-muted-foreground text-sm">{found.email}</p>
          </div>
          <Select value={found.role} onValueChange={(v) => change(v as Role)}>
            <SelectTrigger className="ml-auto w-40" aria-label="Role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="user">Member</SelectItem>
              <SelectItem value="moderator">Moderator</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>
          </Select>
        </div>
      ) : null}
    </div>
  );
}
