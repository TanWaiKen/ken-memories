"use client";

import { animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { formatAgeYear } from "@/lib/i18n/format";
import { useI18n } from "../ui/I18nProvider";

interface AgeYear {
  age: number;
  year: number;
}

/**
 * "Age 7 · 2011" counter (FR2.3). When the viewer moves to a memory in a
 * different year, the numbers roll to the new value; with reduced motion they
 * change instantly (NFR4).
 */
export function AgeCounter({ age, year, className = "" }: { age: number; year: number; className?: string }) {
  const { locale } = useI18n();
  const reduceMotion = useReducedMotion() ?? false;
  const [target, setTarget] = useState<AgeYear>({ age, year });
  const [shown, setShown] = useState<AgeYear>({ age, year });
  const [rollFrom, setRollFrom] = useState<AgeYear | null>(null);

  // A new value arrived: start rolling from what is on screen now (or jump with reduced motion).
  if (target.age !== age || target.year !== year) {
    setTarget({ age, year });
    if (reduceMotion) {
      setShown({ age, year });
      setRollFrom(null);
    } else {
      setRollFrom(shown);
    }
  }

  useEffect(() => {
    if (!rollFrom) return;
    const controls = animate(0, 1, {
      duration: Math.min(1.4, 0.45 + Math.abs(target.year - rollFrom.year) * 0.08),
      ease: "easeOut",
      onUpdate: (progress) =>
        setShown({
          age: Math.round(rollFrom.age + (target.age - rollFrom.age) * progress),
          year: Math.round(rollFrom.year + (target.year - rollFrom.year) * progress),
        }),
      onComplete: () => {
        setShown(target);
        setRollFrom(null);
      },
    });
    return () => controls.stop();
  }, [rollFrom, target]);

  return (
    <motion.div
      key={`${target.age}-${target.year}`}
      initial={reduceMotion ? false : { scale: 1.12 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 16 }}
      className={`inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-1.5 font-display text-lg font-extrabold tabular-nums text-ink shadow-soft sm:text-2xl ${className}`}
      data-testid="age-counter"
    >
      <span aria-hidden="true" data-testid="age-counter-value">
        {formatAgeYear(shown.age, shown.year, locale)}
      </span>
      <span className="sr-only" aria-live="polite">
        {formatAgeYear(target.age, target.year, locale)}
      </span>
    </motion.div>
  );
}
