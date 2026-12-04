"use client";

import { thumbUrl } from "@/lib/photoUrls";
import { useI18n } from "../ui/I18nProvider";

export interface PhotoFrameProps {
  memoryId: string;
  title: string;
  dateLabel: string;
  coverPhotoId: string | null;
  /** World x of the frame's centre. */
  x: number;
  near: boolean;
  visited: boolean;
  onOpen: (memoryId: string) => void;
  frameColor: string;
}

/**
 * A memory's cover photo in a frame on a wooden stand, placed along an
 * explore space (FR8.4). Glows when the character is close; a tick marks
 * memories already opened (FR8.6).
 */
export function PhotoFrame({ memoryId, title, dateLabel, coverPhotoId, x, near, visited, onOpen, frameColor }: PhotoFrameProps) {
  const { t } = useI18n();
  return (
    <div className="absolute bottom-[68px] w-[150px] -translate-x-1/2 sm:w-[170px]" style={{ left: x }}>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onOpen(memoryId);
        }}
        onPointerDown={(event) => event.stopPropagation()}
        aria-label={`${title}, ${dateLabel}${visited ? `, ${t("explore.visited")}` : ""}`}
        data-testid="explore-frame"
        data-memory-id={memoryId}
        data-near={near ? "true" : "false"}
        className={`relative block w-full rounded-md p-2 shadow-card transition-transform duration-300 ${near ? "-translate-y-2 scale-105" : ""}`}
        style={{
          background: `linear-gradient(145deg, ${frameColor}, #8a5a35)`,
          boxShadow: near ? "0 0 0 4px #fff7d6, 0 0 32px 10px rgb(255 214 102 / 0.65)" : undefined,
        }}
      >
        <span className="block bg-paper p-1.5">
          {coverPhotoId ? (
            <img src={thumbUrl(coverPhotoId)} alt={title} loading="lazy" draggable={false} className="aspect-[4/3] w-full object-cover" />
          ) : (
            <span className="flex aspect-[4/3] w-full items-center justify-center bg-sand text-3xl" aria-hidden="true">
              ✿
            </span>
          )}
        </span>
        {visited ? (
          <span
            className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-teal text-sm font-black text-white shadow-soft"
            data-testid="explore-frame-visited"
            aria-hidden="true"
          >
            ✓
          </span>
        ) : null}
      </button>
      <div className="mx-auto h-[52px] w-2 rounded-b bg-[#7a5537]" aria-hidden="true" />
      <p
        className={`pointer-events-none absolute -bottom-[60px] left-1/2 w-[190px] -translate-x-1/2 rounded-lg bg-white/90 px-2 py-1 text-center text-xs font-bold text-ink shadow-soft transition-opacity ${
          near ? "opacity-100" : "opacity-0"
        }`}
      >
        {title}
      </p>
    </div>
  );
}
