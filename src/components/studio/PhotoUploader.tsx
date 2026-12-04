"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type ChangeEvent, type Ref } from "react";
import { isAllowedImageType } from "@/lib/domain/validation";
import { useI18n } from "../ui/I18nProvider";
import { readTakenAt } from "./imageResize";
import { UploadError, uploadMemoryPhoto } from "./uploadClient";

type Status = "queued" | "uploading" | "done" | "failed";

interface Item {
  key: string;
  file: File;
  status: Status;
  progress: number;
  errorKey?: string;
  previewUrl: string;
}

export interface PhotoUploaderHandle {
  /** Uploads every waiting photo to the memory; returns how many were waiting. */
  start: (memoryId: string) => number;
}

export interface PhotoUploaderProps {
  /** The memory photos go to. Null while a new memory is not saved yet: photos wait (FR6.4). */
  memoryId: string | null;
  /** Called with the first photo's camera date ("YYYY-MM-DD") when there is one (FR6.4). */
  onFirstPhotoDate?: (date: string) => void;
  /** Called once every waiting photo has uploaded successfully. */
  onAllDone?: (memoryId: string) => void;
  ref?: Ref<PhotoUploaderHandle>;
}

/** Accepts images the browser can decode; HEIC is usually converted to JPEG by the phone (A3). */
function looksLikeImage(file: File): boolean {
  return isAllowedImageType(file.type) || file.type.startsWith("image/");
}

/**
 * Adds several photos at once (FR6.4): resizes each in the browser, uploads
 * one at a time with progress, and offers a retry when one fails (NFR8).
 */
export function PhotoUploader({ memoryId, onFirstPhotoDate, onAllDone, ref }: PhotoUploaderProps) {
  const { t, tm } = useI18n();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  /** Working copy for the upload loop, kept in step with `items`. */
  const queue = useRef<Item[]>([]);
  const running = useRef(false);
  const target = useRef<string | null>(memoryId);

  useEffect(() => {
    const created = queue;
    return () => created.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
  }, []);

  const update = useCallback((key: string, patch: Partial<Item>) => {
    queue.current = queue.current.map((item) => (item.key === key ? { ...item, ...patch } : item));
    setItems(queue.current);
  }, []);

  const run = useCallback(async () => {
    const memory = target.current;
    if (running.current || !memory) return;
    running.current = true;
    try {
      for (let next = queue.current.find((i) => i.status === "queued"); next; next = queue.current.find((i) => i.status === "queued")) {
        const key = next.key;
        update(key, { status: "uploading", progress: 0, errorKey: undefined });
        try {
          await uploadMemoryPhoto(memory, next.file, (progress) => update(key, { progress }));
          update(key, { status: "done", progress: 1 });
        } catch (error) {
          console.error("Photo upload failed", error);
          update(key, { status: "failed", errorKey: error instanceof UploadError ? error.messageKey : "errors.saveFailed" });
        }
      }
    } finally {
      running.current = false;
    }
    if (queue.current.length > 0 && queue.current.every((item) => item.status === "done")) {
      router.refresh();
      onAllDone?.(memory);
    } else if (queue.current.some((item) => item.status === "done")) {
      router.refresh();
    }
  }, [onAllDone, router, update]);

  useImperativeHandle(
    ref,
    () => ({
      start(id: string) {
        target.current = id;
        const waiting = queue.current.filter((item) => item.status === "queued").length;
        void run();
        return waiting;
      },
    }),
    [run],
  );

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    const stamp = Date.now();
    const added: Item[] = files.map((file, i) => {
      const ok = looksLikeImage(file);
      return {
        key: `${stamp}-${i}-${file.name}`,
        file,
        status: ok ? "queued" : "failed",
        progress: 0,
        errorKey: ok ? undefined : "errors.notImage",
        previewUrl: URL.createObjectURL(file),
      };
    });
    queue.current = [...queue.current, ...added];
    setItems(queue.current);
    if (memoryId) target.current = memoryId;
    void run();
    const first = added.find((item) => item.status === "queued");
    if (first && onFirstPhotoDate) {
      const taken = await readTakenAt(first.file);
      if (taken) onFirstPhotoDate(taken.date);
    }
  }

  function retry(key: string) {
    update(key, { status: "queued", progress: 0, errorKey: undefined });
    void run();
  }

  function remove(key: string) {
    queue.current = queue.current.filter((item) => item.key !== key || item.status === "uploading");
    setItems(queue.current);
  }

  const waitingWithoutMemory = !memoryId && items.some((item) => item.status === "queued");

  return (
    <section className="rounded-2xl border-2 border-dashed border-amber/60 bg-white/70 p-4" data-testid="photo-uploader">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-black text-ink">{t("upload.title")}</h3>
          <p className="text-sm text-ink-soft">{t("upload.hint")}</p>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-full bg-teal px-5 py-2.5 font-bold text-white shadow-soft hover:brightness-110"
          data-testid="photo-uploader-choose"
        >
          + {t("upload.choose")}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          multiple
          className="sr-only"
          onChange={choose}
          data-testid="photo-uploader-input"
          tabIndex={-1}
          aria-hidden="true"
        />
      </div>
      {waitingWithoutMemory ? <p className="mt-2 text-sm font-semibold text-coral-dark">{t("upload.afterSave")}</p> : null}
      {items.length > 0 ? (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4" data-testid="photo-uploader-list">
          {items.map((item) => (
            <li key={item.key} className="overflow-hidden rounded-xl bg-paper shadow-soft" data-testid="photo-uploader-item" data-status={item.status}>
              <img src={item.previewUrl} alt="" className="aspect-square w-full object-cover" />
              <div className="space-y-1 p-2 text-xs">
                {item.status === "uploading" ? (
                  <>
                    <p className="font-semibold text-ink">{t("upload.uploading", { percent: Math.round(item.progress * 100) })}</p>
                    <div className="h-1.5 overflow-hidden rounded-full bg-sand">
                      <div className="h-full bg-teal transition-[width]" style={{ width: `${Math.round(item.progress * 100)}%` }} />
                    </div>
                  </>
                ) : null}
                {item.status === "queued" ? <p className="text-ink-soft">{t("upload.queued")}</p> : null}
                {item.status === "done" ? <p className="font-semibold text-teal">✓ {t("upload.done")}</p> : null}
                {item.status === "failed" ? (
                  <div role="alert">
                    <p className="font-semibold text-coral-dark">{t("upload.failed")}</p>
                    <p className="text-ink-soft">{tm(item.errorKey ?? "errors.saveFailed")}</p>
                    <div className="mt-1 flex gap-2">
                      {item.errorKey !== "errors.notImage" ? (
                        <button type="button" onClick={() => retry(item.key)} className="font-bold text-teal underline" data-testid="photo-uploader-retry">
                          {t("upload.retry")}
                        </button>
                      ) : null}
                      <button type="button" onClick={() => remove(item.key)} className="font-bold text-ink-soft underline">
                        {t("upload.remove")}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
