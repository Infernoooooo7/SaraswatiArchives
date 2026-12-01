import "server-only";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { db } from "@/db";
import { user as userTable } from "@/db/schema";
import { auth } from "@/lib/auth";
import type { Role } from "@/lib/constants";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
};

function toCurrentUser(user: {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: string | null;
}): CurrentUser {
  const role = (["user", "moderator", "admin"] as const).includes(
    user.role as Role,
  )
    ? (user.role as Role)
    : "user";
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image ?? null,
    role,
  };
}

/**
 * Reads the session for this request. Call inside a Suspense boundary.
 *
 * The session cookie identifies the person; their role, name and photo are
 * read fresh from the database so a promotion or demotion takes effect
 * immediately rather than when the session cookie cache expires.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return null;
  const row = await db.query.user.findFirst({
    where: eq(userTable.id, session.user.id),
    columns: { id: true, name: true, email: true, image: true, role: true },
  });
  return row ? toCurrentUser(row) : null;
}

/** Re-issues the session cookie cache so the browser sees role changes. */
export async function refreshSessionCache() {
  await auth.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
}

export async function requireUser(next?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in");
  }
  return user;
}

export function isModerator(user: CurrentUser | null | undefined) {
  return user?.role === "moderator" || user?.role === "admin";
}

export function isAdmin(user: CurrentUser | null | undefined) {
  return user?.role === "admin";
}

/** For Server Actions and Route Handlers: never redirects, just reports. */
export async function getActionUser() {
  return getCurrentUser();
}
