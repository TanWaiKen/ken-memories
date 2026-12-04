import { and, asc, eq, gte, inArray, isNotNull, lte, sql, type SQL } from "drizzle-orm";
import { chapters, memories, photos, type MemoryRow, type PhotoRow } from "../db/schema";
import type { Db } from "../db/types";
import type { MemoryInput } from "../domain/validation";
import { NotFoundError } from "../errors";

export interface MemoryFilter {
  year?: number;
  place?: string;
  person?: string;
}

/** A memory as lists, the story and explore spaces need it (thumbnail cover only). */
export interface MemorySummary {
  id: string;
  title: string;
  date: string;
  datePrecision: MemoryRow["datePrecision"];
  place: string | null;
  people: string[];
  tags: string[];
  /** Chosen cover, else the first photo, else null (FR8.4). */
  coverPhotoId: string | null;
  photoCount: number;
}

export interface MemoryDetail extends MemoryRow {
  photos: PhotoRow[];
  effectiveCoverPhotoId: string | null;
}

export interface NameCount {
  name: string;
  count: number;
}

const firstPhotoId = sql<string | null>`(
  select p.id from ${photos} p
  where p.memory_id = ${memories.id}
  order by p.sort_order asc, p.created_at asc
  limit 1
)`;

const photoCount = sql<number>`(select count(*)::int from ${photos} p where p.memory_id = ${memories.id})`;

function filterConditions(filter: MemoryFilter): SQL[] {
  const conditions: SQL[] = [];
  if (filter.year !== undefined) {
    conditions.push(gte(memories.date, `${filter.year}-01-01`), lte(memories.date, `${filter.year}-12-31`));
  }
  if (filter.place !== undefined) conditions.push(eq(memories.place, filter.place));
  if (filter.person !== undefined) conditions.push(sql`${filter.person} = any(${memories.people})`);
  return conditions;
}

/** Memories in date order, optionally filtered by year, place or person (FR3, FR4). */
export async function listMemories(db: Db, filter: MemoryFilter = {}): Promise<MemorySummary[]> {
  const conditions = filterConditions(filter);
  const rows = await db
    .select({
      id: memories.id,
      title: memories.title,
      date: memories.date,
      datePrecision: memories.datePrecision,
      place: memories.place,
      people: memories.people,
      tags: memories.tags,
      coverPhotoId: sql<string | null>`coalesce(${memories.coverPhotoId}, ${firstPhotoId})`,
      photoCount,
    })
    .from(memories)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(memories.date), asc(memories.createdAt));
  return rows.map((row) => ({ ...row, photoCount: Number(row.photoCount) }));
}

/** One memory with its photos in display order (FR5). */
export async function getMemory(db: Db, id: string): Promise<MemoryDetail | null> {
  const rows = await db.select().from(memories).where(eq(memories.id, id));
  const memory = rows[0];
  if (!memory) return null;
  const memoryPhotos = await db
    .select()
    .from(photos)
    .where(eq(photos.memoryId, id))
    .orderBy(asc(photos.sortOrder), asc(photos.createdAt));
  const effectiveCoverPhotoId = memory.coverPhotoId ?? memoryPhotos[0]?.id ?? null;
  return { ...memory, photos: memoryPhotos, effectiveCoverPhotoId };
}

export async function createMemory(db: Db, input: MemoryInput): Promise<MemoryRow> {
  const [row] = await db.insert(memories).values(input).returning();
  return row;
}

export async function updateMemory(db: Db, id: string, input: MemoryInput): Promise<MemoryRow> {
  const [row] = await db
    .update(memories)
    .set({ ...input, updatedAt: sql`now()` })
    .where(eq(memories.id, id))
    .returning();
  if (!row) throw new NotFoundError("Memory");
  return row;
}

/**
 * Deletes a memory and its photo rows in one transaction and returns every
 * storage key the caller must delete afterwards (FR6.5, NFR8).
 */
export async function deleteMemory(db: Db, id: string): Promise<{ storageKeys: string[] }> {
  return db.transaction(async (tx) => {
    const memoryPhotos = await tx
      .select({ id: photos.id, displayKey: photos.displayKey, thumbKey: photos.thumbKey })
      .from(photos)
      .where(eq(photos.memoryId, id));
    const [deleted] = await tx.delete(memories).where(eq(memories.id, id)).returning({ id: memories.id });
    if (!deleted) throw new NotFoundError("Memory");
    const photoIds = memoryPhotos.map((photo) => photo.id);
    if (photoIds.length > 0) {
      await tx.update(chapters).set({ coverPhotoId: null }).where(inArray(chapters.coverPhotoId, photoIds));
    }
    return { storageKeys: memoryPhotos.flatMap((photo) => [photo.displayKey, photo.thumbKey]) };
  });
}

function countNames(names: Iterable<string>): NameCount[] {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Every place used by a memory, with its memory count (FR4.1, FR6.7). */
export async function listPlaces(db: Db): Promise<NameCount[]> {
  const rows = await db.select({ place: memories.place }).from(memories).where(isNotNull(memories.place));
  return countNames(rows.map((row) => row.place as string));
}

/** Every person named in a memory, with their memory count (FR4.2, FR6.7). */
export async function listPeople(db: Db): Promise<NameCount[]> {
  const rows = await db.select({ people: memories.people }).from(memories);
  return countNames(rows.flatMap((row) => row.people));
}

/** Every tag used, for suggestions in the Studio. */
export async function listTags(db: Db): Promise<NameCount[]> {
  const rows = await db.select({ tags: memories.tags }).from(memories);
  return countNames(rows.flatMap((row) => row.tags));
}
