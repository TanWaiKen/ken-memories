import { sql } from "drizzle-orm";
import {
  bigserial,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { DEFAULT_LOOK, SCENE_THEMES, type CharacterLook } from "../domain/themes";

export const sceneThemeEnum = pgEnum("scene_theme", SCENE_THEMES);
export const datePrecisionEnum = pgEnum("date_precision", ["day", "month", "year"]);

/** Single-row table holding Ken's name, birth date and character look (FR6.1, FR8.7). */
export const profile = pgTable("profile", {
  id: integer("id").primaryKey(),
  displayName: text("display_name").notNull(),
  birthDate: date("birth_date", { mode: "string" }).notNull().default("2004-01-01"),
  characterLook: jsonb("character_look").$type<CharacterLook>().notNull().default(DEFAULT_LOOK),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Life chapters as year ranges (FR6.2, FR8.7, D6). */
export const chapters = pgTable("chapters", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  startYear: integer("start_year").notNull(),
  endYear: integer("end_year").notNull(),
  color: text("color").notNull().default("#e76f51"),
  theme: sceneThemeEnum("theme").notNull().default("home"),
  backgroundPhotoKey: text("background_photo_key"),
  // Kept without a foreign key: the repository clears it when the photo goes.
  coverPhotoId: uuid("cover_photo_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** One memory: a dated moment with a story and photos (FR6.3, FR5.3). */
export const memories = pgTable(
  "memories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: varchar("title", { length: 120 }).notNull(),
    date: date("date", { mode: "string" }).notNull(),
    datePrecision: datePrecisionEnum("date_precision").notNull().default("day"),
    story: text("story").notNull().default(""),
    place: text("place"),
    people: text("people").array().notNull().default(sql`'{}'::text[]`),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    // Kept without a foreign key: the repository clears it when the photo goes.
    coverPhotoId: uuid("cover_photo_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("memories_date_idx").on(table.date)],
);

/** Stored image files of a memory (FR6.4, FR6.5). */
export const photos = pgTable(
  "photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    memoryId: uuid("memory_id")
      .notNull()
      .references(() => memories.id, { onDelete: "cascade" }),
    displayKey: text("display_key").notNull(),
    thumbKey: text("thumb_key").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    caption: text("caption").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    takenAt: timestamp("taken_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("photos_memory_idx").on(table.memoryId, table.sortOrder)],
);

/** Failed sign-in attempts, shared across server instances (FR1.3). */
export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    ip: text("ip").notNull(),
    attemptedAt: timestamp("attempted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("login_attempts_ip_time_idx").on(table.ip, table.attemptedAt)],
);

export type ProfileRow = typeof profile.$inferSelect;
export type ChapterRow = typeof chapters.$inferSelect;
export type MemoryRow = typeof memories.$inferSelect;
export type PhotoRow = typeof photos.$inferSelect;
export type DatePrecision = (typeof datePrecisionEnum.enumValues)[number];
