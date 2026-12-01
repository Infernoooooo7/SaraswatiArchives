import "server-only";

import { unlink } from "node:fs/promises";
import path from "node:path";

import { del, list } from "@vercel/blob";
import { inArray } from "drizzle-orm";

import { db } from "@/db";
import { story, storyMedia, user } from "@/db/schema";
import { ownedUploadUrls } from "@/lib/media-url";

const DAY_MS = 24 * 60 * 60 * 1000;

/** URLs from `urls` that a story, a media row or a profile photo still uses. */
async function stillReferenced(urls: string[]): Promise<Set<string>> {
  if (urls.length === 0) return new Set();
  const [media, covers, photos] = await Promise.all([
    db.select({ url: storyMedia.url }).from(storyMedia).where(inArray(storyMedia.url, urls)),
    db.select({ url: story.coverImageUrl }).from(story).where(inArray(story.coverImageUrl, urls)),
    db.select({ url: user.image }).from(user).where(inArray(user.image, urls)),
  ]);
  return new Set(
    [...media, ...covers, ...photos]
      .map((row) => row.url)
      .filter((url): url is string => Boolean(url)),
  );
}

function usesLocalUploads() {
  return process.env.UPLOADS_MODE === "local" && !process.env.VERCEL;
}

async function deleteFiles(urls: string[]) {
  const blobs = urls.filter((url) => url.startsWith("https://"));
  const local = urls.filter((url) => url.startsWith("/uploads/"));

  if (blobs.length > 0) await del(blobs);
  if (local.length > 0 && usesLocalUploads()) {
    await Promise.all(
      local.map((url) =>
        // ownedUploadUrls guarantees /uploads/{owner}/{file} with no "..".
        unlink(path.join(process.cwd(), ".uploads", ...url.split("/").slice(2))).catch(() => {}),
      ),
    );
  }
}

/**
 * Deletes files that `ownerId` uploaded and that nothing refers to any more.
 * Run it (inside `after`) once the rows that pointed at the files are gone.
 * It never throws: the person's edit or deletion has already succeeded, and a
 * file left behind is picked up by the daily sweep.
 */
export async function removeUnusedUploads(
  urls: Iterable<string | null | undefined>,
  ownerId: string,
) {
  const candidates = ownedUploadUrls(urls, ownerId);
  if (candidates.length === 0) return;
  try {
    const used = await stillReferenced(candidates);
    await deleteFiles(candidates.filter((url) => !used.has(url)));
  } catch (error) {
    console.error("Upload cleanup failed", error);
  }
}

/**
 * Daily housekeeping: deletes Blob uploads that never ended up in a saved
 * story or profile, such as a photo picked and then removed before saving.
 * Files get a long grace period because an unsaved draft kept in the
 * browser can still point at them.
 */
export async function sweepAbandonedUploads(graceDays = 14) {
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    return { checked: 0, deleted: 0 };
  }
  const cutoff = Date.now() - graceDays * DAY_MS;
  let checked = 0;
  let deleted = 0;

  for (const prefix of ["stories/", "avatars/"]) {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix, cursor, limit: 1000 });
      cursor = page.hasMore ? page.cursor : undefined;

      const old = page.blobs
        .filter((blob) => new Date(blob.uploadedAt).getTime() < cutoff)
        .map((blob) => blob.url);
      checked += old.length;
      if (old.length === 0) continue;

      const used = await stillReferenced(old);
      const unused = old.filter((url) => !used.has(url));
      if (unused.length > 0) {
        await del(unused);
        deleted += unused.length;
      }
    } while (cursor);
  }
  return { checked, deleted };
}
