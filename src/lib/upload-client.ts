"use client";

import { upload } from "@vercel/blob/client";

import { UPLOAD_LIMITS, type MediaKind } from "@/lib/constants";

export type UploadedFile = {
  url: string;
  pathname: string;
  contentType: string;
  size: number;
};

export function kindForFile(file: File): MediaKind | null {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type.startsWith("video/")) return "video";
  return null;
}

export function validateFile(file: File, kind: MediaKind): string | null {
  const limits = UPLOAD_LIMITS[kind];
  if (!(limits.types as readonly string[]).includes(file.type)) {
    return `${file.name}: this file type isn't supported.`;
  }
  if (file.size > limits.maxBytes) {
    return `${file.name} is larger than ${Math.round(limits.maxBytes / 1024 / 1024)} MB.`;
  }
  return null;
}

function safeName(name: string) {
  const dot = name.lastIndexOf(".");
  const base = (dot > 0 ? name.slice(0, dot) : name)
    .normalize("NFKD")
    .replace(/[^\w-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "file";
  const ext = dot > 0 ? name.slice(dot + 1).replace(/[^a-z0-9]/gi, "").slice(0, 8) : "";
  return ext ? `${base}.${ext.toLowerCase()}` : base;
}

/**
 * Uploads straight from the browser to Vercel Blob (or to the local dev
 * folder when NEXT_PUBLIC_UPLOADS_MODE=local).
 */
export async function uploadFile(
  file: File,
  opts: {
    kind: MediaKind;
    userId: string;
    folder?: "stories" | "avatars";
    onProgress?: (percentage: number) => void;
  },
): Promise<UploadedFile> {
  if (process.env.NEXT_PUBLIC_UPLOADS_MODE === "local") {
    const form = new FormData();
    form.set("file", file);
    form.set("kind", opts.kind);
    const res = await fetch("/api/upload/local", { method: "POST", body: form });
    const json = (await res.json()) as UploadedFile & { error?: string };
    if (!res.ok) throw new Error(json.error ?? "Upload failed.");
    opts.onProgress?.(100);
    return json;
  }

  const blob = await upload(
    `${opts.folder ?? "stories"}/${opts.userId}/${safeName(file.name)}`,
    file,
    {
      access: "public",
      handleUploadUrl: "/api/upload",
      clientPayload: JSON.stringify({ kind: opts.kind }),
      contentType: file.type,
      multipart: file.size > 8 * 1024 * 1024,
      onUploadProgress: ({ percentage }) => opts.onProgress?.(percentage),
    },
  );
  return {
    url: blob.url,
    pathname: blob.pathname,
    contentType: blob.contentType ?? file.type,
    size: file.size,
  };
}
