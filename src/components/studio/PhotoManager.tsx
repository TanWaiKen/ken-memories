"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type DragEvent } from "react";
import type { ActionResult } from "@/lib/actions/result";
import { thumbUrl } from "@/lib/photoUrls";
import { useI18n } from "../ui/I18nProvider";

export interface ManagedPhoto {
  id: string;
  caption: string;
}

export interface PhotoManagerActions {
  updateCaption: (photoId: string, caption: string) => Promise<ActionResult>;
  reorder: (memoryId: string, orderedIds: string[]) => Promise<ActionResult>;
  setCover: (memoryId: string, photoId: string) => Promise<ActionResult>;
  remove: (photoId: string) => Promise<ActionResult>;
}

/** Captions, order (drag or arrows), cover choice and deletion for a memory's photos (FR6.5). */
export function PhotoManager({
  memoryId,
  memoryTitle,
  photos: initialPhotos,
  coverPhotoId,
  actions,
}: {
  memoryId: string;
  memoryTitle: string;
  photos: ManagedPhoto[];
  coverPhotoId: string | null;
  actions: PhotoManagerActions;
}) {
  const { t, tm } = useI18n();
  const router = useRouter();
  const [photos, setPhotos] = useState(initialPhotos);
  const [cover, setCover] = useState(coverPhotoId);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [seen, setSeen] = useState(initialPhotos);

  // New uploads arrive through a server refresh: take the server's list when it changes.
  if (seen !== initialPhotos) {
    setSeen(initialPhotos);
    setPhotos(initialPhotos);
    setCover(coverPhotoId);
  }

  function run(work: () => Promise<ActionResult>, rollback: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await work();
      if (!result.ok) {
        rollback();
        setError(tm(Object.values(result.errors)[0] ?? "errors.saveFailed", result.vars));
      } else {
        router.refresh();
      }
    });
  }

  function saveOrder(next: ManagedPhoto[]) {
    const previous = photos;
    setPhotos(next);
    run(
      () => actions.reorder(memoryId, next.map((photo) => photo.id)),
      () => setPhotos(previous),
    );
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    [next[index], next[target]] = [next[target], next[index]];
    saveOrder(next);
  }

  function onDrop(event: DragEvent<HTMLLIElement>, targetId: string) {
    event.preventDefault();
    if (!dragging || dragging === targetId) return;
    const next = photos.filter((photo) => photo.id !== dragging);
    const moved = photos.find((photo) => photo.id === dragging);
    const targetIndex = next.findIndex((photo) => photo.id === targetId);
    if (!moved || targetIndex < 0) return;
    next.splice(targetIndex, 0, moved);
    setDragging(null);
    saveOrder(next);
  }

  function saveCaption(photo: ManagedPhoto, caption: string) {
    if (caption === photo.caption) return;
    const previous = photos;
    setPhotos(photos.map((p) => (p.id === photo.id ? { ...p, caption } : p)));
    run(
      () => actions.updateCaption(photo.id, caption),
      () => setPhotos(previous),
    );
  }

  function chooseCover(photoId: string) {
    const previous = cover;
    setCover(photoId);
    run(
      () => actions.setCover(memoryId, photoId),
      () => setCover(previous),
    );
  }

  function remove(photoId: string) {
    if (!window.confirm(t("photos.confirmDelete"))) return;
    const previous = photos;
    setPhotos(photos.filter((photo) => photo.id !== photoId));
    run(
      () => actions.remove(photoId),
      () => setPhotos(previous),
    );
  }

  const effectiveCover = cover ?? photos[0]?.id ?? null;

  return (
    <section className="rounded-2xl bg-white/70 p-4 shadow-soft" data-testid="photo-manager" aria-busy={pending}>
      <h3 className="font-display text-lg font-black text-ink">{t("photos.title")}</h3>
      <p className="text-sm text-ink-soft">{t("photos.dragHint")}</p>
      {error ? (
        <p role="alert" className="mt-2 rounded-lg bg-coral/10 px-3 py-2 text-sm font-semibold text-coral-dark">
          {error}
        </p>
      ) : null}
      {photos.length === 0 ? (
        <p className="mt-3 text-ink-soft">{t("photos.empty")}</p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo, index) => (
            <li
              key={photo.id}
              draggable
              onDragStart={() => setDragging(photo.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => onDrop(event, photo.id)}
              onDragEnd={() => setDragging(null)}
              className={`flex gap-3 rounded-xl bg-paper p-2 shadow-soft ${dragging === photo.id ? "opacity-50" : ""}`}
              data-testid="photo-manager-item"
            >
              <img src={thumbUrl(photo.id)} alt={photo.caption || memoryTitle} className="h-24 w-24 shrink-0 cursor-grab rounded-lg object-cover" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <label className="text-xs font-bold text-ink-soft">
                  {t("photos.caption")}
                  <input
                    type="text"
                    defaultValue={photo.caption}
                    maxLength={300}
                    onBlur={(event) => saveCaption(photo, event.target.value.trim())}
                    className="mt-0.5 w-full rounded-lg border border-sand bg-white px-2 py-1 text-sm font-normal text-ink"
                    data-testid="photo-manager-caption"
                  />
                </label>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={t("photos.moveUp")} className="rounded-full bg-sand px-2 py-1 disabled:opacity-30" data-testid="photo-manager-up">
                    ↑
                  </button>
                  <button type="button" onClick={() => move(index, 1)} disabled={index === photos.length - 1} aria-label={t("photos.moveDown")} className="rounded-full bg-sand px-2 py-1 disabled:opacity-30" data-testid="photo-manager-down">
                    ↓
                  </button>
                  {effectiveCover === photo.id ? (
                    <span className="rounded-full bg-amber/30 px-2 py-1 font-bold text-coral-dark">★ {t("photos.cover")}</span>
                  ) : (
                    <button type="button" onClick={() => chooseCover(photo.id)} className="rounded-full bg-white px-2 py-1 font-bold text-ink shadow-soft" data-testid="photo-manager-cover">
                      ☆ {t("photos.setCover")}
                    </button>
                  )}
                  <button type="button" onClick={() => remove(photo.id)} className="ml-auto rounded-full px-2 py-1 font-bold text-coral-dark hover:bg-coral/10" data-testid="photo-manager-delete">
                    {t("photos.delete")}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
