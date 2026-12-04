"use client";

import Link from "next/link";
import { useState } from "react";
import { ageForMemory } from "@/lib/domain/age";
import { formatMemoryDate, type DatePrecision } from "@/lib/domain/dates";
import { formatAge } from "@/lib/i18n/format";
import { thumbUrl } from "@/lib/photoUrls";
import { Lightbox } from "../gallery/Lightbox";
import { useI18n } from "../ui/I18nProvider";

export interface MemoryViewProps {
  memory: {
    id: string;
    title: string;
    date: string;
    datePrecision: DatePrecision;
    story: string;
    place: string | null;
    people: string[];
    tags: string[];
  };
  photos: Array<{ id: string; caption: string }>;
  birthDate: string;
  chapterTitle: string | null;
  backHref: string;
}

/** A memory's page (FR5.1): title, date, age, chapter, place, people, tags, story and gallery. */
export function MemoryView({ memory, photos, birthDate, chapterTitle, backHref }: MemoryViewProps) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState<number | null>(null);
  const age = ageForMemory(birthDate, memory.date, memory.datePrecision);

  return (
    <article className="mx-auto max-w-4xl" data-testid="memory-view">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link href={backHref} className="rounded-full bg-white px-4 py-2 text-sm font-bold text-ink shadow-soft" data-testid="memory-back">
          ← {t("memory.backToStory")}
        </Link>
        <Link href={`/studio/memories/${memory.id}`} className="rounded-full px-4 py-2 text-sm font-bold text-ink-soft hover:bg-sand" data-testid="memory-edit">
          ✎ {t("memory.edit")}
        </Link>
      </div>

      <header className="rounded-3xl bg-paper p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
          <span className="rounded-full bg-amber/25 px-3 py-1 text-coral-dark" data-testid="memory-date">
            {formatMemoryDate(memory.date, memory.datePrecision, locale)}
          </span>
          <span className="rounded-full bg-teal/15 px-3 py-1 text-teal" data-testid="memory-age">
            {formatAge(age, locale)}
          </span>
          {chapterTitle ? (
            <span className="rounded-full bg-sand px-3 py-1 text-ink-soft">
              {t("memory.chapter")}: {chapterTitle}
            </span>
          ) : null}
        </div>
        <h1 className="mt-3 font-display text-3xl font-black leading-tight text-ink sm:text-5xl" data-testid="memory-title">
          {memory.title}
        </h1>

        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          {memory.place ? (
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-ink-soft">{t("memory.place")}</dt>
              <dd className="mt-1">
                <Link href={`/places?place=${encodeURIComponent(memory.place)}`} className="font-semibold text-ink underline decoration-amber decoration-2 underline-offset-4" data-testid="memory-place">
                  ⌖ {memory.place}
                </Link>
              </dd>
            </div>
          ) : null}
          {memory.people.length > 0 ? (
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-ink-soft">{t("memory.people")}</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5" data-testid="memory-people">
                {memory.people.map((person) => (
                  <Link key={person} href={`/people?person=${encodeURIComponent(person)}`} className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-ink shadow-soft">
                    {person}
                  </Link>
                ))}
              </dd>
            </div>
          ) : null}
          {memory.tags.length > 0 ? (
            <div className="sm:col-span-2">
              <dt className="text-xs font-bold uppercase tracking-wider text-ink-soft">{t("memory.tags")}</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                {memory.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-sand px-3 py-1 text-sm text-ink-soft">
                    #{tag}
                  </span>
                ))}
              </dd>
            </div>
          ) : null}
        </dl>

        {memory.story ? (
          <section className="mt-6">
            <h2 className="sr-only">{t("memory.story")}</h2>
            <p className="whitespace-pre-wrap text-lg leading-relaxed text-ink">{memory.story}</p>
          </section>
        ) : null}
      </header>

      <section className="mt-6" aria-labelledby="memory-photos-heading">
        <h2 id="memory-photos-heading" className="mb-3 font-display text-xl font-black text-ink">
          {t("memory.photos")}
        </h2>
        {photos.length === 0 ? (
          <p className="text-ink-soft">{t("memory.noPhotos")}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" data-testid="memory-gallery">
            {photos.map((photo, i) => (
              <li key={photo.id}>
                <button
                  type="button"
                  onClick={() => setOpen(i)}
                  aria-label={t("memory.openPhoto", { n: i + 1 })}
                  className="group block w-full overflow-hidden rounded-xl bg-white p-1.5 shadow-soft transition hover:-translate-y-0.5"
                  data-testid="memory-gallery-item"
                >
                  <img src={thumbUrl(photo.id)} alt={photo.caption || memory.title} loading="lazy" className="aspect-square w-full rounded-lg object-cover" />
                  {photo.caption ? <span className="mt-1 block truncate px-1 text-left text-xs text-ink-soft">{photo.caption}</span> : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {open !== null ? (
        <Lightbox photos={photos} index={open} fallbackAlt={memory.title} onIndexChange={setOpen} onClose={() => setOpen(null)} />
      ) : null}
    </article>
  );
}
