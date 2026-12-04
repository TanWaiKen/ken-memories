"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import type { CharacterLook } from "@/lib/domain/themes";
import { formatBirthDate } from "@/lib/i18n/format";
import { EmptyState } from "../ui/EmptyState";
import { useI18n } from "../ui/I18nProvider";
import { Character } from "./Character";
import { useLastMemory } from "./progressStore";

export interface TitleScreenProps {
  displayName: string;
  birthDate: string;
  look: CharacterLook;
  memoryCount: number;
  chapterCount: number;
}

const LINEUP_AGES = [3, 9, 15, 22];

/** Title screen (FR2.1): name, birth date, "Start from birth" and "Continue". */
export function TitleScreen({ displayName, birthDate, look, memoryCount, chapterCount }: TitleScreenProps) {
  const { t, locale } = useI18n();
  const reduceMotion = useReducedMotion() ?? false;
  const saved = useLastMemory();

  if (memoryCount === 0) {
    return (
      <div className="py-6">
        <h1 className="mb-6 text-center font-display text-4xl font-black text-ink">{displayName}</h1>
        <EmptyState look={look} />
      </div>
    );
  }

  return (
    <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-[#ffd6a5] via-[#ffe8cc] to-paper px-5 pb-10 pt-12 text-center shadow-card sm:px-10" data-testid="title-screen">
      <div className="pointer-events-none absolute -left-10 top-6 h-40 w-40 rounded-full bg-white/40 blur-2xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-8 bottom-24 h-48 w-48 rounded-full bg-amber/30 blur-3xl" aria-hidden="true" />

      <motion.p
        initial={reduceMotion ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-sm font-bold uppercase tracking-[0.35em] text-coral-dark"
      >
        {t("app.name")}
      </motion.p>
      <motion.h1
        initial={reduceMotion ? false : { opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 14 }}
        className="mt-3 font-display text-5xl font-black leading-none text-ink drop-shadow-sm sm:text-7xl"
      >
        {displayName}
      </motion.h1>
      <p className="mt-3 text-lg font-semibold text-ink-soft">{t("title.born", { date: formatBirthDate(birthDate, locale) })}</p>
      <p className="mt-1 text-sm text-ink-soft">{t("title.stats", { memories: memoryCount, chapters: chapterCount })}</p>

      <div className="mx-auto mt-8 flex max-w-xl items-end justify-center gap-1 sm:gap-4" aria-hidden="true">
        {LINEUP_AGES.map((age, i) => (
          <motion.div
            key={age}
            initial={reduceMotion ? false : { opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 * i, duration: 0.5 }}
          >
            <Character age={age} look={look} walking reducedMotion={reduceMotion} height={110 + i * 12} label="" />
          </motion.div>
        ))}
      </div>
      <div className="mx-auto h-3 max-w-xl rounded-full bg-[#a7c97e]" aria-hidden="true" />

      <p className="mx-auto mt-6 max-w-md text-ink-soft">{t("title.howTo")}</p>

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          href="/play"
          className="rounded-full bg-coral px-8 py-4 text-lg font-black text-white shadow-card transition hover:-translate-y-0.5 hover:bg-coral-dark"
          data-testid="title-start"
        >
          ▶ {t("title.start")}
        </Link>
        {saved ? (
          <Link
            href={`/play?memory=${encodeURIComponent(saved.id)}`}
            className="flex flex-col rounded-full bg-white px-7 py-3 font-bold text-ink shadow-soft transition hover:-translate-y-0.5"
            data-testid="title-continue"
          >
            {t("title.continue")}
            <span className="max-w-[16rem] truncate text-xs font-semibold text-ink-soft">{t("title.continueHint", { title: saved.title })}</span>
          </Link>
        ) : null}
      </div>
    </section>
  );
}
