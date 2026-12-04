"use client";

import Link from "next/link";
import { DEFAULT_LOOK, type CharacterLook } from "@/lib/domain/themes";
import { Character } from "../story/Character";
import { useI18n } from "./I18nProvider";

/** Friendly "no memories yet" screen with a link to the Studio (FR2.6). */
export function EmptyState({ look = DEFAULT_LOOK }: { look?: CharacterLook }) {
  const { t } = useI18n();
  return (
    <section className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-3xl bg-paper p-8 text-center shadow-card" data-testid="empty-state">
      <div className="relative">
        <span className="absolute -left-6 top-2 text-2xl" aria-hidden="true">
          ✦
        </span>
        <span className="absolute -right-4 top-10 text-xl text-amber" aria-hidden="true">
          ✦
        </span>
        <Character age={2} look={look} height={130} label="" />
      </div>
      <h2 className="font-display text-2xl font-black text-ink">{t("empty.heading")}</h2>
      <p className="text-ink-soft">{t("empty.body")}</p>
      <Link
        href="/studio/memories/new"
        className="rounded-full bg-coral px-6 py-3 font-bold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-coral-dark"
        data-testid="empty-state-cta"
      >
        {t("empty.cta")}
      </Link>
    </section>
  );
}
