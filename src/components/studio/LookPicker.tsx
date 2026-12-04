"use client";

import { useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/actions/result";
import { LIFE_STAGES } from "@/lib/domain/character";
import { HAIR_STYLES, type CharacterLook } from "@/lib/domain/themes";
import { Character } from "../story/Character";
import { useI18n } from "../ui/I18nProvider";

const HAIR_COLORS = ["#2b1d16", "#3b2a20", "#6b4226", "#a0522d", "#d9a066", "#f1d38a", "#8e8e8e", "#c0392b", "#5b6abf"];
const SKIN_TONES = ["#fde3c8", "#f7d1ad", "#f2c9a0", "#e0ac7e", "#c68a5f", "#a66a43", "#7d4a2d", "#5a3420"];
const OUTFIT_COLORS = ["#e76f51", "#f4a261", "#e9c46a", "#2a9d8f", "#264653", "#8e7dbe", "#ef476f", "#118ab2", "#6a994e"];
const STAGE_AGES = { toddler: 3, child: 9, teen: 15, adult: 24 } as const;

function Swatches({
  label,
  options,
  value,
  onChange,
  testId,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (color: string) => void;
  testId: string;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1 text-sm font-bold text-ink">{label}</legend>
      <div className="flex flex-wrap items-center gap-1.5">
        {options.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => onChange(color)}
            aria-label={color}
            aria-pressed={value.toLowerCase() === color}
            className={`h-8 w-8 rounded-full border-2 shadow-soft transition ${value.toLowerCase() === color ? "scale-110 border-ink" : "border-white"}`}
            style={{ background: color }}
            data-testid={`${testId}-${color.slice(1)}`}
          />
        ))}
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-label={label}
          className="h-8 w-10 cursor-pointer rounded-lg border-2 border-white bg-transparent"
          data-testid={`${testId}-custom`}
        />
      </div>
    </fieldset>
  );
}

/** Pick the character's hair style, hair colour, skin tone and outfit colour, with a live preview (FR8.7). */
export function LookPicker({ look: initial, onSave }: { look: CharacterLook; onSave: (look: CharacterLook) => Promise<ActionResult> }) {
  const { t, tm } = useI18n();
  const router = useRouter();
  const reduceMotion = useReducedMotion() ?? false;
  const [look, setLook] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function change(patch: Partial<CharacterLook>) {
    setSaved(false);
    setLook((current) => ({ ...current, ...patch }));
  }

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await onSave(look);
      if (!result.ok) {
        setError(tm(Object.values(result.errors)[0] ?? "errors.saveFailed"));
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4" data-testid="look-picker">
      <div className="rounded-2xl bg-gradient-to-b from-[#bde8f2] to-[#ecfaf7] p-3">
        <p className="mb-1 text-center text-xs font-bold uppercase tracking-wider text-ink-soft">{t("studio.preview")}</p>
        <div className="flex items-end justify-center gap-1 sm:gap-3">
          {LIFE_STAGES.map((stage) => (
            <figure key={stage} className="flex flex-col items-center">
              <Character age={STAGE_AGES[stage]} look={look} walking reducedMotion={reduceMotion} height={stage === "toddler" ? 92 : stage === "child" ? 104 : 116} />
              <figcaption className="text-[11px] font-semibold text-ink-soft">{t(`stage.${stage}` as const)}</figcaption>
            </figure>
          ))}
        </div>
        <div className="mx-auto mt-1 h-2 rounded-full bg-[#74c69d]" aria-hidden="true" />
      </div>

      <fieldset>
        <legend className="mb-1 text-sm font-bold text-ink">{t("studio.hairStyle")}</legend>
        <div className="flex flex-wrap gap-1.5">
          {HAIR_STYLES.map((style) => (
            <button
              key={style}
              type="button"
              onClick={() => change({ hairStyle: style })}
              aria-pressed={look.hairStyle === style}
              className={`rounded-full px-3 py-1.5 text-sm font-bold transition ${look.hairStyle === style ? "bg-ink text-cream" : "bg-sand text-ink"}`}
              data-testid={`look-hair-${style}`}
            >
              {t(`hair.${style}` as const)}
            </button>
          ))}
        </div>
      </fieldset>
      <Swatches label={t("studio.hairColor")} options={HAIR_COLORS} value={look.hairColor} onChange={(hairColor) => change({ hairColor })} testId="look-hair-color" />
      <Swatches label={t("studio.skinTone")} options={SKIN_TONES} value={look.skinTone} onChange={(skinTone) => change({ skinTone })} testId="look-skin" />
      <Swatches label={t("studio.outfitColor")} options={OUTFIT_COLORS} value={look.outfitColor} onChange={(outfitColor) => change({ outfitColor })} testId="look-outfit" />

      {error ? <p role="alert" className="font-semibold text-coral-dark">{error}</p> : null}
      <div className="flex items-center gap-3">
        <button type="button" onClick={save} disabled={pending} className="rounded-full bg-coral px-5 py-2.5 font-bold text-white shadow-soft hover:bg-coral-dark disabled:opacity-60" data-testid="look-picker-save">
          {pending ? t("studio.saving") : t("studio.save")}
        </button>
        {saved ? <span className="font-semibold text-teal">✓ {t("studio.saved")}</span> : null}
      </div>
    </div>
  );
}
