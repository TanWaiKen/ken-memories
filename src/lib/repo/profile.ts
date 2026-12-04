import { eq, sql } from "drizzle-orm";
import { profile, type ProfileRow } from "../db/schema";
import { seedIfEmpty } from "../db/seed";
import type { Db } from "../db/types";
import type { CharacterLook } from "../domain/themes";
import type { ProfileInput } from "../domain/validation";
import { DatabaseError } from "../errors";

const PROFILE_ID = 1;

/** Reads the single profile row, creating the starting data if it is missing (FR6.1). */
export async function getProfile(db: Db): Promise<ProfileRow> {
  const rows = await db.select().from(profile).where(eq(profile.id, PROFILE_ID));
  if (rows[0]) return rows[0];
  await seedIfEmpty(db);
  const seeded = await db.select().from(profile).where(eq(profile.id, PROFILE_ID));
  if (!seeded[0]) throw new DatabaseError("The profile could not be created.");
  return seeded[0];
}

export async function updateProfile(db: Db, input: ProfileInput): Promise<ProfileRow> {
  await getProfile(db);
  const [row] = await db
    .update(profile)
    .set({ displayName: input.displayName, birthDate: input.birthDate, updatedAt: sql`now()` })
    .where(eq(profile.id, PROFILE_ID))
    .returning();
  return row;
}

/** Saves the character's hair style and colours (FR8.7). */
export async function updateCharacterLook(db: Db, look: CharacterLook): Promise<ProfileRow> {
  await getProfile(db);
  const [row] = await db
    .update(profile)
    .set({ characterLook: look, updatedAt: sql`now()` })
    .where(eq(profile.id, PROFILE_ID))
    .returning();
  return row;
}
