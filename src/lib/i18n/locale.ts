/** Interface languages offered by the switch (FR7.1, D8). */
export const LOCALES = ["en", "zh"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** Cookie that remembers the chosen language in the browser for a year. */
export const LOCALE_COOKIE = "klm_lang";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function parseLocale(value: string | null | undefined): Locale {
  return value === "zh" || value === "en" ? value : DEFAULT_LOCALE;
}

/** Cookie string the browser stores when the viewer switches language. */
export function localeCookieString(locale: Locale): string {
  return `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`;
}

/** Writes the locale cookie in the browser. */
export function writeLocaleCookie(locale: Locale): void {
  if (typeof document === "undefined") return;
  document.cookie = localeCookieString(locale);
}
