"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { displayUrl } from "@/lib/photoUrls";
import { useSwipe } from "../story/useControls";
import { useI18n } from "../ui/I18nProvider";

export interface LightboxPhoto {
  id: string;
  caption: string;
}

export interface LightboxProps {
  photos: LightboxPhoto[];
  index: number;
  /** Alt text when a photo has no caption: the memory title (NFR4). */
  fallbackAlt: string;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/**
 * Full-screen photo viewer (FR5.2): captions, previous/next with buttons,
 * arrow keys and swipe; Escape closes; focus returns to where it was.
 */
export function Lightbox({ photos, index, fallbackAlt, onIndexChange, onClose }: LightboxProps) {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const photo = photos[index];
  const hasPrev = index > 0;
  const hasNext = index < photos.length - 1;

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowLeft" && hasPrev) {
        event.preventDefault();
        onIndexChange(index - 1);
      } else if (event.key === "ArrowRight" && hasNext) {
        event.preventDefault();
        onIndexChange(index + 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hasNext, hasPrev, index, onClose, onIndexChange]);

  useSwipe(surfaceRef, {
    onSwipeLeft: () => hasNext && onIndexChange(index + 1),
    onSwipeRight: () => hasPrev && onIndexChange(index - 1),
  });

  if (!photo) return null;
  const alt = photo.caption || fallbackAlt;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("lightbox.label")}
      className="fixed inset-0 z-50 flex flex-col bg-[#1b1514]/95 text-white"
      data-testid="lightbox"
    >
      <div className="flex items-center justify-between p-3">
        <p className="text-sm font-semibold opacity-80" data-testid="lightbox-counter">
          {t("lightbox.counter", { n: index + 1, total: photos.length })}
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="rounded-full bg-white/15 px-4 py-2 font-bold hover:bg-white/25"
          data-testid="lightbox-close"
        >
          ✕ {t("lightbox.close")}
        </button>
      </div>
      <div ref={surfaceRef} className="relative flex min-h-0 flex-1 items-center justify-center px-2">
        <AnimatePresence mode="wait" initial={false}>
          <motion.img
            key={photo.id}
            src={displayUrl(photo.id)}
            alt={alt}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="max-h-full max-w-full rounded-md object-contain shadow-2xl"
            data-testid="lightbox-image"
          />
        </AnimatePresence>
        <button
          type="button"
          onClick={() => onIndexChange(index - 1)}
          disabled={!hasPrev}
          aria-label={t("lightbox.prev")}
          className="absolute left-2 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full bg-white/15 text-2xl hover:bg-white/30 disabled:opacity-20"
          data-testid="lightbox-prev"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={() => onIndexChange(index + 1)}
          disabled={!hasNext}
          aria-label={t("lightbox.next")}
          className="absolute right-2 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full bg-white/15 text-2xl hover:bg-white/30 disabled:opacity-20"
          data-testid="lightbox-next"
        >
          ›
        </button>
      </div>
      <p className="min-h-[3.5rem] px-4 py-3 text-center text-base" data-testid="lightbox-caption">
        {photo.caption}
      </p>
    </div>
  );
}
