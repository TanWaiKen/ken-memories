"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import type { ActionResult } from "@/lib/actions/result";
import { SCENE_THEMES, type SceneTheme } from "@/lib/domain/themes";
import { chapterSchema, parseWith, type ChapterInput } from "@/lib/domain/validation";
import { backgroundUrl, thumbUrl } from "@/lib/photoUrls";
import { THEME_ART } from "../story/sceneArt";
import { Scene } from "../story/Scene";
import { useI18n } from "../ui/I18nProvider";
import { Field, inputClass } from "./fields";
import { UploadError, uploadChapterBackground } from "./uploadClient";

const CHAPTER_COLORS = ["#f4a261", "#e9c46a", "#2a9d8f", "#8e7dbe", "#e76f51", "#ef476f", "#118ab2", "#6a994e", "#9c8f80"];

export interface ChapterFormChapter {
  id: string;
  title: string;
  startYear: number;
  endYear: number;
  color: string;
  theme: SceneTheme;
  coverPhotoId: string | null;
  backgroundVersion: string | null;
}

export interface ChapterFormActions {
  create: (input: ChapterInput) => Promise<ActionResult<{ id: string }>>;
  update: (id: string, input: ChapterInput) => Promise<ActionResult>;
  remove: (id: string) => Promise<ActionResult>;
  removeBackground: (id: string) => Promise<ActionResult>;
}

