import { StorageError } from "../errors";

export interface StoredObject {
  body: ReadableStream<Uint8Array>;
  contentType: string;
  size: number | null;
}

/** Where photo files live: private Vercel Blob online, a local folder offline (D3, NFR1). */
export interface PhotoStorage {
  readonly kind: "local" | "blob";
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  /** Returns null when no file exists for the key. */
  get(key: string): Promise<StoredObject | null>;
  /** Deletes the files; missing files are not an error. */
  del(keys: readonly string[]): Promise<void>;
}

const KEY_PATTERN = /^[a-z0-9][a-z0-9_-]*(\/[a-z0-9][a-z0-9_.-]*)+$/i;

/**
 * Accepts only keys we generate ourselves, such as
 * "photos/<memory-id>/<photo-id>-display.webp". Rejects path traversal ("..")
 * absolute paths, backslashes and anything else unexpected.
 */
export function assertSafeKey(key: string): void {
  const unsafe =
    typeof key !== "string" ||
    key.length === 0 ||
    key.length > 300 ||
    key.includes("..") ||
    key.includes("\\") ||
    key.includes("\0") ||
    key.startsWith("/") ||
    !KEY_PATTERN.test(key);
  if (unsafe) throw new StorageError(`Refused an unsafe storage key: ${JSON.stringify(key)}`);
}

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function extensionFor(contentType: string): string {
  const ext = EXTENSIONS[contentType];
  if (!ext) throw new StorageError(`Unsupported content type: ${contentType}`);
  return ext;
}

export function contentTypeForKey(key: string): string {
  const ext = key.slice(key.lastIndexOf(".") + 1).toLowerCase();
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  return "application/octet-stream";
}

export function photoKey(memoryId: string, photoId: string, variant: "display" | "thumb", contentType: string): string {
  return `photos/${memoryId}/${photoId}-${variant}.${extensionFor(contentType)}`;
}

export function backgroundKey(chapterId: string, fileId: string, contentType: string): string {
  return `backgrounds/${chapterId}/${fileId}.${extensionFor(contentType)}`;
}
