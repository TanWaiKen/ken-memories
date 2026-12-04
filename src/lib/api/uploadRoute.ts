import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { isRequestAuthenticated } from "../auth/guard";
import { CAPTION_MAX, MAX_UPLOAD_BYTES, sniffImageType, type AllowedImageType } from "../domain/validation";
import { NotFoundError } from "../errors";
import { getChapter, setChapterBackground } from "../repo/chapters";
import { addPhoto, memoryExists } from "../repo/photos";
import { backgroundKey, photoKey, type PhotoStorage } from "../storage/types";
import { errorResponse, jsonError, logError, unauthorized } from "./http";
import type { FileRouteDeps } from "./photoRoute";

/** Two files of at most 4 MB plus form fields; anything bigger is refused before parsing. */
const MAX_REQUEST_BYTES = 2 * MAX_UPLOAD_BYTES + 64 * 1024;

const fieldsSchema = z.discriminatedUnion("target", [
  z.object({
    target: z.literal("memory"),
    memoryId: z.uuid(),
    width: z.coerce.number().int().min(1).max(20_000),
    height: z.coerce.number().int().min(1).max(20_000),
    caption: z.string().trim().max(CAPTION_MAX).default(""),
    takenAt: z.iso.datetime({ offset: true }).optional().or(z.literal("").transform(() => undefined)),
  }),
  z.object({
    target: z.literal("background"),
    chapterId: z.uuid(),
  }),
]);

interface CheckedFile {
  bytes: Uint8Array;
  type: AllowedImageType;
}

type FileCheck = { ok: true; file: CheckedFile } | { ok: false; response: Response };

/** Size cap and real image content (by its first bytes) for one uploaded part (FR6.4, FR6.6). */
async function checkFile(value: FormDataEntryValue | null, field: string): Promise<FileCheck> {
  if (!value || typeof value === "string") {
    return { ok: false, response: jsonError(400, "MISSING_FILE", `The "${field}" file is missing.`) };
  }
  if (value.size > MAX_UPLOAD_BYTES) {
    return { ok: false, response: jsonError(413, "FILE_TOO_LARGE", "Each file must be 4 MB or smaller.") };
  }
  const bytes = new Uint8Array(await value.arrayBuffer());
  const type = sniffImageType(bytes);
  if (!type) {
    return { ok: false, response: jsonError(415, "NOT_AN_IMAGE", "Only JPEG, PNG or WebP images can be uploaded.") };
  }
  return { ok: true, file: { bytes, type } };
}

/** Removes files written before a failure; a cleanup failure is logged, never hidden. */
async function cleanUp(storage: PhotoStorage, keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  try {
    await storage.del(keys);
  } catch (error) {
    console.error(JSON.stringify({ level: "ERROR", message: "Upload cleanup failed", keys, error: String(error) }));
  }
}

function saveFailed(): Response {
  return jsonError(500, "SAVE_FAILED", "The photo could not be saved. Please try again.");
}

async function saveMemoryPhoto(
  deps: FileRouteDeps,
  fields: Extract<z.output<typeof fieldsSchema>, { target: "memory" }>,
  form: FormData,
): Promise<Response> {
  const display = await checkFile(form.get("display"), "display");
  if (!display.ok) return display.response;
  const thumb = await checkFile(form.get("thumb"), "thumb");
  if (!thumb.ok) return thumb.response;

  const db = await deps.getDb();
  if (!(await memoryExists(db, fields.memoryId))) throw new NotFoundError("Memory");

  const storage = deps.getStorage();
  const photoId = randomUUID();
  const keys = {
    display: photoKey(fields.memoryId, photoId, "display", display.file.type),
    thumb: photoKey(fields.memoryId, photoId, "thumb", thumb.file.type),
  };
  const written: string[] = [];
  try {
    await storage.put(keys.display, display.file.bytes, display.file.type);
    written.push(keys.display);
    await storage.put(keys.thumb, thumb.file.bytes, thumb.file.type);
    written.push(keys.thumb);
  } catch (error) {
    await cleanUp(storage, written);
    logError(error, "Photo upload (storage)");
    return saveFailed();
  }

  try {
    const photo = await addPhoto(db, {
      memoryId: fields.memoryId,
      displayKey: keys.display,
      thumbKey: keys.thumb,
      width: fields.width,
      height: fields.height,
      caption: fields.caption,
      takenAt: fields.takenAt ? new Date(fields.takenAt) : null,
    });
    return Response.json({ photo: { id: photo.id, caption: photo.caption, sortOrder: photo.sortOrder } }, { status: 201 });
  } catch (error) {
    // NFR8: no half-saved photo. The files go, the client shows a retry.
    await cleanUp(storage, written);
    logError(error, "Photo upload (database)");
    return saveFailed();
  }
}

async function saveBackground(
  deps: FileRouteDeps,
  fields: Extract<z.output<typeof fieldsSchema>, { target: "background" }>,
  form: FormData,
): Promise<Response> {
  const display = await checkFile(form.get("display"), "display");
  if (!display.ok) return display.response;

  const db = await deps.getDb();
  if (!(await getChapter(db, fields.chapterId))) throw new NotFoundError("Chapter");

  const storage = deps.getStorage();
  const key = backgroundKey(fields.chapterId, randomUUID(), display.file.type);
  try {
    await storage.put(key, display.file.bytes, display.file.type);
  } catch (error) {
    logError(error, "Background upload (storage)");
    return saveFailed();
  }
  try {
    const { previousKey } = await setChapterBackground(db, fields.chapterId, key);
    if (previousKey) await cleanUp(storage, [previousKey]);
    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    await cleanUp(storage, [key]);
    logError(error, "Background upload (database)");
    return saveFailed();
  }
}

/** POST /api/upload: a resized photo (display + thumbnail) or a chapter background (FR6.4, FR8.7, NFR8). */
export function createUploadHandler(deps: FileRouteDeps) {
  return async function POST(request: NextRequest): Promise<Response> {
    try {
      if (!(await isRequestAuthenticated(request, deps.getSessionSecret()))) return unauthorized();
      const declared = Number(request.headers.get("content-length") ?? "0");
      if (declared > MAX_REQUEST_BYTES) {
        return jsonError(413, "FILE_TOO_LARGE", "Each file must be 4 MB or smaller.");
      }
      let form: FormData;
      try {
        form = await request.formData();
      } catch {
        return jsonError(400, "BAD_REQUEST", "The upload could not be read. Please try again.");
      }
      const parsed = fieldsSchema.safeParse(Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")));
      if (!parsed.success) return jsonError(400, "VALIDATION_FAILED", "The upload details are not valid.");
      return parsed.data.target === "memory"
        ? await saveMemoryPhoto(deps, parsed.data, form)
        : await saveBackground(deps, parsed.data, form);
    } catch (error) {
      return errorResponse(error, "Upload");
    }
  };
}
