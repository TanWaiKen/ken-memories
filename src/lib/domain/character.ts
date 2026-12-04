/** The character grows up along the story (FR8.2). */
export const LIFE_STAGES = ["toddler", "child", "teen", "adult"] as const;

export type LifeStage = (typeof LIFE_STAGES)[number];

/** 0–5 toddler, 6–12 child, 13–17 teen, 18+ adult. */
export function lifeStage(age: number): LifeStage {
  if (age <= 5) return "toddler";
  if (age <= 12) return "child";
  if (age <= 17) return "teen";
  return "adult";
}
