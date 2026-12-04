import { del, get, put } from "@vercel/blob";
import { StorageError } from "../errors";
import { assertSafeKey, type PhotoStorage, type StoredObject } from "./types";

/**
 * Stores photos in a *private* Vercel Blob store (D3, NFR1): files have no
 * public URL and are only streamed through the signed-in photo routes.
 */
export function createBlobStorage(token: string): PhotoStorage {
  return {
    kind: "blob",

    async put(key, bytes, contentType) {
      assertSafeKey(key);
      try {
        await put(key, Buffer.from(bytes), {
          access: "private",
          contentType,
          addRandomSuffix: false,
          allowOverwrite: false,
          token,
        });
      } catch (error) {
        throw new StorageError(`Could not upload "${key}" to the photo store.`, error);
      }
    },

    async get(key): Promise<StoredObject | null> {
      assertSafeKey(key);
      try {
        const result = await get(key, { access: "private", token });
        if (!result || result.statusCode !== 200) return null;
        return { body: result.stream, contentType: result.blob.contentType, size: result.blob.size };
      } catch (error) {
        throw new StorageError(`Could not read "${key}" from the photo store.`, error);
      }
    },

    async del(keys) {
      if (keys.length === 0) return;
      keys.forEach(assertSafeKey);
      try {
        await del([...keys], { token });
      } catch (error) {
        throw new StorageError(`Could not delete ${keys.length} file(s) from the photo store.`, error);
      }
    },
  };
}
