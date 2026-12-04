import type { Metadata } from "next";
import Link from "next/link";
import { chapterForDate } from "@/lib/domain/chapters";
import { parseIsoDate, todayIso, yearOf } from "@/lib/domain/dates";
import { timelineYears } from "@/lib/domain/timeline";
import { loadBrowseData } from "@/lib/data";
import { getTranslator } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Timeline" };

/** Every year from birth to now, with memory counts; empty years dimmed (FR3.1); a year opens the story there (FR3.2). */
export default async function TimelinePage() {
  const [{ profile, chapters, memories }, { t }] = await Promise.all([loadBrowseData(), getTranslator()]);
  const birthYear = yearOf(profile.birthDate);
  const currentYear = parseIsoDate(todayIso())?.year ?? new Date().getFullYear();
  const years = timelineYears(birthYear, currentYear, memories.map((memory) => memory.date));

  return (
    <section>
      <header className="mb-6">
        <h1 className="font-display text-4xl font-black text-ink">{t("timeline.title")}</h1>
        <p className="mt-1 text-ink-soft">{t("timeline.subtitle")}</p>
      </header>
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6" data-testid="timeline">
        {years.map(({ year, count, age }) => {
          const chapter = chapterForDate(chapters, `${year}-06-01`);
          const color = chapter?.color ?? "#d6c7b4";
          const body = (
            <>
              <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: color }} aria-hidden="true" />
              <span className="block font-display text-2xl font-black text-ink">{year}</span>
              <span className="block text-xs font-semibold text-ink-soft">{t("timeline.age", { age })}</span>
              <span className="mt-2 block truncate text-xs text-ink-soft">{chapter?.title ?? " "}</span>
              <span
                className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${count > 0 ? "bg-coral text-white" : "bg-sand text-ink-soft"}`}
              >
                {count === 0 ? t("timeline.none") : count === 1 ? t("timeline.countOne") : t("timeline.count", { count })}
              </span>
            </>
          );
          return (
            <li key={year}>
              {count > 0 ? (
                <Link
                  href={`/play?year=${year}`}
                  className="relative block overflow-hidden rounded-2xl bg-paper p-3 pt-4 shadow-soft transition hover:-translate-y-1 hover:shadow-card"
                  data-testid={`timeline-year-${year}`}
                >
                  {body}
                </Link>
              ) : (
                <div className="relative overflow-hidden rounded-2xl bg-paper/60 p-3 pt-4 opacity-50" data-testid={`timeline-year-${year}`} aria-disabled="true">
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
