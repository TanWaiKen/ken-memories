"use client";

import { useRouter } from "next/navigation";
import { LOCALES, writeLocaleCookie, type Locale } from "@/lib/i18n/locale";
import { useI18n } from "./I18nProvider";

/** English / 中文 switch, remembered in a cookie (FR7.1). */
export function LangSwitch({ className = "" }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  const router = useRouter();

  function choose(next: Locale) {
    if (next === locale) return;
    setLocale(next);
    writeLocaleCookie(next);
    document.documentElement.setAttribute("lang", next === "zh" ? "zh-CN" : "en");
    router.refresh();
  }

  return (
    <div
      role="group"
      aria-label={t("lang.label")}
      className={`inline-flex rounded-full bg-sand/70 p-0.5 text-sm font-semibold shadow-inner ${className}`}
      data-testid="lang-switch"
    >
      {LOCALES.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => choose(option)}
          aria-pressed={locale === option}
          data-testid={`lang-switch-${option}`}
          className={`rounded-full px-3 py-1 transition-colors ${
            locale === option ? "bg-white text-coral-dark shadow-soft" : "text-ink-soft hover:text-ink"
          }`}
        >
          {t(option === "en" ? "lang.en" : "lang.zh")}
        </button>
      ))}
    </div>
  );
}
