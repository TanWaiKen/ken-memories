import { revalidatePath } from "next/cache";
import { logError } from "../api/http";
import { assertSession } from "../auth/guard";
import { getDb } from "../db/client";
import type { Db } from "../db/types";
import { ChapterOverlapError, NotFoundError, UnauthorizedError, ValidationError } from "../errors";
import type { ActionResult } from "./result";

/**
 * Runs one Studio change (FR6): checks the session first, maps known errors
 * to field messages, logs unexpected ones, and refreshes every page so the
 * story shows the change at once.
 */
export async function runAction<T>(name: string, work: (db: Db) => Promise<T>): Promise<ActionResult<T>> {
  try {
    await assertSession();
    const data = await work(await getDb());
    revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (error) {
    return toActionError(error, name);
  }
}

export function toActionError(error: unknown, name: string): { ok: false; errors: Record<string, string>; vars?: Record<string, string> } {
  if (error instanceof ValidationError) return { ok: false, errors: error.fieldErrors };
  if (error instanceof ChapterOverlapError) {
    return { ok: false, errors: { startYear: "errors.chapterOverlap" }, vars: { title: error.overlappingTitle } };
  }
  if (error instanceof NotFoundError) return { ok: false, errors: { form: "errors.notFound" } };
  if (error instanceof UnauthorizedError) return { ok: false, errors: { form: "errors.unauthorized" } };
  logError(error, `Studio action "${name}"`);
  return { ok: false, errors: { form: "errors.saveFailed" } };
}
