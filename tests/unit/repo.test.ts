import { sql } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { memories } from "@/lib/db/schema";
import { seedIfEmpty } from "@/lib/db/seed";
import { ChapterOverlapError, NotFoundError, ValidationError } from "@/lib/errors";
import { createChapter, listChapters, updateChapter } from "@/lib/repo/chapters";
import {
  createMemory,
  deleteMemory,
  getMemory,
  listMemories,
  listPeople,
  listPlaces,
  updateMemory,
} from "@/lib/repo/memories";
import { addPhoto, deletePhoto, reorderPhotos, setMemoryCover } from "@/lib/repo/photos";
import { getProfile, updateCharacterLook } from "@/lib/repo/profile";
import { createTestDb, memoryInput, type TestDb } from "../helpers";

let t: TestDb;

beforeEach(async () => {
  t = await createTestDb();
  await seedIfEmpty(t.db, new Date("2026-11-30T00:00:00Z"));
});

afterEach(async () => {
  await t.close();
});

async function addTestPhoto(memoryId: string, name: string) {
  return addPhoto(t.db, {
    memoryId,
    displayKey: `photos/${memoryId}/${name}-display.webp`,
    thumbKey: `photos/${memoryId}/${name}-thumb.webp`,
    width: 800,
    height: 600,
  });
}

describe("memories (FR6.3)", () => {
  it("creates, edits and deletes a memory", async () => {
    const created = await createMemory(t.db, memoryInput({ title: "First day of school", date: "2011-09-01" }));
    expect(created.id).toBeTruthy();

    const edited = await updateMemory(t.db, created.id, memoryInput({ title: "First day at primary", date: "2011-09-01" }));
    expect(edited.title).toBe("First day at primary");

    await deleteMemory(t.db, created.id);
    expect(await getMemory(t.db, created.id)).toBeNull();
  });

  it("refuses to edit or delete a memory that does not exist", async () => {
    const missing = "00000000-0000-4000-8000-000000000000";
    await expect(updateMemory(t.db, missing, memoryInput())).rejects.toBeInstanceOf(NotFoundError);
    await expect(deleteMemory(t.db, missing)).rejects.toBeInstanceOf(NotFoundError);
  });

  it("lists memories in date order and filters by year", async () => {
    await createMemory(t.db, memoryInput({ title: "Later", date: "2015-03-02" }));
    await createMemory(t.db, memoryInput({ title: "Earlier", date: "2009-07-20" }));
    await createMemory(t.db, memoryInput({ title: "Same year", date: "2015-01-10" }));

    expect((await listMemories(t.db)).map((m) => m.title)).toEqual(["Earlier", "Same year", "Later"]);
    expect((await listMemories(t.db, { year: 2015 })).map((m) => m.title)).toEqual(["Same year", "Later"]);
  });
});

describe("chapters (FR6.2, FR8.7)", () => {
  it("refuses a chapter whose years overlap another", async () => {
    await expect(
      createChapter(t.db, { title: "Gap year", startYear: 2021, endYear: 2022, color: "#123456", theme: "nature", coverPhotoId: null }),
    ).rejects.toBeInstanceOf(ChapterOverlapError);
  });

  it("allows re-dating a chapter within its own years and saves its theme", async () => {
    const [early] = await listChapters(t.db);
    const updated = await updateChapter(t.db, early.id, {
      title: "Baby days",
      startYear: 2004,
      endYear: 2009,
      color: "#ffaa00",
      theme: "nature",
      coverPhotoId: null,
    });
    expect(updated).toMatchObject({ title: "Baby days", endYear: 2009, theme: "nature" });
    const reread = (await listChapters(t.db)).find((c) => c.id === early.id);
    expect(reread?.theme).toBe("nature");
  });

  it("saves the character look and reads it back (FR8.7)", async () => {
    const look = { hairStyle: "curly" as const, hairColor: "#aa3300", skinTone: "#e0b090", outfitColor: "#2a9d8f" };
    await updateCharacterLook(t.db, look);
    expect((await getProfile(t.db)).characterLook).toEqual(look);
  });
});

