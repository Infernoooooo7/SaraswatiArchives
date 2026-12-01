import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not set. Copy .env.example to .env.local and point it at a Postgres database.",
  );
}

/**
 * One postgres.js pool per server instance. On Vercel (Fluid Compute) the
 * instance is reused across requests, so we keep the pool small and cache it
 * on globalThis to survive hot reloads in development.
 *
 * `prepare: false` keeps us compatible with transaction-mode poolers such as
 * Supabase's Supavisor (port 6543).
 */
const globalForDb = globalThis as unknown as {
  __saraswatiSql?: ReturnType<typeof postgres>;
};

const client =
  globalForDb.__saraswatiSql ??
  postgres(connectionString, {
    prepare: false,
    max: process.env.VERCEL ? 5 : 10,
    idle_timeout: 20,
    connect_timeout: 15,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__saraswatiSql = client;
}

export const db = drizzle(client, { schema, casing: "snake_case" });
export type Db = typeof db;
export { schema };
