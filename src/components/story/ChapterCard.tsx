"use client";

import { motion, useReducedMotion } from "motion/react";
import { readableOn, shade, tint } from "@/lib/color";
import { displayUrl } from "@/lib/photoUrls";
import { useI18n } from "../ui/I18nProvider";

export interface ChapterCardProps {
  title: string;
  startYear: number;
  endYear: number;
  color: string;
  coverPhotoId: string | null;
  memoryCount: number;
  onContinue?: () => void;
  onBack?: () => void;
  canGoBack?: boolean;
  /** When the card only flashes by (entering a chapter backwards), hide its buttons. */
  passive?: boolean;
}

/** Full-screen chapter title card: name, years and cover photo (FR2.4). */
export function ChapterCard({
  title,
  startYear,
  endYear,
  color,
  coverPhotoId,
  memoryCount,
  onContinue,
  onBack,
  canGoBack = true,
  passive = false,
}: ChapterCardProps) {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();
  const text = readableOn(color);
  const years = startYear === endYear ? String(startYear) : `${startYear} – ${endYear}`;
  const enter = reduceMotion ? false : { opacity: 0, y: 24 };

  return (
    <motion.section
      role="dialog"
      aria-modal="false"
      aria-labelledby="chapter-card-title"
      data-testid="chapter-card"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reduceMotion ? undefined : { opacity: 0 }}
      transition={{ duration: 0.45 }}
      className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden px-4 py-10"
      style={{ background: `radial-gradient(circle at 30% 20%, ${tint(color, 0.35)} 0%, ${color} 45%, ${shade(color, 0.35)} 100%)`, color: text }}
    >
      {coverPhotoId ? (
        <img
          src={displayUrl(coverPhotoId)}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-xl"
        />
      ) : null}
      <div className="relative flex w-full max-w-3xl flex-col items-center gap-6 text-center md:flex-row md:text-left">
        {coverPhotoId ? (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, rotate: -8, scale: 0.9 }}
            animate={{ opacity: 1, rotate: -3, scale: 1 }}
            transition={{ delay: 0.15, type: "spring", stiffness: 140, damping: 14 }}
            className="w-48 shrink-0 rounded-sm bg-white p-2.5 pb-8 shadow-card sm:w-60"
          >
            <img src={displayUrl(coverPhotoId)} alt={title} className="aspect-[4/5] w-full rounded-[2px] object-cover" />
          </motion.div>
        ) : null}
        <div className="flex flex-col items-center gap-3 md:items-start">
          <motion.p initial={enter} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-sm font-bold uppercase tracking-[0.3em] opacity-80">
            {years}
          </motion.p>
          <motion.h2
            id="chapter-card-title"
            initial={enter}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
            className="font-display text-4xl font-black leading-tight drop-shadow-sm sm:text-6xl"
          >
            {title}
          </motion.h2>
          <motion.p initial={enter} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.34 }} className="text-lg opacity-90">
            {t("story.chapterMemories", { count: memoryCount })}
          </motion.p>
          {passive ? null : (
            <motion.div initial={enter} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.46 }} className="mt-4 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onBack}
                disabled={!canGoBack}
                data-testid="chapter-card-back"
                className="rounded-full border-2 border-current px-5 py-2.5 font-bold opacity-80 transition hover:opacity-100 disabled:opacity-30"
              >
                ← {t("story.back")}
              </button>
              <button
                type="button"
                onClick={onContinue}
                autoFocus
                data-testid="chapter-card-continue"
                className="rounded-full bg-white px-6 py-2.5 font-bold text-ink shadow-card transition hover:-translate-y-0.5"
              >
                {t("story.enterChapter")} →
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
