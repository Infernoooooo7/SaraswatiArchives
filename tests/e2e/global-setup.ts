import { readFileSync } from "node:fs";

import pg from "pg";

/**
 * Resets the state the tests create, so the suite can run repeatedly against
 * the same local database: test accounts and their stories, admin roles, and
 * AI usage counters.
 */
export default async function globalSetup() {
  if (!process.env.DATABASE_URL) {
    try {
      for (const line of readFileSync(".env.local", "utf8").split("\n")) {
        const match = line.match(/^DATABASE_URL=(.*)$/);
        if (match) process.env.DATABASE_URL = match[1].trim();
      }
    } catch {
      // fall through
    }
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required for e2e tests");
  if (!/localhost|127\.0\.0\.1/.test(url)) {
    throw new Error("Refusing to reset a non-local database from the e2e setup.");
  }

  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(`delete from saraswati."user" where email like '%@example.test'`);
    await client.query(`update saraswati."user" set role = 'user' where role = 'admin'`);
    await client.query("delete from saraswati.ai_usage");
    await client.query("delete from saraswati.rate_limit");
    await client.query("delete from saraswati.story_translation");
  } finally {
    await client.end();
  }
}
