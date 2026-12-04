import { DISPLAY_MAX_SIDE, THUMB_MAX_SIDE } from "@/lib/domain/validation";
import { readTakenAt, resizeImage } from "./imageResize";

export type UploadErrorKey = "errors.notImage" | "errors.fileTooLarge" | "errors.saveFailed" | "errors.unauthorized" | "errors.notFound";

export class UploadError extends Error {
  readonly messageKey: UploadErrorKey;
  constructor(messageKey: UploadErrorKey, message: string) {
    super(message);
    this.messageKey = messageKey;
  }
}

function keyForResponse(status: number, code: string | undefined): UploadErrorKey {
  if (status === 401) return "errors.unauthorized";
  if (status === 404) return "errors.notFound";
  if (code === "NOT_AN_IMAGE" || status === 415) return "errors.notImage";
  if (code === "FILE_TOO_LARGE" || status === 413) return "errors.fileTooLarge";
  return "errors.saveFailed";
}

/** POSTs a form to /api/upload with progress events; rejects with an UploadError. */
export function postUpload(form: FormData, onProgress: (fraction: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/upload");
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        onProgress(1);
        resolve();
        return;
      }
      let code: string | undefined;
      try {
        code = (JSON.parse(request.responseText) as { error?: { code?: string } }).error?.code;
      } catch {
        code = undefined;
      }
      reject(new UploadError(keyForResponse(request.status, code), `Upload failed with status ${request.status}`));
    };
    request.onerror = () => reject(new UploadError("errors.saveFailed", "Network error during upload"));
    request.send(form);
  });
}

/** Resizes one photo and uploads its display copy and thumbnail (FR6.4, D5). */
export async function uploadMemoryPhoto(memoryId: string, file: File, onProgress: (fraction: number) => void): Promise<void> {
  if (!file.type.startsWith("image/")) throw new UploadError("errors.notImage", "Not an image");
  let display;
  let thumb;
  try {
    display = await resizeImage(file, DISPLAY_MAX_SIDE);
    thumb = await resizeImage(file, THUMB_MAX_SIDE);
  } catch (error) {
    const tooLarge = error instanceof Error && error.message.includes("4 MB");
    throw new UploadError(tooLarge ? "errors.fileTooLarge" : "errors.notImage", String(error));
  }
  const taken = await readTakenAt(file);
  const form = new FormData();
  form.set("target", "memory");
  form.set("memoryId", memoryId);
  form.set("width", String(display.width));
  form.set("height", String(display.height));
  if (taken) form.set("takenAt", taken.iso);
  const ext = display.type === "image/webp" ? "webp" : "jpg";
  form.set("display", new File([display.blob], `display.${ext}`, { type: display.type }));
  form.set("thumb", new File([thumb.blob], `thumb.${ext}`, { type: thumb.type }));
  await postUpload(form, onProgress);
}

/** Resizes and uploads a chapter background picture (FR8.7). */
export async function uploadChapterBackground(chapterId: string, file: File): Promise<void> {
  if (!file.type.startsWith("image/")) throw new UploadError("errors.notImage", "Not an image");
  let display;
  try {
    display = await resizeImage(file, DISPLAY_MAX_SIDE);
  } catch (error) {
    throw new UploadError("errors.notImage", String(error));
  }
  const form = new FormData();
  form.set("target", "background");
  form.set("chapterId", chapterId);
  form.set("display", new File([display.blob], `background.${display.type === "image/webp" ? "webp" : "jpg"}`, { type: display.type }));
  await postUpload(form, () => undefined);
}
