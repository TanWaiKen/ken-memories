import path from "node:path";
import { DatabaseError } from "../errors";
import { migrateNeon, migratePglite } from "./migrate";
import * as schema from "./schema";
import { seedIfEmpty } from "./seed";
import type { Db } from "./types";

declare global {
  // One shared database per server process, also across dev hot reloads.
  var __klmDbPromise: Promise<Db> | undefined;
}

/** Folder of the embedded local database (git-ignored, NFR1/NFR6). */
export function localDataDir(): string {
  return path.join(process.cwd(), ".data", "pglite");
}

async function openNeon(connectionString: string): Promise<Db> {
  const { Pool, neonConfig } = await import("@neondatabase/serverless");
  const { drizzle } = await import("drizzle-orm/neon-serverless");
  if (!neonConfig.webSocketConstructor && typeof WebSocket !== "undefined") {
    neonConfig.webSocketConstructor = WebSocket;
  }
  const pool = new Pool({ connectionString });
  pool.on("error", (error: Error) => {
    console.error(JSON.stringify({ level: "ERROR", message: "Postgres pool error", error: error.message }));
  });
  const db = drizzle({ client: pool, schema });
  await migrateNeon(db);
  return db as unknown as Db;
}

async function openPglite(dataDir: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const client = new PGlite(dataDir);
  await client.waitReady;
  const db = drizzle({ client, schema });
  await migratePglite(db);
  return db as unknown as Db;
}

async function openDb(): Promise<Db> {
  const url = process.env.DATABASE_URL?.trim();
  const db = url ? await openNeon(url) : await openPglite(localDataDir());
  await seedIfEmpty(db);
  return db;
}

/**
 * Returns the shared database: Neon when DATABASE_URL is set, otherwise the
 * embedded PGlite database (NFR6). Migrations and the first-run seed are
 * applied once per process. A failed open is not cached, so the next request
 * retries.
 */
export function getDb(): Promise<Db> {
  if (!globalThis.__klmDbPromise) {
    globalThis.__klmDbPromise = openDb().catch((error: unknown) => {
      globalThis.__klmDbPromise = undefined;
      if (error instanceof DatabaseError) throw error;
      throw new DatabaseError("Could not open the database.", error);
    });
  }
  return globalThis.__klmDbPromise;
}
