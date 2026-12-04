import Link from "next/link";
import type { BrowseGroup } from "@/lib/domain/browse";
import type { MessageKey } from "@/lib/i18n/dictionaries";
import { translate } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/locale";
import type { MemorySummary } from "@/lib/repo/memories";
import { MemoryListItem } from "./MemoryListItem";

/** Shared page for browsing by place or by person (FR4.1, FR4.2). */
export function BrowseView({
  kind,
  groups,
  selected,
  locale,
}: {
  kind: "places" | "people";
  groups: BrowseGroup<MemorySummary>[];
  selected: string | null;
  locale: Locale;
}) {
  const t = (key: MessageKey, vars?: Record<string, string | number>) => translate(locale, key, vars);
  const param = kind === "places" ? "place" : "person";
  const current = groups.find((group) => group.name === selected) ?? null;

  return (
    <section>
      <header className="mb-6">
        <h1 className="font-display text-4xl font-black text-ink">{t(`${kind}.title` as const)}</h1>
        <p className="mt-1 text-ink-soft">{t(`${kind}.subtitle` as const)}</p>
      </header>
      {groups.length === 0 ? (
        <p className="rounded-2xl bg-paper p-6 text-ink-soft shadow-soft">{t(`${kind}.empty` as const)}</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <ul className="flex flex-wrap content-start gap-2" data-testid={`${kind}-list`}>
            {groups.map((group) => {
              const active = group.name === current?.name;
              return (
                <li key={group.name}>
                  <Link
                    href={`/${kind}?${param}=${encodeURIComponent(group.name)}`}
                    aria-current={active ? "true" : undefined}
                    className={`flex items-center gap-2 rounded-full px-4 py-2 font-bold shadow-soft transition ${active ? "bg-ink text-cream" : "bg-paper text-ink hover:-translate-y-0.5"}`}
                    data-testid={`${kind}-item`}
                  >
                    {kind === "places" ? "⌖" : "☺"} {group.name}
                    <span className={`rounded-full px-2 text-xs ${active ? "bg-cream/20" : "bg-sand"}`}>{group.count}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div>
            {current ? (
              <>
                <h2 className="mb-3 font-display text-2xl font-black text-ink">
                  {current.name} <span className="text-base font-semibold text-ink-soft">· {t("browse.memories", { count: current.count })}</span>
                </h2>
                <ul className="flex flex-col gap-2">
                  {current.memories.map((memory) => (
                    <li key={memory.id}>
                      <MemoryListItem memory={memory} locale={locale} href={`/memory/${memory.id}?from=${kind === "places" ? "place" : "person"}:${encodeURIComponent(current.name)}`} />
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="rounded-2xl bg-paper/70 p-6 text-ink-soft">{t(`${kind}.choose` as const)}</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
