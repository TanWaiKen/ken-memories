import Link from "next/link";
import { formatMemoryDate, type DatePrecision } from "@/lib/domain/dates";
import type { Locale } from "@/lib/i18n/locale";
import { thumbUrl } from "@/lib/photoUrls";

/** One memory in a list: thumbnail (never the display copy, NFR3), title and date. */
export function MemoryListItem({
  memory,
  locale,
  href,
}: {
  memory: { id: string; title: string; date: string; datePrecision: DatePrecision; place: string | null; coverPhotoId: string | null };
  locale: Locale;
  href?: string;
}) {
  return (
    <Link
      href={href ?? `/memory/${memory.id}`}
      className="group flex items-center gap-3 rounded-2xl bg-paper p-2.5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-card"
      data-testid="memory-list-item"
    >
      {memory.coverPhotoId ? (
        <img src={thumbUrl(memory.coverPhotoId)} alt={memory.title} loading="lazy" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
      ) : (
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-sand text-2xl text-ink-soft" aria-hidden="true">
          ✿
        </span>
      )}
      <span className="min-w-0">
        <span className="block truncate font-bold text-ink group-hover:text-coral-dark">{memory.title}</span>
        <span className="block truncate text-sm text-ink-soft">
          {formatMemoryDate(memory.date, memory.datePrecision, locale)}
          {memory.place ? ` · ${memory.place}` : ""}
        </span>
      </span>
    </Link>
  );
}
