import { DatabaseError } from "../errors";
import type { SceneTheme } from "../domain/themes";
import { chapters, profile } from "./schema";
import type { Db } from "./types";

export const DEFAULT_DISPLAY_NAME = "Ken";
export const DEFAULT_BIRTH_DATE = "2004-01-01";

export interface StartingChapter {
  title: string;
  startYear: number;
  endYear: number;
  color: string;
  theme: SceneTheme;
}

/** The suggested chapters from decision D11; all editable in the Studio. */
export function startingChapters(currentYear: number): StartingChapter[] {
  return [
    { title: "Early years", startYear: 2004, endYear: 2010, color: "#f4a261", theme: "home" },
    { title: "Primary school", startYear: 2011, endYear: 2016, color: "#e9c46a", theme: "school" },
    { title: "Secondary school", startYear: 2017, endYear: 2021, color: "#2a9d8f", theme: "school" },
    {
      title: "College & university",
      startYear: 2022,
      endYear: 2025,
      color: "#8e7dbe",
      theme: "campus",
    },
    {
      title: "Working life",
      startYear: 2026,
      endYear: Math.max(2026, currentYear),
      color: "#e76f51",
      theme: "city",
    },
  ];
}

/**
 * Creates the profile and the starting chapters on an empty database.
 * Idempotent: the profile row (id 1) acts as the "already seeded" marker, and
 * both inserts share one transaction, so concurrent first requests cannot
 * create the chapters twice.
 */
export async function seedIfEmpty(db: Db, now: Date = new Date()): Promise<boolean> {
  try {
    return await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(profile)
        .values({ id: 1, displayName: DEFAULT_DISPLAY_NAME, birthDate: DEFAULT_BIRTH_DATE })
        .onConflictDoNothing()
        .returning({ id: profile.id });
      if (inserted.length === 0) return false;
      await tx.insert(chapters).values(startingChapters(now.getFullYear()));
      return true;
    });
  } catch (error) {
    throw new DatabaseError("Could not create the starting profile and chapters.", error);
  }
}
