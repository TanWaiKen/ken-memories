import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ChapterForm } from "@/components/studio/ChapterForm";
import { LookPicker } from "@/components/studio/LookPicker";
import { ProfileForm } from "@/components/studio/ProfileForm";
import { MemoryListItem } from "@/components/ui/MemoryListItem";
import { todayIso } from "@/lib/domain/dates";
import { loadStudioData } from "@/lib/data";
import { getTranslator } from "@/lib/i18n/server";
import {
  createChapterAction,
  deleteChapterAction,
  removeChapterBackgroundAction,
  saveLookAction,
  saveProfileAction,
  updateChapterAction,
} from "./actions";

export const metadata: Metadata = { title: "Studio" };

function Card({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-3xl bg-paper p-5 shadow-card sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-black text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const chapterActions = {
  create: createChapterAction,
  update: updateChapterAction,
  remove: deleteChapterAction,
  removeBackground: removeChapterBackgroundAction,
};

/** Ken's editor (FR6, FR8.7). */
export default async function StudioPage() {
  const [data, { t, locale }] = await Promise.all([loadStudioData(), getTranslator()]);
  const today = todayIso();
  const lastEnd = data.chapters.reduce((max, chapter) => Math.max(max, chapter.endYear), 0);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-4xl font-black text-ink">{t("studio.title")}</h1>
        <p className="mt-1 text-ink-soft">{t("studio.subtitle")}</p>
      </header>

      <Card
        title={t("studio.memories")}
        action={
          <Link href="/studio/memories/new" className="rounded-full bg-coral px-5 py-2.5 font-bold text-white shadow-soft hover:bg-coral-dark" data-testid="studio-new-memory">
            + {t("studio.newMemory")}
          </Link>
        }
      >
        {data.memories.length === 0 ? (
          <p className="text-ink-soft">{t("studio.noMemories")}</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" data-testid="studio-memories">
            {data.memories.map((memory) => (
              <li key={memory.id}>
                <MemoryListItem memory={memory} locale={locale} href={`/studio/memories/${memory.id}`} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("studio.profile")}>
          <ProfileForm displayName={data.profile.displayName} birthDate={data.profile.birthDate} today={today} onSave={saveProfileAction} />
        </Card>
        <Card title={t("studio.look")}>
          <LookPicker look={data.profile.look} onSave={saveLookAction} />
        </Card>
      </div>

      <Card title={t("studio.chapters")}>
        <p className="-mt-2 mb-4 text-sm text-ink-soft">{t("studio.chaptersHint")}</p>
        <ul className="flex flex-col gap-3" data-testid="studio-chapters">
          {data.chapters.map((chapter) => (
            <li key={chapter.id}>
              <details className="group rounded-2xl bg-white/80 shadow-soft">
                <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
                  <span className="h-4 w-4 shrink-0 rounded-full" style={{ background: chapter.color }} aria-hidden="true" />
                  <span className="font-bold text-ink">{chapter.title}</span>
                  <span className="text-sm text-ink-soft">
                    {chapter.startYear}–{chapter.endYear}
                  </span>
                  <span className="ml-auto rounded-full bg-sand px-2 py-0.5 text-xs font-semibold text-ink-soft">{t(`theme.${chapter.theme}` as const)}</span>
                  <span className="text-ink-soft transition group-open:rotate-180" aria-hidden="true">
                    ▾
                  </span>
                </summary>
                <div className="border-t border-sand p-4">
                  <ChapterForm
                    chapter={{
                      id: chapter.id,
                      title: chapter.title,
                      startYear: chapter.startYear,
                      endYear: chapter.endYear,
                      color: chapter.color,
                      theme: chapter.theme,
                      coverPhotoId: chapter.coverPhotoId,
                      backgroundVersion: chapter.backgroundPhotoKey ? chapter.updatedAt.getTime().toString(36) : null,
                    }}
                    photoChoices={data.photoChoices[chapter.id] ?? []}
                    actions={chapterActions}
                  />
                </div>
              </details>
            </li>
          ))}
          <li>
            <details className="rounded-2xl border-2 border-dashed border-amber/60 bg-white/50">
              <summary className="cursor-pointer list-none p-4 font-bold text-coral-dark" data-testid="studio-new-chapter">
                + {t("studio.newChapter")}
              </summary>
              <div className="border-t border-sand p-4">
                <ChapterForm photoChoices={[]} actions={chapterActions} defaultStartYear={lastEnd > 0 ? lastEnd + 1 : undefined} />
              </div>
            </details>
          </li>
        </ul>
      </Card>
    </div>
  );
}
