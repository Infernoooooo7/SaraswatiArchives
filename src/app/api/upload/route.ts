import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";

import { UPLOAD_LIMITS, type MediaKind } from "@/lib/constants";
import { getActionUser } from "@/lib/session";

/**
 * Issues short-lived client tokens so browsers upload straight to Vercel Blob
 * (no 4.5 MB function body limit). Only signed-in people can upload, and only
 * the media types and sizes we accept.
 */
export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const user = await getActionUser();
        if (!user) throw new Error("Sign in to upload files.");

        let kind: MediaKind = "image";
        try {
          const parsed = JSON.parse(clientPayload ?? "{}") as { kind?: string };
          if (parsed.kind === "audio" || parsed.kind === "video") kind = parsed.kind;
        } catch {
          // default to image
        }
        if (!pathname.startsWith(`stories/${user.id}/`) && !pathname.startsWith(`avatars/${user.id}/`)) {
          throw new Error("Invalid upload path.");
        }

        const limits = UPLOAD_LIMITS[kind];
        return {
          allowedContentTypes: [...limits.types],
          maximumSizeInBytes: limits.maxBytes,
          addRandomSuffix: true,
          cacheControlMaxAge: 60 * 60 * 24 * 365,
          tokenPayload: JSON.stringify({ userId: user.id, kind }),
        };
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed." },
      { status: 400 },
    );
  }
}
