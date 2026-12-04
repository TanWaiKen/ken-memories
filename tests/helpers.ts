import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migratePglite } from "@/lib/db/migrate";
import * as schema from "@/lib/db/schema";
import type { Db } from "@/lib/db/types";
import type { DatePrecision } from "@/lib/db/schema";
import type { MemoryInput } from "@/lib/domain/validation";

export interface TestDb {
  db: Db;
  client: PGlite;
  close: () => Promise<void>;
}

/** A fresh in-memory Postgres with all migrations applied. */
export async function createTestDb(): Promise<TestDb> {
  const client = new PGlite();
  await client.waitReady;
  const pgliteDb = drizzle({ client, schema });
  await migratePglite(pgliteDb);
  return {
    db: pgliteDb as unknown as Db,
    client,
    close: () => client.close(),
  };
}

let counter = 0;

/** Builds a valid memory input; override only the fields a test cares about. */
export function memoryInput(overrides: Partial<MemoryInput> = {}): MemoryInput {
  counter += 1;
  return {
    title: `Memory ${counter}`,
    date: "2011-06-12",
    datePrecision: "day" as DatePrecision,
    story: "",
    place: null,
    people: [],
    tags: [],
    ...overrides,
  };
}

/** Minimal story-memory shape used by the pure domain functions. */
export function storyMemory(
  id: string,
  date: string,
  overrides: Partial<{ title: string; precision: DatePrecision; coverPhotoId: string | null }> = {},
) {
  return {
    id,
    title: overrides.title ?? `Memory ${id}`,
    date,
    datePrecision: overrides.precision ?? ("day" as DatePrecision),
    place: null as string | null,
    coverPhotoId: overrides.coverPhotoId ?? null,
  };
}
