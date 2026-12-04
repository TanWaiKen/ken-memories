import { eq, sql } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { chapters, memories, photos, profile } from "@/lib/db/schema";
import { seedIfEmpty } from "@/lib/db/seed";
import { createTestDb, type TestDb } from "../helpers";

describe("database migrations and seed (NFR6)", () => {
  let t: TestDb;

  beforeEach(async () => {
    t = await createTestDb();
  });

  afterEach(async () => {
    await t.close();
  });

  it("applies migrations on a fresh in-memory PGlite with no environment", async () => {
    const result = await t.client.query<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema = 'public' order by table_name",
    );
    const names = result.rows.map((row) => row.table_name);
    expect(names).toEqual(
      expect.arrayContaining(["chapters", "login_attempts", "memories", "photos", "profile"]),
    );
  });

  it("seeds one profile and five non-overlapping starting chapters", async () => {
    const created = await seedIfEmpty(t.db, new Date("2026-11-30T00:00:00Z"));
    expect(created).toBe(true);

    const profiles = await t.db.select().from(profile);
    expect(profiles).toHaveLength(1);
    expect(profiles[0]).toMatchObject({ displayName: "Ken", birthDate: "2004-01-01" });

    const rows = await t.db.select().from(chapters).orderBy(chapters.startYear);
    expect(rows.map((c) => c.title)).toEqual([
      "Early years",
      "Primary school",
      "Secondary school",
      "College & university",
      "Working life",
    ]);
    for (let i = 1; i < rows.length; i += 1) {
      expect(rows[i].startYear).toBeGreaterThan(rows[i - 1].endYear);
    }
    expect(rows[4]).toMatchObject({ startYear: 2026, endYear: 2026, theme: "city" });
  });

  it("is idempotent: running the seed twice adds nothing", async () => {
    await seedIfEmpty(t.db);
    const second = await seedIfEmpty(t.db);
    expect(second).toBe(false);

    const [{ count }] = await t.db.select({ count: sql<number>`count(*)::int` }).from(chapters);
    expect(count).toBe(5);
    const profiles = await t.db.select().from(profile);
    expect(profiles).toHaveLength(1);
  });

  it("deletes a memory's photo rows when the memory is deleted", async () => {
    const [memory] = await t.db
      .insert(memories)
      .values({ title: "First bike", date: "2010-05-01", datePrecision: "month" })
      .returning();
    await t.db.insert(photos).values([
      { memoryId: memory.id, displayKey: "photos/a.webp", thumbKey: "photos/a-t.webp", width: 10, height: 10 },
      { memoryId: memory.id, displayKey: "photos/b.webp", thumbKey: "photos/b-t.webp", width: 10, height: 10 },
    ]);

    await t.db.delete(memories).where(eq(memories.id, memory.id));

    const remaining = await t.db.select().from(photos).where(eq(photos.memoryId, memory.id));
    expect(remaining).toHaveLength(0);
  });
});
