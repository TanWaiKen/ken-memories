"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n/locale";
import { I18nProvider } from "./I18nProvider";

/** Client-side providers: language (FR7.1) and motion that follows the device's reduced-motion setting (NFR4, D7). */
export function Providers({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <I18nProvider initialLocale={locale}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </I18nProvider>
  );
}
