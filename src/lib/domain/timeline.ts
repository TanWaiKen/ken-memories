import { parseIsoDate, yearOf } from "./dates";
import type { YearRange } from "./chapters";

export interface TimelineYear {
  year: number;
  count: number;
  /** Age reached during that year. */
  age: number;
}

/** Every year from the birth year to the current year with its memory count (FR3.1). */
export function timelineYears(birthYear: number, currentYear: number, memoryDates: readonly string[]): TimelineYear[] {
  const counts = new Map<number, number>();
  for (const date of memoryDates) counts.set(yearOf(date), (counts.get(yearOf(date)) ?? 0) + 1);
  const years: TimelineYear[] = [];
  for (let year = birthYear; year <= currentYear; year += 1) {
    years.push({ year, count: counts.get(year) ?? 0, age: year - birthYear });
  }
  return years;
}

function dayNumber(isoDate: string): number | null {
  const parts = parseIsoDate(isoDate);
  if (!parts) return null;
  return Date.UTC(parts.year, parts.month - 1, parts.day) / 86_400_000;
}

/** Position of a date on the whole-life bar, from birth (0) to today (1) (FR2.5). */
export function lifeProgress(birthDate: string, date: string, today: string): number {
  const start = dayNumber(birthDate);
  const end = dayNumber(today);
  const at = dayNumber(date);
  if (start === null || end === null || at === null || end <= start) return 0;
  return Math.min(1, Math.max(0, (at - start) / (end - start)));
}

export interface ProgressSegment {
  id: string;
  title: string;
  color: string;
  from: number;
  to: number;
}

/** Chapter segments on the life bar, as fractions of birth year to the end of this year (FR2.5). */
export function chapterSegments<T extends YearRange & { id: string; color: string }>(
  chapters: readonly T[],
  birthYear: number,
  currentYear: number,
): ProgressSegment[] {
  const span = currentYear + 1 - birthYear;
  if (span <= 0) return [];
  const fraction = (year: number) => Math.min(1, Math.max(0, (year - birthYear) / span));
  return chapters
    .map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      color: chapter.color,
      from: fraction(chapter.startYear),
      to: fraction(chapter.endYear + 1),
    }))
    .filter((segment) => segment.to > segment.from)
    .sort((a, b) => a.from - b.from);
}

/** Fraction of a year on the same scale as chapterSegments. */
export function yearFraction(year: number, birthYear: number, currentYear: number): number {
  const span = currentYear + 1 - birthYear;
  if (span <= 0) return 0;
  return Math.min(1, Math.max(0, (year - birthYear + 0.5) / span));
}
