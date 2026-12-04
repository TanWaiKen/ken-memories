"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { MessageKey } from "@/lib/i18n/dictionaries";
import { translate, translateMessage, type MessageVars } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/locale";

interface I18nValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** Translates a known label. */
  t: (key: MessageKey, vars?: MessageVars) => string;
  /** Translates a message key that arrived as data (e.g. a validation error). */
  tm: (key: string, vars?: MessageVars) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

/** Holds the selected language for client components (FR7.1). */
export function I18nProvider({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const t = useCallback((key: MessageKey, vars?: MessageVars) => translate(locale, key, vars), [locale]);
  const tm = useCallback((key: string, vars?: MessageVars) => translateMessage(locale, key, vars), [locale]);
  const value = useMemo(() => ({ locale, setLocale, t, tm }), [locale, t, tm]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside <I18nProvider>.");
  return value;
}
