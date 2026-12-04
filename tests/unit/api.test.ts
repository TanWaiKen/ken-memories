import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { handleLogin } from "@/lib/api/loginHandler";
import { createPhotoHandler, PHOTO_CACHE_CONTROL, type FileRouteDeps } from "@/lib/api/photoRoute";
import { createUploadHandler } from "@/lib/api/uploadRoute";
import { hashPassword } from "@/lib/auth/password";
import { createSessionToken, SESSION_COOKIE, type SessionCookie } from "@/lib/auth/session";
import { MAX_UPLOAD_BYTES } from "@/lib/domain/validation";
import { createMemory, getMemory } from "@/lib/repo/memories";
import { addPhoto } from "@/lib/repo/photos";
import type { PhotoStorage } from "@/lib/storage/types";
import { createTestDb, memoryInput, type TestDb } from "../helpers";

const secret = randomBytes(32).toString("hex");
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70]);
const WEBP = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");

/** In-memory photo store that records what was written and deleted. */
function memoryStorage(): PhotoStorage & { files: Map<string, Uint8Array>; deleted: string[] } {
  const files = new Map<string, Uint8Array>();
  const deleted: string[] = [];
  return {
    kind: "local",
    files,
    deleted,
    async put(key, bytes) {
      files.set(key, bytes);
    },
    async get(key) {
      const bytes = files.get(key);
      if (!bytes) return null;
      return { body: new Response(bytes.slice()).body!, contentType: "image/webp", size: bytes.length };
    },
    async del(keys) {
      for (const key of keys) {
        files.delete(key);
        deleted.push(key);
      }
    },
  };
}

let t: TestDb;
let storage: ReturnType<typeof memoryStorage>;
let deps: FileRouteDeps;
let sessionCookieHeader: string;

beforeAll(async () => {
  t = await createTestDb();
  sessionCookieHeader = `${SESSION_COOKIE}=${await createSessionToken(secret)}`;
});

afterAll(async () => {
  await t.close();
});

beforeEach(() => {
  storage = memoryStorage();
  deps = { getDb: async () => t.db, getStorage: () => storage, getSessionSecret: () => secret };
});

function photoRequest(id: string, variant: string, signedIn: boolean) {
  const request = new NextRequest(`http://localhost/api/photos/${id}/${variant}`, {
    headers: signedIn ? { cookie: sessionCookieHeader } : {},
  });
  return createPhotoHandler(deps)(request, { params: Promise.resolve({ id, variant }) });
}

function uploadRequest(form: FormData, signedIn = true) {
  const request = new NextRequest("http://localhost/api/upload", {
    method: "POST",
    body: form,
    headers: signedIn ? { cookie: sessionCookieHeader } : {},
  });
  return createUploadHandler(deps)(request);
}

function photoForm(memoryId: string, display: File, thumb: File = new File([WEBP], "t.webp", { type: "image/webp" })) {
  const form = new FormData();
  form.set("target", "memory");
  form.set("memoryId", memoryId);
  form.set("width", "2048");
  form.set("height", "1536");
  form.set("display", display);
  form.set("thumb", thumb);
  return form;
}

describe("GET /api/photos/[id]/[variant] (FR1.2, NFR1, NFR3)", () => {
  it("returns 401 without a session", async () => {
    const response = await photoRequest("00000000-0000-4000-8000-000000000000", "thumb", false);
    expect(response.status).toBe(401);
  });

  it("streams the photo with a private one-day cache for a signed-in viewer", async () => {
    const memory = await createMemory(t.db, memoryInput());
    const photo = await addPhoto(t.db, {
      memoryId: memory.id,
      displayKey: `photos/${memory.id}/p-display.webp`,
      thumbKey: `photos/${memory.id}/p-thumb.webp`,
      width: 10,
      height: 10,
    });
    storage.files.set(photo.thumbKey, WEBP);

    const response = await photoRequest(photo.id, "thumb", true);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe(PHOTO_CACHE_CONTROL);
    expect(PHOTO_CACHE_CONTROL).toBe("private, max-age=86400");
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(WEBP);
  });

  it("returns 404 for an unknown photo or variant", async () => {
    expect((await photoRequest("00000000-0000-4000-8000-000000000000", "thumb", true)).status).toBe(404);
    expect((await photoRequest("not-an-id", "thumb", true)).status).toBe(404);
    expect((await photoRequest("00000000-0000-4000-8000-000000000000", "original", true)).status).toBe(404);
  });
});

