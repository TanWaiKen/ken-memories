"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import type { ActionResult } from "@/lib/actions/result";
import type { DatePrecision } from "@/lib/domain/dates";
import { memorySchema, parseWith, STORY_MAX, TITLE_MAX } from "@/lib/domain/validation";
import { useI18n } from "../ui/I18nProvider";
import { ChipsInput, Field, inputClass } from "./fields";
import { PhotoUploader, type PhotoUploaderHandle } from "./PhotoUploader";

export interface MemoryFormValues {
  title: string;
  date: string;
  datePrecision: DatePrecision;
  story: string;
  place: string | null;
  people: string[];
  tags: string[];
}

export interface MemoryFormProps {
  mode: "create" | "edit";
  memoryId?: string;
  initial?: MemoryFormValues;
  birthDate: string;
  today: string;
  suggestions: { places: string[]; people: string[]; tags: string[] };
  onCreate?: (input: MemoryFormValues) => Promise<ActionResult<{ id: string }>>;
  onUpdate?: (id: string, input: MemoryFormValues) => Promise<ActionResult>;
  onDelete?: (id: string) => Promise<ActionResult>;
}

/** The date input's own value for a precision: "YYYY-MM-DD", "YYYY-MM" or "YYYY". */
function inputValueFor(date: string, precision: DatePrecision): string {
  if (!date) return "";
  if (precision === "year") return date.slice(0, 4);
  if (precision === "month") return date.slice(0, 7);
  return date.slice(0, 10);
}

function isoFromInput(value: string, precision: DatePrecision): string {
  if (!value) return "";
  if (precision === "year") return /^\d{4}$/.test(value) ? `${value}-01-01` : value;
  if (precision === "month") return /^\d{4}-\d{2}$/.test(value) ? `${value}-01` : value;
  return value;
}

