import { z } from "zod";
import { HAIR_STYLES, SCENE_THEMES } from "./themes";
import { isValidIsoDate, normalizeDate, precisionKey, type DatePrecision } from "./dates";

/**
 * Validation rules for every input that crosses a trust boundary (FR6.6).
 * Error messages are dictionary keys (see i18n/dictionaries.ts) so the UI can
 * show them next to the field in the selected language.
 */

export const TITLE_MAX = 120;
export const STORY_MAX = 10_000;
export const PLACE_MAX = 120;
export const PERSON_MAX = 80;
export const LIST_MAX = 50;
export const CAPTION_MAX = 300;
export const CHAPTER_TITLE_MAX = 80;
export const DISPLAY_NAME_MAX = 60;

/** Per-file upload cap; stays under Vercel's 4.5 MB request limit (FR6.4, D5). */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
/** Longest side of the display copy and the thumbnail (NFR3, D5). */
export const DISPLAY_MAX_SIDE = 2048;
export const THUMB_MAX_SIDE = 480;

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

export function isAllowedImageType(type: string): type is AllowedImageType {
  return (ALLOWED_IMAGE_TYPES as readonly string[]).includes(type);
}

/** Detects JPEG, PNG or WebP from the file's first bytes; null for anything else. */
export function sniffImageType(bytes: Uint8Array): AllowedImageType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 8 && png.every((value, index) => bytes[index] === value)) {
    return "image/png";
  }
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

export const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "errors.colorInvalid");

const isoDateSchema = z
  .string({ error: "errors.dateRequired" })
  .trim()
  .min(1, "errors.dateRequired")
  .refine(isValidIsoDate, "errors.dateInvalid");

const listSchema = z
  .array(z.string().trim().max(PERSON_MAX, "errors.listItemTooLong"))
  .max(LIST_MAX, "errors.listTooLong")
  .transform((items) => Array.from(new Set(items.filter((item) => item.length > 0))));

export interface DateBounds {
  /** "YYYY-MM-DD" birth date from the profile. */
  birthDate: string;
  /** "YYYY-MM-DD" of today. */
  today: string;
}

/** Validates a memory (FR6.3, FR6.6). Dates are compared at their precision. */
export function memorySchema(bounds: DateBounds) {
  return z
    .object({
      title: z
        .string({ error: "errors.titleRequired" })
        .trim()
        .min(1, "errors.titleRequired")
        .max(TITLE_MAX, "errors.titleTooLong"),
      date: isoDateSchema,
      datePrecision: z.enum(["day", "month", "year"]),
      story: z.string().max(STORY_MAX, "errors.storyTooLong").default(""),
      place: z
        .string()
        .trim()
        .max(PLACE_MAX, "errors.placeTooLong")
        .nullish()
        .transform((value) => (value ? value : null)),
      people: listSchema.default([]),
      tags: listSchema.default([]),
    })
    .superRefine((value, ctx) => {
      if (!isValidIsoDate(value.date)) return;
      const precision = value.datePrecision as DatePrecision;
      const key = precisionKey(value.date, precision);
      if (key < precisionKey(bounds.birthDate, precision)) {
        ctx.addIssue({ code: "custom", path: ["date"], message: "errors.dateBeforeBirth" });
      }
      if (key > precisionKey(bounds.today, precision)) {
        ctx.addIssue({ code: "custom", path: ["date"], message: "errors.dateInFuture" });
      }
    })
    .transform((value) => ({ ...value, date: normalizeDate(value.date, value.datePrecision) }));
}

export type MemoryInput = z.output<ReturnType<typeof memorySchema>>;

/** Validates a chapter (FR6.2, FR6.6, FR8.7). */
export const chapterSchema = z
  .object({
    title: z
      .string({ error: "errors.chapterTitleRequired" })
      .trim()
      .min(1, "errors.chapterTitleRequired")
      .max(CHAPTER_TITLE_MAX, "errors.titleTooLong"),
    startYear: z.coerce.number().int("errors.yearInvalid").min(1900, "errors.yearInvalid").max(2200, "errors.yearInvalid"),
    endYear: z.coerce.number().int("errors.yearInvalid").min(1900, "errors.yearInvalid").max(2200, "errors.yearInvalid"),
    color: hexColorSchema,
    theme: z.enum(SCENE_THEMES),
    coverPhotoId: z
      .uuid()
      .nullish()
      .transform((value) => value ?? null),
  })
  .superRefine((value, ctx) => {
    if (value.endYear < value.startYear) {
      ctx.addIssue({ code: "custom", path: ["endYear"], message: "errors.endBeforeStart" });
    }
  });

export type ChapterInput = z.output<typeof chapterSchema>;

/** Validates the profile (FR6.1). */
export function profileSchema(today: string) {
  return z
    .object({
      displayName: z
        .string({ error: "errors.nameRequired" })
        .trim()
        .min(1, "errors.nameRequired")
        .max(DISPLAY_NAME_MAX, "errors.titleTooLong"),
      birthDate: isoDateSchema,
    })
    .superRefine((value, ctx) => {
      if (isValidIsoDate(value.birthDate) && value.birthDate > today) {
        ctx.addIssue({ code: "custom", path: ["birthDate"], message: "errors.dateInFuture" });
      }
    });
}

export type ProfileInput = z.output<ReturnType<typeof profileSchema>>;

/** Validates the character look (FR8.7). */
export const lookSchema = z.object({
  hairStyle: z.enum(HAIR_STYLES),
  hairColor: hexColorSchema,
  skinTone: hexColorSchema,
  outfitColor: hexColorSchema,
});

export const captionSchema = z.string().trim().max(CAPTION_MAX, "errors.captionTooLong");

export const idSchema = z.uuid("errors.notFound");

export type FieldErrors = Record<string, string>;

export type ParseResult<T> = { ok: true; value: T } | { ok: false; errors: FieldErrors };

/** Flattens zod issues into one message key per field (first issue wins). */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path.length > 0 ? String(issue.path[0]) : "form";
    if (!errors[field]) errors[field] = issue.message;
  }
  return errors;
}

/** Runs a schema and returns either the parsed value or field errors. */
export function parseWith<S extends z.ZodType>(schema: S, raw: unknown): ParseResult<z.output<S>> {
  const result = schema.safeParse(raw);
  if (result.success) return { ok: true, value: result.data };
  return { ok: false, errors: toFieldErrors(result.error) };
}
