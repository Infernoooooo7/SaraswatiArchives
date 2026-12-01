import { readFile } from "node:fs/promises";
import path from "node:path";

import { NextResponse } from "next/server";

const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  wav: "audio/wav",
  webm: "audio/webm",
  ogg: "audio/ogg",
  flac: "audio/flac",
  mp4: "video/mp4",
  mov: "video/quicktime",
};

/** Serves development uploads written by /api/upload/local. */
export async function GET(_request: Request, ctx: RouteContext<"/uploads/[...path]">) {
  if (process.env.UPLOADS_MODE !== "local" || process.env.VERCEL) {
    return new NextResponse(null, { status: 404 });
  }
  const { path: parts } = await ctx.params;
  if (parts.some((p) => p === ".." || p.includes("/") || p.includes("\\"))) {
    return new NextResponse(null, { status: 400 });
  }
  const root = path.join(process.cwd(), ".uploads");
  const file = path.join(root, ...parts);
  if (!file.startsWith(root + path.sep)) return new NextResponse(null, { status: 400 });

  try {
    const data = await readFile(file);
    const ext = file.split(".").pop()?.toLowerCase() ?? "";
    return new NextResponse(data, {
      headers: {
        "content-type": TYPES[ext] ?? "application/octet-stream",
        "cache-control": "public, max-age=3600",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
