"use client";

import { useEffect } from "react";
import { useI18n } from "@/components/ui/I18nProvider";

/** Error boundary for the signed-in pages: explains and offers a retry instead of a blank screen. */
export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();

  useEffect(() => {
    console.error("Page error", error.digest ?? "", error);
  }, [error]);

  return (
    <section className="mx-auto max-w-md rounded-3xl bg-paper p-8 text-center shadow-card" role="alert">
      <p className="text-4xl" aria-hidden="true">
        ☁
      </p>
      <h1 className="mt-2 font-display text-2xl font-black text-ink">{t("error.title")}</h1>
      <p className="mt-2 text-ink-soft">{t("errors.generic")}</p>
      <button type="button" onClick={reset} className="mt-5 rounded-full bg-coral px-5 py-2.5 font-bold text-white">
        {t("error.retry")}
      </button>
    </section>
  );
}
