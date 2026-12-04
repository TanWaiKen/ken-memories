import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { StorageError } from "@/lib/errors";
import { createLocalStorage } from "@/lib/storage/local";
import { assertSafeKey, photoKey } from "@/lib/storage/types";

const root = path.join(process.cwd(), ".data", `test-uploads-${randomUUID()}`);
const storage = createLocalStorage(root);

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

async function readAll(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

describe("local photo storage", () => {
  it("round-trips put, get and del", async () => {
    const key = photoKey(randomUUID(), randomUUID(), "display", "image/webp");
    const bytes = new Uint8Array([1, 2, 3, 4, 5]);

    await storage.put(key, bytes, "image/webp");
    const stored = await storage.get(key);
    expect(stored?.contentType).toBe("image/webp");
    expect(stored?.size).toBe(5);
    expect(await readAll(stored!.body)).toEqual(bytes);

    await storage.del([key]);
    expect(await storage.get(key)).toBeNull();
  });

  it("returns null for a missing file and ignores deleting one", async () => {
    const key = photoKey(randomUUID(), randomUUID(), "thumb", "image/jpeg");
    expect(await storage.get(key)).toBeNull();
    await expect(storage.del([key])).resolves.toBeUndefined();
  });

  it("rejects keys that try to leave the uploads folder", async () => {
    await expect(storage.put("photos/../../secret.txt", new Uint8Array([1]), "image/webp")).rejects.toBeInstanceOf(
      StorageError,
    );
    await expect(storage.get("../outside.webp")).rejects.toBeInstanceOf(StorageError);
    expect(() => assertSafeKey("/etc/passwd")).toThrow(StorageError);
    expect(() => assertSafeKey("photos\\..\\x.webp")).toThrow(StorageError);
  });
});
