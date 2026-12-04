import type { Metadata } from "next";
import { BrowseView } from "@/components/ui/BrowseView";
import { groupByPerson } from "@/lib/domain/browse";
import { loadBrowseData } from "@/lib/data";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "People" };

/** Every person with their memory count; choosing one lists their memories in date order (FR4.2). */
export default async function PeoplePage({ searchParams }: { searchParams: Promise<{ person?: string | string[] }> }) {
  const [{ memories }, locale, params] = await Promise.all([loadBrowseData(), getLocale(), searchParams]);
  const selected = typeof params.person === "string" ? params.person : null;
  return <BrowseView kind="people" groups={groupByPerson(memories)} selected={selected} locale={locale} />;
}