describe("POST /api/upload (FR6.4, FR6.6, NFR8)", () => {
  it("returns 401 without a session", async () => {
    const memory = await createMemory(t.db, memoryInput());
    const response = await uploadRequest(photoForm(memory.id, new File([JPEG], "a.jpg", { type: "image/jpeg" })), false);
    expect(response.status).toBe(401);
  });

  it("saves the files and the photo row", async () => {
    const memory = await createMemory(t.db, memoryInput());
    const response = await uploadRequest(photoForm(memory.id, new File([JPEG], "a.jpg", { type: "image/jpeg" })));
    expect(response.status).toBe(201);
    const saved = await getMemory(t.db, memory.id);
    expect(saved?.photos).toHaveLength(1);
    expect(storage.files.has(saved!.photos[0].displayKey)).toBe(true);
    expect(saved!.photos[0].displayKey.endsWith(".jpg")).toBe(true);
  });

  it("rejects a file that is not an image, whatever its declared type", async () => {
    const memory = await createMemory(t.db, memoryInput());
    const fake = new File([new TextEncoder().encode("%PDF-1.7 hello")], "doc.jpg", { type: "image/jpeg" });
    const response = await uploadRequest(photoForm(memory.id, fake));
    expect(response.status).toBe(415);
    expect((await response.json()).error.code).toBe("NOT_AN_IMAGE");
    expect(storage.files.size).toBe(0);
  });

  it("rejects a file larger than 4 MB", async () => {
    const memory = await createMemory(t.db, memoryInput());
    const big = new Uint8Array(MAX_UPLOAD_BYTES + 1);
    big.set(JPEG);
    const response = await uploadRequest(photoForm(memory.id, new File([big], "big.jpg", { type: "image/jpeg" })));
    expect(response.status).toBe(413);
    expect(storage.files.size).toBe(0);
  });

  it("deletes the stored files and asks for a retry when the database insert fails", async () => {
    const memory = await createMemory(t.db, memoryInput());
    await t.client.exec("alter table photos rename to photos_unavailable");
    try {
      const response = await uploadRequest(photoForm(memory.id, new File([JPEG], "a.jpg", { type: "image/jpeg" })));
      expect(response.status).toBe(500);
      expect((await response.json()).error.code).toBe("SAVE_FAILED");
      expect(storage.files.size).toBe(0);
      expect(storage.deleted).toHaveLength(2);
    } finally {
      await t.client.exec("alter table photos_unavailable rename to photos");
    }
  });
});

describe("sign-in form (FR1.1, FR1.3)", () => {
  const password = "a long owner password";
  let hash: string;
  const setCookies: SessionCookie[] = [];

  beforeAll(async () => {
    hash = await hashPassword(password, 4);
  });

  function login(value: string, ip: string, minute: number) {
    const form = new FormData();
    form.set("password", value);
    return handleLogin(
      {
        getDb: async () => t.db,
        getPasswordHash: () => hash,
        getSessionSecret: () => secret,
        setCookie: (cookie) => {
          setCookies.push(cookie);
        },
        secureCookies: true,
        now: new Date(Date.UTC(2026, 0, 1, 12, minute)),
      },
      form,
      new Headers({ "x-forwarded-for": `${ip}, 10.0.0.1` }),
    );
  }

  it("sets a session cookie for the right password and none for a wrong one", async () => {
    expect(await login("wrong", "198.51.100.1", 0)).toEqual({ status: "error", messageKey: "login.invalid" });
    expect(setCookies).toHaveLength(0);
    expect(await login(password, "198.51.100.1", 1)).toEqual({ status: "success" });
    expect(setCookies[0]).toMatchObject({ name: SESSION_COOKIE, httpOnly: true, secure: true });
  });

  it("blocks after 5 failures from the same address", async () => {
    for (let i = 0; i < 5; i += 1) await login("wrong", "203.0.113.9", i);
    const blocked = await login(password, "203.0.113.9", 6);
    expect(blocked).toMatchObject({ status: "error", messageKey: "login.blocked" });
    expect(blocked.status === "error" && blocked.vars?.minutes).toBe(13);
  });
});
