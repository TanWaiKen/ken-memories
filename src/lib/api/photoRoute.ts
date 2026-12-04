import type { NextRequest } from "next/server";
import { isRequestAuthenticated } from "../auth/guard";
import type { Db } from "../db/types";
import { idSchema } from "../domain/validation";
import { getChapter } from "../repo/chapters";
import { getPhoto } from "../repo/photos";
import type { PhotoStorage, StoredObject } from "../storage/types";
import { errorResponse, jsonError, unauthorized } from "./http";

export interface FileRouteDeps {
  getDb: () => Promise<Db>;
  getStorage: () => PhotoStorage;
  getSessionSecret: () => string;
}

/** Photos may be cached by this browser only, for one day (NFR3). */
export const PHOTO_CACHE_CONTROL = "private, max-age=86400";

const VARIANTS = ["display", "thumb"] as const;
type Variant = (typeof VARIANTS)[number];

function isVariant(value: string): value is Variant {
  return (VARIANTS as readonly string[]).includes(value);
}

function fileResponse(stored: StoredObject): Response {
  const headers = new Headers({
    "Content-Type": stored.contentType,
    "Cache-Control": PHOTO_CACHE_CONTROL,
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": "inline",
  });
  if (stored.size !== null) headers.set("Content-Length", String(stored.size));
  return new Response(stored.body, { status: 200, headers });
}

/** GET /api/photos/[id]/[variant]: streams a photo to a signed-in viewer only (FR1.2, NFR1, NFR3). */
export function createPhotoHandler(deps: FileRouteDeps) {
  return async function GET(
    request: NextRequest,
    context: { params: Promise<{ id: string; variant: string }> },
  ): Promise<Response> {
    try {
      if (!(await isRequestAuthenticated(request, deps.getSessionSecret()))) return unauthorized();
      const { id, variant } = await context.params;
      if (!idSchema.safeParse(id).success || !isVariant(variant)) {
        return jsonError(404, "NOT_FOUND", "Photo was not found.");
      }
      const photo = await getPhoto(await deps.getDb(), id);
      if (!photo) return jsonError(404, "NOT_FOUND", "Photo was not found.");
      const stored = await deps.getStorage().get(variant === "display" ? photo.displayKey : photo.thumbKey);
      if (!stored) return jsonError(404, "NOT_FOUND", "Photo file was not found.");
      return fileResponse(stored);
    } catch (error) {
      return errorResponse(error, "Photo download");
    }
  };
}

/** GET /api/chapters/[id]/background: a chapter's uploaded background picture (FR8.7). */
export function createBackgroundHandler(deps: FileRouteDeps) {
  return async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }): Promise<Response> {
    try {
      if (!(await isRequestAuthenticated(request, deps.getSessionSecret()))) return unauthorized();
      const { id } = await context.params;
      if (!idSchema.safeParse(id).success) return jsonError(404, "NOT_FOUND", "Chapter was not found.");
      const chapter = await getChapter(await deps.getDb(), id);
      if (!chapter?.backgroundPhotoKey) return jsonError(404, "NOT_FOUND", "Background was not found.");
      const stored = await deps.getStorage().get(chapter.backgroundPhotoKey);
      if (!stored) return jsonError(404, "NOT_FOUND", "Background file was not found.");
      return fileResponse(stored);
    } catch (error) {
      return errorResponse(error, "Background download");
    }
  };
}