/** Create or edit a chapter: title, years, colour, scene theme, cover and background picture (FR6.2, FR8.7). */
export function ChapterForm({
  chapter,
  photoChoices,
  actions,
  defaultStartYear,
  onCreated,
}: {
  chapter?: ChapterFormChapter;
  photoChoices: Array<{ id: string; memoryTitle: string; memoryDate: string }>;
  actions: ChapterFormActions;
  defaultStartYear?: number;
  onCreated?: () => void;
}) {
  const { t, tm } = useI18n();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(chapter?.title ?? "");
  const [startYear, setStartYear] = useState(String(chapter?.startYear ?? defaultStartYear ?? new Date().getFullYear()));
  const [endYear, setEndYear] = useState(String(chapter?.endYear ?? defaultStartYear ?? new Date().getFullYear()));
  const [color, setColor] = useState(chapter?.color ?? CHAPTER_COLORS[0]);
  const [theme, setTheme] = useState<SceneTheme>(chapter?.theme ?? "home");
  const [coverPhotoId, setCoverPhotoId] = useState(chapter?.coverPhotoId ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [vars, setVars] = useState<Record<string, string> | undefined>();
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const idPrefix = chapter ? `chapter-${chapter.id}` : "chapter-new";

  function input(): Record<string, unknown> {
    return { title, startYear, endYear, color, theme, coverPhotoId: coverPhotoId || null };
  }

  function showResult(result: ActionResult<unknown>): boolean {
    if (result.ok) return true;
    setErrors(result.errors);
    setVars(result.vars);
    return false;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    const checked = parseWith(chapterSchema, input());
    if (!checked.ok) {
      setErrors(checked.errors);
      setVars(undefined);
      return;
    }
    setErrors({});
    startTransition(async () => {
      if (chapter) {
        if (!showResult(await actions.update(chapter.id, checked.value))) return;
        setSaved(true);
      } else {
        if (!showResult(await actions.create(checked.value))) return;
        setTitle("");
        onCreated?.();
      }
      router.refresh();
    });
  }

  function remove() {
    if (!chapter || !window.confirm(t("studio.confirmDeleteChapter"))) return;
    startTransition(async () => {
      if (showResult(await actions.remove(chapter.id))) router.refresh();
    });
  }

  function uploadBackground(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !chapter) return;
    setErrors({});
    startTransition(async () => {
      try {
        await uploadChapterBackground(chapter.id, file);
        router.refresh();
      } catch (error) {
        console.error("Background upload failed", error);
        setErrors({ background: error instanceof UploadError ? error.messageKey : "errors.saveFailed" });
      }
    });
  }

  function removeBackground() {
    if (!chapter) return;
    startTransition(async () => {
      if (showResult(await actions.removeBackground(chapter.id))) router.refresh();
    });
  }

  const error = (field: string) => (errors[field] ? tm(errors[field], vars) : null);
  const background = chapter?.backgroundVersion ? backgroundUrl(chapter.id, chapter.backgroundVersion) : null;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4" data-testid={chapter ? "chapter-form" : "chapter-form-new"}>
      <Field label={t("studio.chapterTitle")} htmlFor={`${idPrefix}-title`} error={error("title")}>
        <input id={`${idPrefix}-title`} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} className={inputClass} aria-invalid={Boolean(errors.title)} data-testid="chapter-form-title" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("studio.startYear")} htmlFor={`${idPrefix}-start`} error={error("startYear")}>
          <input id={`${idPrefix}-start`} type="number" inputMode="numeric" value={startYear} onChange={(e) => setStartYear(e.target.value)} className={inputClass} aria-invalid={Boolean(errors.startYear)} data-testid="chapter-form-start" />
        </Field>
        <Field label={t("studio.endYear")} htmlFor={`${idPrefix}-end`} error={error("endYear")}>
          <input id={`${idPrefix}-end`} type="number" inputMode="numeric" value={endYear} onChange={(e) => setEndYear(e.target.value)} className={inputClass} aria-invalid={Boolean(errors.endYear)} data-testid="chapter-form-end" />
        </Field>
      </div>

      <fieldset>
        <legend className="mb-1 text-sm font-bold text-ink">{t("studio.color")}</legend>
        <div className="flex flex-wrap items-center gap-1.5">
          {CHAPTER_COLORS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setColor(option)}
              aria-label={option}
              aria-pressed={color === option}
              className={`h-8 w-8 rounded-full border-2 shadow-soft ${color === option ? "scale-110 border-ink" : "border-white"}`}
              style={{ background: option }}
            />
          ))}
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label={t("studio.color")} className="h-8 w-10 cursor-pointer rounded-lg bg-transparent" />
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-1 text-sm font-bold text-ink">{t("studio.theme")}</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {SCENE_THEMES.map((option) => {
            const art = THEME_ART[option];
            return (
              <button
                key={option}
                type="button"
                onClick={() => setTheme(option)}
                aria-pressed={theme === option}
                className={`overflow-hidden rounded-xl border-2 text-xs font-bold ${theme === option ? "border-ink" : "border-transparent"}`}
                data-testid={`chapter-theme-${option}`}
              >
                <span className="block h-10" style={{ background: `linear-gradient(${art.sky[0]}, ${art.sky[2]})` }} aria-hidden="true" />
                <span className="block bg-white py-1 text-ink">{t(`theme.${option}` as const)}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-2 h-36 overflow-hidden rounded-xl">
          <Scene theme={theme} worldWidth={1200} backgroundSrc={background} className="h-full w-full" label={t(`theme.${theme}` as const)} />
        </div>
      </fieldset>

      {chapter ? (
        <>
          <Field label={t("studio.coverPhoto")} htmlFor={`${idPrefix}-cover`}>
            <div className="flex items-center gap-3">
              <select id={`${idPrefix}-cover`} value={coverPhotoId} onChange={(e) => setCoverPhotoId(e.target.value)} className={inputClass} data-testid="chapter-form-cover">
                <option value="">{t("studio.noCover")}</option>
                {photoChoices.map((photo, i) => (
                  <option key={photo.id} value={photo.id}>
                    {photo.memoryTitle} ({photo.memoryDate.slice(0, 4)}) #{i + 1}
                  </option>
                ))}
              </select>
              {coverPhotoId ? <img src={thumbUrl(coverPhotoId)} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" /> : null}
            </div>
          </Field>

          <div className="flex flex-col gap-1">
            <span className="text-sm font-bold text-ink">{t("studio.background")}</span>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => fileRef.current?.click()} disabled={pending} className="rounded-full bg-sand px-4 py-2 text-sm font-bold text-ink" data-testid="chapter-form-background">
                {t("studio.uploadBackground")}
              </button>
              {background ? (
                <>
                  <span className="text-sm text-ink-soft">{t("studio.hasBackground")}</span>
                  <button type="button" onClick={removeBackground} disabled={pending} className="text-sm font-bold text-coral-dark underline">
                    {t("studio.removeBackground")}
                  </button>
                </>
              ) : null}
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={uploadBackground} />
            </div>
            {error("background") ? <p role="alert" className="text-sm font-semibold text-coral-dark">{error("background")}</p> : null}
          </div>
        </>
      ) : null}

      {error("form") ? <p role="alert" className="font-semibold text-coral-dark">{error("form")}</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="rounded-full bg-coral px-5 py-2.5 font-bold text-white shadow-soft hover:bg-coral-dark disabled:opacity-60" data-testid="chapter-form-save">
          {pending ? t("studio.saving") : chapter ? t("studio.save") : t("studio.addChapter")}
        </button>
        {saved ? <span className="font-semibold text-teal">✓ {t("studio.saved")}</span> : null}
        {chapter ? (
          <button type="button" onClick={remove} disabled={pending} className="ml-auto rounded-full px-4 py-2 font-bold text-coral-dark hover:bg-coral/10" data-testid="chapter-form-delete">
            {t("studio.delete")}
          </button>
        ) : null}
      </div>
    </form>
  );
}
