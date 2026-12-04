import { parseIsoDate, type DatePrecision } from "./dates";

/**
 * Whole years between the birth date and a date, counting the birthday
 * itself as the day the age goes up (FR6.1). Never negative.
 */
export function ageAt(birthDate: string, date: string): number {
  const birth = parseIsoDate(birthDate);
  const at = parseIsoDate(date);
  if (!birth || !at) return 0;
  let age = at.year - birth.year;
  const beforeBirthday = at.month < birth.month || (at.month === birth.month && at.day < birth.day);
  if (beforeBirthday) age -= 1;
  return Math.max(0, age);
}

/**
 * Age shown for a memory (FR2.3, FR5.1). Year-only and month-only memories
 * have no exact day, so they use the age reached during that year or month.
 */
export function ageForMemory(birthDate: string, date: string, precision: DatePrecision): number {
  const at = parseIsoDate(date);
  if (!at) return 0;
  if (precision === "year") return ageAt(birthDate, `${at.year}-12-31`);
  if (precision === "month") {
    const lastDay = new Date(Date.UTC(at.year, at.month, 0)).getUTCDate();
    return ageAt(birthDate, `${date.slice(0, 7)}-${String(lastDay).padStart(2, "0")}`);
  }
  return ageAt(birthDate, date);
}
