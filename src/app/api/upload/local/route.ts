import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { NextResponse } from "next/server";

import { UPLOAD_LIMITS, type MediaKind } from "@/lib/constants";
import { getActionUser } from "@/lib/session";
import { shortId } from "@/lib/text";

/**
 * Development-only stand-in for Vercel Blob: writes uploads to .uploads/ and
 * serves them from /uploads/... (see app/uploads). Disabled unless
 * UPLOADS_MODE=local and not on Vercel.
 */
export async function POST(request: Request) {
  if (process.env.UPLOADS_MODE !== "local" || process.env.VERCEL) {
    return NextResponse.json({ error: "Not available." }, { status: 404 });
  }
  const user = await getActionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to upload files." }, { status: 401 });
  }

  const form = await request.formData();
  const file = form.get("file");
  const kindRaw = String(form.get("kind") ?? "image");
  const kind: MediaKind =
    kindRaw === "audio" || kindRaw === "video" ? kindRaw : "image";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file received." }, { status: 400 });
  }
  const limits = UPLOAD_LIMITS[kind];
  if (!(limits.types as readonly string[]).includes(file.type)) {
    return NextResponse.json({ error: "That file type isn't supported." }, { status: 400 });
  }
  if (file.size > limits.maxBytes) {
    return NextResponse.json({ error: "That file is too large." }, { status: 400 });
  }

  const ext = (file.name.split(".").pop() ?? "bin").replace(/[^a-z0-9]/gi, "").slice(0, 8) || "bin";
  const name = `${Date.now()}-${shortId(8)}.${ext}`;
  const dir = path.join(process.cwd(), ".uploads", user.id);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));

  const url = `/uploads/${user.id}/${name}`;
  return NextResponse.json({
    url,
    pathname: url,
    contentType: file.type,
    size: file.size,
  });
}
