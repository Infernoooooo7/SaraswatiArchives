/**
 * Media must come from our own storage: Vercel Blob in production, or the
 * local upload folder in development. This stops stories from embedding
 * arbitrary third-party URLs.
 */
export function isAllowedMediaUrl(value: string) {
  if (value.startsWith("/uploads/")) {
    return /^\/uploads\/[\w./-]+$/.test(value) && !value.includes("..");
  }
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    return url.hostname.endsWith(".blob.vercel-storage.com");
  } catch {
    return false;
  }
}

/** Folders uploads are written to; see lib/upload-client and api/upload. */
const UPLOAD_FOLDERS = new Set(["stories", "avatars"]);

/**
 * Every upload lives directly in its uploader's folder:
 * stories/{userId}/… or avatars/{userId}/… on Vercel Blob, and
 * /uploads/{userId}/… in local development. Returns the URLs from `urls` that
 * belong to `ownerId`, without duplicates. Anything else (another person's
 * file, a different host, a nested path) is left alone, so editing or deleting
 * a story can never remove a file someone else uploaded.
 */
export function ownedUploadUrls(
  urls: Iterable<string | null | undefined>,
  ownerId: string,
): string[] {
  const owned = new Set<string>();
  if (!ownerId) return [];

  for (const value of urls) {
    if (!value || !isAllowedMediaUrl(value)) continue;

    if (value.startsWith("/uploads/")) {
      const [, , owner, file, ...rest] = value.split("/");
      if (owner === ownerId && file && rest.length === 0) owned.add(value);
      continue;
    }

    try {
      const url = new URL(value);
      // Upload names are reduced to [\w-] before upload, so an encoded or
      // decorated URL is never one of ours.
      if (url.href !== value || url.search || url.hash || url.pathname.includes("%")) continue;
      const [, folder, owner, file, ...rest] = url.pathname.split("/");
      if (UPLOAD_FOLDERS.has(folder) && owner === ownerId && file && rest.length === 0) {
        owned.add(value);
      }
    } catch {
      // Malformed URL: not ours to touch.
    }
  }
  return [...owned];
}