describe("places and people (FR4.1, FR4.2, FR6.7)", () => {
  it("lists distinct places and people with memory counts", async () => {
    await createMemory(t.db, memoryInput({ place: "Penang", people: ["Mum", "Dad"] }));
    await createMemory(t.db, memoryInput({ place: "Penang", people: ["Mum"] }));
    await createMemory(t.db, memoryInput({ place: "Kuala Lumpur", people: [] }));
    await createMemory(t.db, memoryInput({ place: null, people: ["Grandma"] }));

    expect(await listPlaces(t.db)).toEqual([
      { name: "Kuala Lumpur", count: 1 },
      { name: "Penang", count: 2 },
    ]);
    expect(await listPeople(t.db)).toEqual([
      { name: "Dad", count: 1 },
      { name: "Grandma", count: 1 },
      { name: "Mum", count: 2 },
    ]);
    expect((await listMemories(t.db, { person: "Mum" })).length).toBe(2);
    expect((await listMemories(t.db, { place: "Penang" })).length).toBe(2);
  });
});

describe("photos (FR6.5)", () => {
  it("reorders photos, sets the cover and returns storage keys on delete", async () => {
    const memory = await createMemory(t.db, memoryInput());
    const a = await addTestPhoto(memory.id, "a");
    const b = await addTestPhoto(memory.id, "b");
    const c = await addTestPhoto(memory.id, "c");

    await reorderPhotos(t.db, memory.id, [c.id, a.id, b.id]);
    expect((await getMemory(t.db, memory.id))?.photos.map((p) => p.id)).toEqual([c.id, a.id, b.id]);

    // Without a chosen cover, the first photo is the cover.
    expect((await getMemory(t.db, memory.id))?.effectiveCoverPhotoId).toBe(c.id);
    await setMemoryCover(t.db, memory.id, b.id);
    expect((await listMemories(t.db))[0].coverPhotoId).toBe(b.id);

    const { storageKeys } = await deletePhoto(t.db, b.id);
    expect(storageKeys).toEqual([b.displayKey, b.thumbKey]);
    expect((await getMemory(t.db, memory.id))?.coverPhotoId).toBeNull();
  });

  it("returns every file key when a memory with photos is deleted", async () => {
    const memory = await createMemory(t.db, memoryInput());
    const a = await addTestPhoto(memory.id, "a");
    const { storageKeys } = await deleteMemory(t.db, memory.id);
    expect(storageKeys).toEqual([a.displayKey, a.thumbKey]);
  });

  it("refuses an order that does not list exactly the memory's photos", async () => {
    const memory = await createMemory(t.db, memoryInput());
    const a = await addTestPhoto(memory.id, "a");
    await addTestPhoto(memory.id, "b");
    await expect(reorderPhotos(t.db, memory.id, [a.id])).rejects.toBeInstanceOf(ValidationError);
  });
});

describe("transactions (NFR8)", () => {
  it("rolls back every write when one insert in the transaction fails", async () => {
    const tooLong = "x".repeat(200); // the title column holds at most 120 characters
    await expect(
      t.db.transaction(async (tx) => {
        await createMemory(tx, memoryInput({ title: "Saved first" }));
        await createMemory(tx, memoryInput({ title: tooLong }));
      }),
    ).rejects.toThrow();

    const [{ count }] = await t.db.select({ count: sql<number>`count(*)::int` }).from(memories);
    expect(count).toBe(0);
  });

  it("leaves the gallery order unchanged when a reorder is refused", async () => {
    const memory = await createMemory(t.db, memoryInput());
    const a = await addTestPhoto(memory.id, "a");
    const b = await addTestPhoto(memory.id, "b");
    await expect(reorderPhotos(t.db, memory.id, [b.id, a.id, b.id])).rejects.toThrow();
    expect((await getMemory(t.db, memory.id))?.photos.map((p) => p.id)).toEqual([a.id, b.id]);
  });
});
