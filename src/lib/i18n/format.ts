import { formatMemoryDate } from "../domain/dates";
import { dictionaries, isMessageKey, type MessageKey } from "./dictionaries";
import type { Locale } from "./locale";

export type MessageVars = Record<string, string | number>;

/** Fills `{name}` placeholders; unknown placeholders are left as they are. */
export function interpolate(template: string, vars: MessageVars = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
  );
}

export function translate(locale: Locale, key: MessageKey, vars?: MessageVars): string {
  return interpolate(dictionaries[locale][key], vars);
}

/** Translates a key that arrived as data (for example a validation error), falling back to a generic message. */
export function translateMessage(locale: Locale, key: string, vars?: MessageVars): string {
  return translate(locale, isMessageKey(key) ? key : "errors.generic", vars);
}

/** "Age 7" / "7岁" (FR2.3, FR7.2). */
export function formatAge(age: number, locale: Locale): string {
  return translate(locale, "age.label", { age });
}

/** "Age 7 · 2011" / "7岁 · 2011年" for the story counter (FR2.3, FR7.2). */
export function formatAgeYear(age: number, year: number, locale: Locale): string {
  const yearText = locale === "zh" ? `${year}年` : String(year);
  return `${formatAge(age, locale)} · ${yearText}`;
}

/** Long birth date for the title screen. */
export function formatBirthDate(isoDate: string, locale: Locale): string {
  return formatMemoryDate(isoDate, "day", locale);
}
