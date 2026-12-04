import { createReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { StorageError } from "../errors";
import { assertSafeKey, contentTypeForKey, type PhotoStorage, type StoredObject } from "./types";

function isMissing(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "ENOENT";
}

/**
 * Stores photos as files under a local folder (default `.data/uploads/`,
 * git-ignored, NFR1). Every key is checked twice: by pattern, and by making
 * sure the resolved path stays inside the folder.
 */
export function createLocalStorage(rootDir: string): PhotoStorage {
  const root = path.resolve(rootDir);

  function resolveKey(key: string): string {
    assertSafeKey(key);
    const full = path.resolve(root, key);
    const relative = path.relative(root, full);
    if (relative.startsWith("..") || path.isAbsolute(relative)) {
      throw new StorageError(`Refused a storage key outside the uploads folder: ${JSON.stringify(key)}`);
    }
    return full;
  }

  return {
    kind: "local",

    async put(key, bytes) {
      const full = resolveKey(key);
      try {
        await mkdir(path.dirname(full), { recursive: true });
        await writeFile(full, bytes);
      } catch (error) {
        throw new StorageError(`Could not save the file "${key}".`, error);
      }
    },

    async get(key): Promise<StoredObject | null> {
      const full = resolveKey(key);
      try {
        const info = await stat(full);
        const body = Readable.toWeb(createReadStream(full)) as unknown as ReadableStream<Uint8Array>;
        return { body, contentType: contentTypeForKey(key), size: info.size };
      } catch (error) {
        if (isMissing(error)) return null;
        throw new StorageError(`Could not read the file "${key}".`, error);
      }
    },

    async del(keys) {
      const failures: string[] = [];
      for (const key of keys) {
        const full = resolveKey(key);
        try {
          await rm(full, { force: true });
        } catch (error) {
          console.error(JSON.stringify({ level: "ERROR", message: "Could not delete file", key, error: String(error) }));
          failures.push(key);
        }
      }
      if (failures.length > 0) throw new StorageError(`Could not delete: ${failures.join(", ")}`);
    },
  };
}
