import path from "node:path";
import { createBlobStorage } from "./blob";
import { createLocalStorage } from "./local";
import type { PhotoStorage } from "./types";

export * from "./types";

declare global {
  var __klmStorage: PhotoStorage | undefined;
}

/** Folder for photos when no Blob token is configured (git-ignored, NFR1). */
export function localUploadsDir(): string {
  return path.join(process.cwd(), ".data", "uploads");
}

/** Private Vercel Blob when BLOB_READ_WRITE_TOKEN is set, else the local folder. */
export function getStorage(): PhotoStorage {
  if (!globalThis.__klmStorage) {
    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    globalThis.__klmStorage = token ? createBlobStorage(token) : createLocalStorage(localUploadsDir());
  }
  return globalThis.__klmStorage;
}

/**
 * Deletes files after the database change that orphaned them has been saved.
 * A failure here leaves an unreferenced file behind but never loses data, so
 * it is logged rather than shown to Ken as an error.
 */
export async function deleteFilesQuietly(storage: PhotoStorage, keys: readonly string[]): Promise<void> {
  if (keys.length === 0) return;
  try {
    await storage.del(keys);
  } catch (error) {
    console.error(
      JSON.stringify({ level: "ERROR", message: "Orphaned photo files could not be deleted", keys, error: String(error) }),
    );
  }
}
