import { defineConfig } from "drizzle-kit";

// Used only by `npm run db:generate` to write SQL migrations into ./drizzle.
// The app applies those migrations itself on first use (src/lib/db/migrate.ts).
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
});
