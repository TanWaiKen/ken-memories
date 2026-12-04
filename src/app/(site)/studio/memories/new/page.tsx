import type { Metadata } from "next";
import Link from "next/link";
import { MemoryForm } from "@/components/studio/MemoryForm";
import { todayIso } from "@/lib/domain/dates";
import { loadMemoryEditor } from "@/lib/data";
import { getTranslator } from "@/lib/i18n/server";
import { createMemoryAction } from "../../actions";

export const metadata: Metadata = { title: "New memory" };

/** Create a memory, optionally with photos picked before saving (FR6.3, FR6.4). */
export default async function NewMemoryPage() {
  const [data, { t }] = await Promise.all([loadMemoryEditor(null), getTranslator()]);
  if (!data) return null;
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <Link href="/studio" className="self-start rounded-full bg-white px-4 py-2 text-sm font-bold text-ink shadow-soft">
        ← {t("nav.studio")}
      </Link>
      <h1 className="font-display text-3xl font-black text-ink">{t("studio.newMemory")}</h1>
      <MemoryForm mode="create" birthDate={data.profile.birthDate} today={todayIso()} suggestions={data.suggestions} onCreate={createMemoryAction} />
    </div>
  );
}