/** Creates or edits a memory with field-level errors (FR6.3, FR6.6) and suggestions (FR6.7). */
export function MemoryForm({ mode, memoryId, initial, birthDate, today, suggestions, onCreate, onUpdate, onDelete }: MemoryFormProps) {
  const { t, tm } = useI18n();
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [precision, setPrecision] = useState<DatePrecision>(initial?.datePrecision ?? "day");
  const [dateInput, setDateInput] = useState(initial ? inputValueFor(initial.date, initial.datePrecision) : "");
  const [story, setStory] = useState(initial?.story ?? "");
  const [place, setPlace] = useState(initial?.place ?? "");
  const [people, setPeople] = useState<string[]>(initial?.people ?? []);
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorVars, setErrorVars] = useState<Record<string, string> | undefined>();
  const [saved, setSaved] = useState(false);
  const [prefilled, setPrefilled] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const uploader = useRef<PhotoUploaderHandle>(null);

  const dateInputRef = useRef(dateInput);
  useEffect(() => {
    dateInputRef.current = dateInput;
  }, [dateInput]);

  const onFirstPhotoDate = useCallback((date: string) => {
    if (dateInputRef.current) return;
    setPrecision("day");
    setDateInput(date);
    setPrefilled(true);
  }, []);

  const goToEditor = useCallback((id: string) => router.push(`/studio/memories/${id}`), [router]);

  function values(): MemoryFormValues {
    return {
      title,
      date: isoFromInput(dateInput, precision),
      datePrecision: precision,
      story,
      place: place.trim() ? place.trim() : null,
      people,
      tags,
    };
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    const input = values();
    const checked = parseWith(memorySchema({ birthDate, today }), input);
    if (!checked.ok) {
      setErrors(checked.errors);
      setErrorVars(undefined);
      return;
    }
    setErrors({});
    startTransition(async () => {
      if (mode === "create" && onCreate) {
        const result = await onCreate(input);
        if (!result.ok) {
          setErrors(result.errors);
          setErrorVars(result.vars);
          return;
        }
        setCreatedId(result.data.id);
        const waiting = uploader.current?.start(result.data.id) ?? 0;
        if (waiting === 0) router.push(`/studio/memories/${result.data.id}`);
        return;
      }
      if (mode === "edit" && onUpdate && memoryId) {
        const result = await onUpdate(memoryId, input);
        if (!result.ok) {
          setErrors(result.errors);
          setErrorVars(result.vars);
          return;
        }
        setSaved(true);
        router.refresh();
      }
    });
  }

  function remove() {
    if (!memoryId || !onDelete || !window.confirm(t("form.confirmDeleteMemory"))) return;
    startTransition(async () => {
      const result = await onDelete(memoryId);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      router.push("/studio");
    });
  }

  const error = (field: string) => (errors[field] ? tm(errors[field], errorVars) : null);
  const placeListId = "memory-place-suggestions";

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5 rounded-3xl bg-paper p-5 shadow-card sm:p-7" data-testid="memory-form">
      <Field label={t("form.title")} htmlFor="memory-title" error={error("title")}>
        <input
          id="memory-title"
          value={title}
          maxLength={TITLE_MAX + 20}
          onChange={(event) => setTitle(event.target.value)}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? "memory-title-error" : undefined}
          className={inputClass}
          data-testid="memory-form-title"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-[1fr_1.2fr]">
        <Field label={t("form.precision")} htmlFor="memory-precision">
          <select
            id="memory-precision"
            value={precision}
            onChange={(event) => {
              const next = event.target.value as DatePrecision;
              setDateInput(inputValueFor(isoFromInput(dateInput, precision), next));
              setPrecision(next);
            }}
            className={inputClass}
            data-testid="memory-form-precision"
          >
            <option value="day">{t("precision.day")}</option>
            <option value="month">{t("precision.month")}</option>
            <option value="year">{t("precision.year")}</option>
          </select>
        </Field>
        <Field label={t("form.date")} htmlFor="memory-date" error={error("date")} hint={prefilled ? t("form.datePrefilled") : undefined}>
          <input
            id="memory-date"
            type={precision === "day" ? "date" : precision === "month" ? "month" : "number"}
            inputMode={precision === "year" ? "numeric" : undefined}
            min={precision === "year" ? birthDate.slice(0, 4) : precision === "month" ? birthDate.slice(0, 7) : birthDate}
            max={precision === "year" ? today.slice(0, 4) : precision === "month" ? today.slice(0, 7) : today}
            placeholder={precision === "year" ? t("form.year") : undefined}
            value={dateInput}
            onChange={(event) => setDateInput(event.target.value)}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? "memory-date-error" : undefined}
            className={inputClass}
            data-testid="memory-form-date"
          />
        </Field>
      </div>

      <Field label={t("form.story")} htmlFor="memory-story" error={error("story")} hint={t("form.charsLeft", { count: STORY_MAX - story.length })}>
        <textarea
          id="memory-story"
          value={story}
          rows={7}
          maxLength={STORY_MAX}
          onChange={(event) => setStory(event.target.value)}
          className={`${inputClass} resize-y leading-relaxed`}
          data-testid="memory-form-story"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("form.place")} htmlFor="memory-place" error={error("place")}>
          <input
            id="memory-place"
            list={placeListId}
            value={place}
            maxLength={120}
            onChange={(event) => setPlace(event.target.value)}
            className={inputClass}
            data-testid="memory-form-place"
          />
          <datalist id={placeListId}>
            {suggestions.places.map((suggestion) => (
              <option key={suggestion} value={suggestion} />
            ))}
          </datalist>
        </Field>
        <Field label={t("form.people")} htmlFor="memory-people" error={error("people")}>
          <ChipsInput id="memory-people" values={people} onChange={setPeople} suggestions={suggestions.people} placeholder={t("form.listHint")} />
        </Field>
      </div>

      <Field label={t("form.tags")} htmlFor="memory-tags" error={error("tags")}>
        <ChipsInput id="memory-tags" values={tags} onChange={setTags} suggestions={suggestions.tags} placeholder={t("form.listHint")} />
      </Field>

      {mode === "create" ? (
        <PhotoUploader ref={uploader} memoryId={createdId} onFirstPhotoDate={onFirstPhotoDate} onAllDone={goToEditor} />
      ) : null}

      {error("form") ? (
        <p role="alert" className="rounded-xl bg-coral/10 px-3 py-2 font-semibold text-coral-dark" data-testid="memory-form-error">
          {error("form")}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending || Boolean(createdId)}
          className="rounded-full bg-coral px-6 py-3 font-bold text-white shadow-soft transition hover:bg-coral-dark disabled:opacity-60"
          data-testid="memory-form-submit"
        >
          {pending ? t("studio.saving") : mode === "create" ? t("form.create") : t("form.saveChanges")}
        </button>
        {saved ? <span className="font-semibold text-teal">✓ {t("studio.saved")}</span> : null}
        {createdId ? (
          <Link href={`/studio/memories/${createdId}`} className="font-semibold text-teal underline">
            {t("studio.editMemory")} →
          </Link>
        ) : null}
        {mode === "edit" && onDelete ? (
          <button type="button" onClick={remove} disabled={pending} className="ml-auto rounded-full px-4 py-2 font-bold text-coral-dark hover:bg-coral/10" data-testid="memory-form-delete">
            {t("form.deleteMemory")}
          </button>
        ) : null}
      </div>
    </form>
  );
}
