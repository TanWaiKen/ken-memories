import { cookies } from "next/headers";
import type { MessageKey } from "./dictionaries";
import { translate, type MessageVars } from "./format";
import { LOCALE_COOKIE, parseLocale, type Locale } from "./locale";

/** The viewer's chosen language, read from the cookie on the server (FR7.1). */
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  return parseLocale(store.get(LOCALE_COOKIE)?.value);
}

/** A translator bound to the viewer's language, for server components. */
export async function getTranslator(): Promise<{ locale: Locale; t: (key: MessageKey, vars?: MessageVars) => string }> {
  const locale = await getLocale();
  return { locale, t: (key, vars) => translate(locale, key, vars) };
}
