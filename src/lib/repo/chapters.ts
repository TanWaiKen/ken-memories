import { asc, eq, sql } from "drizzle-orm";
import { chapters, type ChapterRow } from "../db/schema";
import type { Db } from "../db/types";
import { findOverlap } from "../domain/chapters";
import type { ChapterInput } from "../domain/validation";
import { ChapterOverlapError, NotFoundError } from "../errors";

export async function listChapters(db: Db): Promise<ChapterRow[]> {
  return db.select().from(chapters).orderBy(asc(chapters.startYear), asc(chapters.title));
}

export async function getChapter(db: Db, id: string): Promise<ChapterRow | null> {
  const rows = await db.select().from(chapters).where(eq(chapters.id, id));
  return rows[0] ?? null;
}

/** Creates a chapter; refuses one whose years overlap another (FR6.2). */
export async function createChapter(db: Db, input: ChapterInput): Promise<ChapterRow> {
  return db.transaction(async (tx) => {
    const existing = await listChapters(tx);
    const overlap = findOverlap(input, existing);
    if (overlap) throw new ChapterOverlapError(overlap.title);
    const [row] = await tx.insert(chapters).values(input).returning();
    return row;
  });
}

/** Renames, re-dates, recolours or re-themes a chapter (FR6.2, FR8.7). */
export async function updateChapter(db: Db, id: string, input: ChapterInput): Promise<ChapterRow> {
  return db.transaction(async (tx) => {
    const existing = await listChapters(tx);
    if (!existing.some((chapter) => chapter.id === id)) throw new NotFoundError("Chapter");
    const overlap = findOverlap({ ...input, id }, existing);
    if (overlap) throw new ChapterOverlapError(overlap.title);
    const [row] = await tx
      .update(chapters)
      .set({ ...input, updatedAt: sql`now()` })
      .where(eq(chapters.id, id))
      .returning();
    return row;
  });
}

/** Deletes a chapter and returns the storage keys of files that must be removed. */
export async function deleteChapter(db: Db, id: string): Promise<{ storageKeys: string[] }> {
  const [row] = await db.delete(chapters).where(eq(chapters.id, id)).returning();
  if (!row) throw new NotFoundError("Chapter");
  return { storageKeys: row.backgroundPhotoKey ? [row.backgroundPhotoKey] : [] };
}

/**
 * Sets (or clears) a chapter's uploaded background picture and returns the
 * previous key so the caller can delete the old file after the change is saved.
 */
export async function setChapterBackground(
  db: Db,
  id: string,
  key: string | null,
): Promise<{ previousKey: string | null }> {
  return db.transaction(async (tx) => {
    const current = await getChapter(tx, id);
    if (!current) throw new NotFoundError("Chapter");
    await tx
      .update(chapters)
      .set({ backgroundPhotoKey: key, updatedAt: sql`now()` })
      .where(eq(chapters.id, id));
    return { previousKey: current.backgroundPhotoKey };
  });
}
