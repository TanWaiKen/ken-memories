"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/actions/result";
import { runAction } from "@/lib/actions/run";
import type { Db } from "@/lib/db/types";
import { todayIso } from "@/lib/domain/dates";
import {
  captionSchema,
  chapterSchema,
  idSchema,
  lookSchema,
  memorySchema,
  parseWith,
  profileSchema,
} from "@/lib/domain/validation";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { createChapter, deleteChapter, setChapterBackground, updateChapter } from "@/lib/repo/chapters";
import { createMemory, deleteMemory, updateMemory } from "@/lib/repo/memories";
import { deletePhoto, reorderPhotos, setMemoryCover, updatePhotoCaption } from "@/lib/repo/photos";
import { getProfile, updateCharacterLook, updateProfile } from "@/lib/repo/profile";
import { deleteFilesQuietly, getStorage } from "@/lib/storage";

/*
 * Studio server actions (FR6, FR8.7). Each one runs through runAction, which
 * verifies the session before anything else, validates input with zod, and
 * saves multi-row changes in a transaction (NFR8). Stored files are deleted
 * only after the database change that orphaned them has been saved.
 */

function parsed<T>(result: { ok: true; value: T } | { ok: false; errors: Record<string, string> }): T {
  if (!result.ok) throw new ValidationError(result.errors);
  return result.value;
}

function parseId(value: unknown): string {
  const result = idSchema.safeParse(value);
  if (!result.success) throw new NotFoundError("Item");
  return result.data;
}

async function memoryBounds(db: Db) {
  const profile = await getProfile(db);
  return { birthDate: profile.birthDate, today: todayIso() };
}

export async function saveProfileAction(input: unknown): Promise<ActionResult> {
  return runAction("saveProfile", async (db) => {
    await updateProfile(db, parsed(parseWith(profileSchema(todayIso()), input)));
    return undefined;
  });
}

export async function saveLookAction(input: unknown): Promise<ActionResult> {
  return runAction("saveLook", async (db) => {
    await updateCharacterLook(db, parsed(parseWith(lookSchema, input)));
    return undefined;
  });
}

export async function createChapterAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  return runAction("createChapter", async (db) => {
    const chapter = await createChapter(db, parsed(parseWith(chapterSchema, input)));
    return { id: chapter.id };
  });
}

export async function updateChapterAction(id: unknown, input: unknown): Promise<ActionResult> {
  return runAction("updateChapter", async (db) => {
    await updateChapter(db, parseId(id), parsed(parseWith(chapterSchema, input)));
    return undefined;
  });
}

export async function deleteChapterAction(id: unknown): Promise<ActionResult> {
  return runAction("deleteChapter", async (db) => {
    const { storageKeys } = await deleteChapter(db, parseId(id));
    await deleteFilesQuietly(getStorage(), storageKeys);
    return undefined;
  });
}

export async function removeChapterBackgroundAction(id: unknown): Promise<ActionResult> {
  return runAction("removeChapterBackground", async (db) => {
    const { previousKey } = await setChapterBackground(db, parseId(id), null);
    if (previousKey) await deleteFilesQuietly(getStorage(), [previousKey]);
    return undefined;
  });
}

export async function createMemoryAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  return runAction("createMemory", async (db) => {
    const value = parsed(parseWith(memorySchema(await memoryBounds(db)), input));
    const memory = await createMemory(db, value);
    return { id: memory.id };
  });
}

export async function updateMemoryAction(id: unknown, input: unknown): Promise<ActionResult> {
  return runAction("updateMemory", async (db) => {
    const value = parsed(parseWith(memorySchema(await memoryBounds(db)), input));
    await updateMemory(db, parseId(id), value);
    return undefined;
  });
}

export async function deleteMemoryAction(id: unknown): Promise<ActionResult> {
  return runAction("deleteMemory", async (db) => {
    const { storageKeys } = await deleteMemory(db, parseId(id));
    await deleteFilesQuietly(getStorage(), storageKeys);
    return undefined;
  });
}

export async function updateCaptionAction(photoId: unknown, caption: unknown): Promise<ActionResult> {
  return runAction("updateCaption", async (db) => {
    const value = captionSchema.safeParse(caption);
    if (!value.success) throw new ValidationError({ caption: "errors.captionTooLong" });
    await updatePhotoCaption(db, parseId(photoId), value.data);
    return undefined;
  });
}

const orderSchema = z.array(z.uuid()).max(500);

export async function reorderPhotosAction(memoryId: unknown, orderedIds: unknown): Promise<ActionResult> {
  return runAction("reorderPhotos", async (db) => {
    const ids = orderSchema.safeParse(orderedIds);
    if (!ids.success) throw new ValidationError({ order: "errors.orderMismatch" });
    await reorderPhotos(db, parseId(memoryId), ids.data);
    return undefined;
  });
}

export async function setCoverAction(memoryId: unknown, photoId: unknown): Promise<ActionResult> {
  return runAction("setCover", async (db) => {
    await setMemoryCover(db, parseId(memoryId), parseId(photoId));
    return undefined;
  });
}

export async function deletePhotoAction(photoId: unknown): Promise<ActionResult> {
  return runAction("deletePhoto", async (db) => {
    const { storageKeys } = await deletePhoto(db, parseId(photoId));
    await deleteFilesQuietly(getStorage(), storageKeys);
    return undefined;
  });
}
