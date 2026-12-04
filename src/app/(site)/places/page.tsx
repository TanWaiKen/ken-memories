import type { Metadata } from "next";
import { BrowseView } from "@/components/ui/BrowseView";
import { groupByPlace } from "@/lib/domain/browse";
import { loadBrowseData } from "@/lib/data";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Places" };

/** Every place with its memory count; choosing one lists its memories in date order (FR4.1). */
export default async function PlacesPage({ searchParams }: { searchParams: Promise<{ place?: string | string[] }> }) {
  const [{ memories }, locale, params] = await Promise.all([loadBrowseData(), getLocale(), searchParams]);
  const selected = typeof params.place === "string" ? params.place : null;
  return <BrowseView kind="places" groups={groupByPlace(memories)} selected={selected} locale={locale} />;
}
