import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import type * as schema from "./schema";

/**
 * A Drizzle database or transaction for our schema. Both the Neon and the
 * PGlite drivers produce this shape, and so does `db.transaction(tx => ...)`,
 * so repository functions accept either.
 */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
