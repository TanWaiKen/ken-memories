"use client";

import { useId, useState, type ReactNode } from "react";
import { useI18n } from "../ui/I18nProvider";

/** A labelled form field with its error shown right next to it (FR6.6). */
export function Field({
  label,
  error,
  hint,
  children,
  htmlFor,
}: {
  label: string;
  error?: string | null;
  hint?: ReactNode;
  children: ReactNode;
  htmlFor: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-sm font-bold text-ink">
        {label}
      </label>
      {children}
      {hint ? <div className="text-xs text-ink-soft">{hint}</div> : null}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-sm font-semibold text-coral-dark" data-testid={`${htmlFor}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl border-2 border-sand bg-white px-3 py-2 text-ink outline-none transition focus:border-teal aria-[invalid=true]:border-coral";

/** A list of names entered one by one, with suggestions of names already used (FR6.7). */
export function ChipsInput({
  id,
  values,
  onChange,
  suggestions,
  placeholder,
}: {
  id: string;
  values: string[];
  onChange: (values: string[]) => void;
  suggestions: string[];
  placeholder: string;
}) {
  const { t } = useI18n();
  const [draft, setDraft] = useState("");
  const listId = `${useId()}-suggestions`;

  function add(raw: string) {
    const value = raw.trim();
    if (!value || values.includes(value)) {
      setDraft("");
      return;
    }
    onChange([...values, value]);
    setDraft("");
  }

  return (
    <div className="flex flex-col gap-2">
      {values.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5" data-testid={`${id}-chips`}>
          {values.map((value) => (
            <li key={value} className="flex items-center gap-1 rounded-full bg-sand px-3 py-1 text-sm font-semibold text-ink">
              {value}
              <button type="button" onClick={() => onChange(values.filter((v) => v !== value))} aria-label={t("form.remove", { name: value })} className="text-ink-soft hover:text-coral-dark">
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex gap-2">
        <input
          id={id}
          list={listId}
          value={draft}
          placeholder={placeholder}
          maxLength={80}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              add(draft);
            }
          }}
          onBlur={() => add(draft)}
          className={inputClass}
          data-testid={`${id}-input`}
        />
        <button type="button" onClick={() => add(draft)} className="rounded-xl bg-sand px-3 font-bold text-ink">
          {t("form.add")}
        </button>
      </div>
      <datalist id={listId}>
        {suggestions
          .filter((suggestion) => !values.includes(suggestion))
          .map((suggestion) => (
            <option key={suggestion} value={suggestion} />
          ))}
      </datalist>
    </div>
  );
}
