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
