import { yearOf } from "./dates";

export interface YearRange {
  id?: string;
  title: string;
  startYear: number;
  endYear: number;
}

/** Inclusive year ranges overlap when each starts before the other ends. */
export function rangesOverlap(a: YearRange, b: YearRange): boolean {
  return a.startYear <= b.endYear && b.startYear <= a.endYear;
}

/**
 * Returns the first existing chapter whose years overlap the candidate,
 * ignoring the candidate itself when it is being edited (FR6.2, A4).
 */
export function findOverlap<T extends YearRange>(candidate: YearRange, existing: readonly T[]): T | null {
  for (const chapter of existing) {
    if (candidate.id && chapter.id === candidate.id) continue;
    if (rangesOverlap(candidate, chapter)) return chapter;
  }
  return null;
}

/** The chapter whose year range contains the date, or null for "Other memories" (FR6.2, D6). */
export function chapterForDate<T extends YearRange>(chapters: readonly T[], isoDate: string): T | null {
  const year = yearOf(isoDate);
  return chapters.find((chapter) => year >= chapter.startYear && year <= chapter.endYear) ?? null;
}

/** Chapters sorted by start year, then title, without mutating the input. */
export function sortChapters<T extends YearRange>(chapters: readonly T[]): T[] {
  return [...chapters].sort((a, b) => a.startYear - b.startYear || a.title.localeCompare(b.title));
}
