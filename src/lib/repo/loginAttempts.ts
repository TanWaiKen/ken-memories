import { and, asc, eq, gte, lt } from "drizzle-orm";
import { loginAttempts } from "../db/schema";
import type { Db } from "../db/types";

/** Remembers one failed sign-in from a network address (FR1.3). */
export async function recordFailedLogin(db: Db, ip: string, at: Date): Promise<void> {
  await db.insert(loginAttempts).values({ ip, attemptedAt: at });
}

/** Times of failed sign-ins from an address since a moment, oldest first. */
export async function failedLoginsSince(db: Db, ip: string, since: Date): Promise<Date[]> {
  const rows = await db
    .select({ attemptedAt: loginAttempts.attemptedAt })
    .from(loginAttempts)
    .where(and(eq(loginAttempts.ip, ip), gte(loginAttempts.attemptedAt, since)))
    .orderBy(asc(loginAttempts.attemptedAt));
  return rows.map((row) => row.attemptedAt);
}

/** Forgets an address's failures after a successful sign-in. */
export async function clearFailedLogins(db: Db, ip: string): Promise<void> {
  await db.delete(loginAttempts).where(eq(loginAttempts.ip, ip));
}

/** Removes attempts older than a cut-off (the plan keeps one day). */
export async function pruneLoginAttempts(db: Db, before: Date): Promise<void> {
  await db.delete(loginAttempts).where(lt(loginAttempts.attemptedAt, before));
}
