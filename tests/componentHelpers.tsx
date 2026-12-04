import { render, type RenderResult } from "@testing-library/react";
import type { ReactElement } from "react";
import { I18nProvider } from "@/components/ui/I18nProvider";
import type { Locale } from "@/lib/i18n/locale";

/** Renders a component inside the language provider it needs. */
export function renderWithI18n(ui: ReactElement, locale: Locale = "en"): RenderResult {
  return render(<I18nProvider initialLocale={locale}>{ui}</I18nProvider>);
}
