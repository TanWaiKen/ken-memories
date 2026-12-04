import Link from "next/link";
import { getTranslator } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getTranslator();
  return (
    <main className="flex min-h-[60dvh] items-center justify-center px-4">
      <section className="max-w-md rounded-3xl bg-paper p-8 text-center shadow-card">
        <p className="text-4xl" aria-hidden="true">
          ✿
        </p>
        <h1 className="mt-2 font-display text-2xl font-black text-ink">{t("notFound.title")}</h1>
        <p className="mt-2 text-ink-soft">{t("notFound.body")}</p>
        <Link href="/" className="mt-5 inline-block rounded-full bg-coral px-5 py-2.5 font-bold text-white">
          {t("nav.home")}
        </Link>
      </section>
    </main>
  );
}
