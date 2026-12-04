import type { Locale } from "../i18n/locale";

export type DatePrecision = "day" | "month" | "year";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const EN_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

/** Parses "YYYY-MM-DD" without any time-zone conversion; null when invalid. */
export function parseIsoDate(value: string): DateParts | null {
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return null;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day > daysInMonth) return null;
  return { year, month, day };
}

export function isValidIsoDate(value: string): boolean {
  return parseIsoDate(value) !== null;
}

export function yearOf(isoDate: string): number {
  return Number(isoDate.slice(0, 4));
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Local calendar date of `now` as "YYYY-MM-DD". */
export function todayIso(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Stores month/year precision dates as the first day of that month/year. */
export function normalizeDate(isoDate: string, precision: DatePrecision): string {
  const parts = parseIsoDate(isoDate);
  if (!parts) return isoDate;
  if (precision === "year") return `${parts.year}-01-01`;
  if (precision === "month") return `${parts.year}-${pad(parts.month)}-01`;
  return isoDate;
}

/** Comparable key of a date at a precision: "2002", "2002-06" or "2002-06-12". */
export function precisionKey(isoDate: string, precision: DatePrecision): string {
  if (precision === "year") return isoDate.slice(0, 4);
  if (precision === "month") return isoDate.slice(0, 7);
  return isoDate.slice(0, 10);
}

/**
 * Formats a memory date at the precision it was entered, for the selected
 * language (FR5.3, FR7.2): "12 June 2002" / "June 2002" / "2002" in English,
 * "2002年6月12日" / "2002年6月" / "2002年" in Chinese.
 */
export function formatMemoryDate(isoDate: string, precision: DatePrecision, locale: Locale): string {
  const parts = parseIsoDate(isoDate);
  if (!parts) return isoDate;
  const { year, month, day } = parts;
  if (locale === "zh") {
    if (precision === "year") return `${year}年`;
    if (precision === "month") return `${year}年${month}月`;
    return `${year}年${month}月${day}日`;
  }
  if (precision === "year") return String(year);
  if (precision === "month") return `${EN_MONTHS[month - 1]} ${year}`;
  return `${day} ${EN_MONTHS[month - 1]} ${year}`;
}

/** Sorts by date, then by a stable tie-breaker, without mutating the input. */
export function sortByDate<T extends { date: string; id: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id.localeCompare(b.id)));
}
