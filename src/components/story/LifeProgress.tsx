"use client";

import type { ProgressSegment } from "@/lib/domain/timeline";
import { useI18n } from "../ui/I18nProvider";

/** Whole-life bar from birth to today with chapter segments and a marker (FR2.5). */
export function LifeProgress({
  segments,
  position,
  birthYear,
  currentYear,
}: {
  segments: ProgressSegment[];
  position: number;
  birthYear: number;
  currentYear: number;
}) {
  const { t } = useI18n();
  const percent = Math.round(position * 100);
  return (
    <div className="w-full" data-testid="life-progress">
      <div className="mb-1 flex justify-between text-xs font-semibold text-ink-soft">
        <span>{birthYear}</span>
        <span>{t("story.progress")}</span>
        <span>{currentYear}</span>
      </div>
      <div
        role="progressbar"
        aria-label={t("story.progress")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="relative h-3 w-full overflow-visible rounded-full bg-sand"
      >
        {segments.map((segment) => (
          <div
            key={segment.id}
            title={segment.title}
            className="absolute inset-y-0 rounded-full opacity-80"
            style={{ left: `${segment.from * 100}%`, width: `${(segment.to - segment.from) * 100}%`, background: segment.color }}
          />
        ))}
        <div
          className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-coral shadow-soft transition-[left] duration-700 ease-out"
          style={{ left: `${percent}%` }}
          data-testid="life-progress-marker"
        />
      </div>
    </div>
  );
}
