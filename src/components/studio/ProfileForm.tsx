"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import type { ActionResult } from "@/lib/actions/result";
import { parseWith, profileSchema } from "@/lib/domain/validation";
import { useI18n } from "../ui/I18nProvider";
import { Field, inputClass } from "./fields";

/** Display name and birth date; ages everywhere follow the birth date (FR6.1). */
export function ProfileForm({
  displayName,
  birthDate,
  today,
  onSave,
}: {
  displayName: string;
  birthDate: string;
  today: string;
  onSave: (input: { displayName: string; birthDate: string }) => Promise<ActionResult>;
}) {
  const { t, tm } = useI18n();
  const router = useRouter();
  const [name, setName] = useState(displayName);
  const [birth, setBirth] = useState(birthDate);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    const input = { displayName: name, birthDate: birth };
    const checked = parseWith(profileSchema(today), input);
    if (!checked.ok) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await onSave(input);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4" data-testid="profile-form">
      <Field label={t("studio.displayName")} htmlFor="profile-name" error={errors.displayName ? tm(errors.displayName) : null}>
        <input id="profile-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} className={inputClass} aria-invalid={Boolean(errors.displayName)} data-testid="profile-form-name" />
      </Field>
      <Field label={t("studio.birthDate")} htmlFor="profile-birth" error={errors.birthDate ? tm(errors.birthDate) : null}>
        <input id="profile-birth" type="date" value={birth} max={today} onChange={(e) => setBirth(e.target.value)} className={inputClass} aria-invalid={Boolean(errors.birthDate)} data-testid="profile-form-birth" />
      </Field>
      {errors.form ? <p role="alert" className="font-semibold text-coral-dark">{tm(errors.form)}</p> : null}
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="rounded-full bg-coral px-5 py-2.5 font-bold text-white shadow-soft hover:bg-coral-dark disabled:opacity-60" data-testid="profile-form-save">
          {pending ? t("studio.saving") : t("studio.save")}
        </button>
        {saved ? <span className="font-semibold text-teal">✓ {t("studio.saved")}</span> : null}
      </div>
    </form>
  );
}
