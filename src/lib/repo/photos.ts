import { and, asc, eq, gte, lte, sql } from "drizzle-orm";
import { chapters, memories, photos, type PhotoRow } from "../db/schema";
import type { Db } from "../db/types";
import { NotFoundError, ValidationError } from "../errors";

export interface NewPhoto {
  memoryId: string;
  displayKey: string;
  thumbKey: string;
  width: number;
  height: number;
  caption?: string;
  takenAt?: Date | null;
}

export async function getPhoto(db: Db, id: string): Promise<PhotoRow | null> {
  const rows = await db.select().from(photos).where(eq(photos.id, id));
  return rows[0] ?? null;
}

export async function memoryExists(db: Db, memoryId: string): Promise<boolean> {
  const rows = await db.select({ id: memories.id }).from(memories).where(eq(memories.id, memoryId));
  return rows.length > 0;
}

/** Adds a photo at the end of its memory's gallery (FR6.4). */
export async function addPhoto(db: Db, input: NewPhoto): Promise<PhotoRow> {
  const nextOrder = sql<number>`coalesce((select max(p.sort_order) + 1 from ${photos} p where p.memory_id = ${input.memoryId}), 0)`;
  const [row] = await db
    .insert(photos)
    .values({
      memoryId: input.memoryId,
      displayKey: input.displayKey,
      thumbKey: input.thumbKey,
      width: input.width,
      height: input.height,
      caption: input.caption ?? "",
      takenAt: input.takenAt ?? null,
      sortOrder: nextOrder,
    })
    .returning();
  return row;
}

export async function updatePhotoCaption(db: Db, id: string, caption: string): Promise<PhotoRow> {
  const [row] = await db.update(photos).set({ caption }).where(eq(photos.id, id)).returning();
  if (!row) throw new NotFoundError("Photo");
  return row;
}

/** Saves a new gallery order; the list must contain exactly the memory's photos (FR6.5, NFR8). */
export async function reorderPhotos(db: Db, memoryId: string, orderedIds: string[]): Promise<void> {
  await db.transaction(async (tx) => {
    const current = await tx.select({ id: photos.id }).from(photos).where(eq(photos.memoryId, memoryId));
    const currentIds = new Set(current.map((photo) => photo.id));
    const sameSet =
      orderedIds.length === currentIds.size &&
      new Set(orderedIds).size === orderedIds.length &&
      orderedIds.every((id) => currentIds.has(id));
    if (!sameSet) throw new ValidationError({ order: "errors.orderMismatch" });
    for (const [index, id] of orderedIds.entries()) {
      await tx
        .update(photos)
        .set({ sortOrder: index })
        .where(and(eq(photos.id, id), eq(photos.memoryId, memoryId)));
    }
  });
}

/** Chooses the memory's cover photo; it must belong to that memory (FR6.5). */
export async function setMemoryCover(db: Db, memoryId: string, photoId: string): Promise<void> {
  const photo = await getPhoto(db, photoId);
  if (!photo || photo.memoryId !== memoryId) throw new NotFoundError("Photo");
  const updated = await db
    .update(memories)
    .set({ coverPhotoId: photoId, updatedAt: sql`now()` })
    .where(eq(memories.id, memoryId))
    .returning({ id: memories.id });
  if (updated.length === 0) throw new NotFoundError("Memory");
}

/**
 * Deletes a photo row, clears any cover that pointed at it, and returns the
 * storage keys of its files so the caller can delete them (FR6.5, NFR8).
 */
export async function deletePhoto(db: Db, id: string): Promise<{ storageKeys: string[] }> {
  return db.transaction(async (tx) => {
    const [row] = await tx.delete(photos).where(eq(photos.id, id)).returning();
    if (!row) throw new NotFoundError("Photo");
    await tx.update(memories).set({ coverPhotoId: null }).where(eq(memories.coverPhotoId, id));
    await tx.update(chapters).set({ coverPhotoId: null }).where(eq(chapters.coverPhotoId, id));
    return { storageKeys: [row.displayKey, row.thumbKey] };
  });
}

export interface PhotoChoice {
  id: string;
  memoryTitle: string;
  memoryDate: string;
}

/** Photos of memories within a year range, for choosing a chapter cover (FR6.2). */
export async function listPhotosBetweenYears(db: Db, startYear: number, endYear: number): Promise<PhotoChoice[]> {
  return db
    .select({ id: photos.id, memoryTitle: memories.title, memoryDate: memories.date })
    .from(photos)
    .innerJoin(memories, eq(photos.memoryId, memories.id))
    .where(and(gte(memories.date, `${startYear}-01-01`), lte(memories.date, `${endYear}-12-31`)))
    .orderBy(asc(memories.date), asc(photos.sortOrder));
}
