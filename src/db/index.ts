import "server-only";

import { waitUntil } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";

import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not set. Copy .env.example to .env.local and point it at a Postgres database.",
  );
}

const IDLE_TIMEOUT_MS = 5_000;

/**
 * TLS follows the URL's `sslmode` the way libpq does: `require` encrypts the
 * connection without checking the certificate (Supabase's pooler uses its own
 * CA). Set DATABASE_CA_CERT to that CA's PEM (Supabase: Database settings, SSL
 * configuration) to verify the server too. node-postgres would otherwise read
 * `require` as verify-full, and settings parsed from the URL override the
 * options passed here, so `sslmode` is taken out of the URL.
 */
function poolConfig(url: string): pg.PoolConfig {
  const parsed = new URL(url);
  const sslmode = parsed.searchParams.get("sslmode");
  parsed.searchParams.delete("sslmode");

  const ca = process.env.DATABASE_CA_CERT?.replace(/\\n/g, "\n");
  const ssl = ca
    ? { ca, rejectUnauthorized: true }
    : sslmode && sslmode !== "disable"
      ? { rejectUnauthorized: false }
      : false;

  return {
    connectionString: parsed.toString(),
    ssl,
    max: process.env.VERCEL ? 5 : 10,
    // Idle connections close after 5 s; keepAliveUntilIdle keeps the function
    // alive until they have.
    idleTimeoutMillis: IDLE_TIMEOUT_MS,
    connectionTimeoutMillis: 10_000,
    // A stuck connection fails the query instead of hanging the page.
    query_timeout: 15_000,
    keepAlive: true,
  };
}

/**
 * One node-postgres pool per server instance, the pattern Vercel documents for
 * Fluid Compute. Queries go through Supabase's transaction pooler (Supavisor,
 * port 6543); node-postgres uses unnamed statements, which it supports.
 * Cached on globalThis so development hot reloads reuse it.
 */
/**
 * Fluid Compute can suspend this instance between requests. After each query
 * the instance is kept alive (waitUntil) until idle clients have been closed,
 * so no connection is left half-open while it sleeps and then hangs the next
 * request. This is what @vercel/functions' attachDatabasePool does, minus its
 * per-checkout Date.now(), which Next.js rejects while prerendering.
 */
function keepAliveUntilIdle(pool: pg.Pool) {
  if (!process.env.VERCEL) return;
  let pending: { timer: ReturnType<typeof setTimeout>; resolve: () => void } | undefined;
  pool.on("release", () => {
    if (pending) {
      clearTimeout(pending.timer);
      pending.resolve();
    }
    const idle = new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        pending = undefined;
        resolve();
      }, IDLE_TIMEOUT_MS + 100);
      pending = { timer, resolve };
    });
    waitUntil(idle);
  });
}

const globalForDb = globalThis as unknown as { __saraswatiPool?: pg.Pool };

function createPool() {
  const pool = new pg.Pool(poolConfig(connectionString!));
  // An idle client can be dropped by the server or the network. Without a
  // listener node-postgres would crash the process; the pool replaces the
  // client on its next checkout.
  pool.on("error", (error) => console.error("Idle database connection failed", error));
  keepAliveUntilIdle(pool);
  return pool;
}

const pool = globalForDb.__saraswatiPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__saraswatiPool = pool;
}

export const db = drizzle({ client: pool, schema, casing: "snake_case" });
export type Db = typeof db;
export { schema };
