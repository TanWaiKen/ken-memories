/** Built-in scene themes for chapters and explore spaces (FR8.7, D10). */
export const SCENE_THEMES = ["home", "school", "campus", "city", "nature"] as const;

export type SceneTheme = (typeof SCENE_THEMES)[number];

export function isSceneTheme(value: unknown): value is SceneTheme {
  return typeof value === "string" && (SCENE_THEMES as readonly string[]).includes(value);
}

/** Hair styles the Studio offers for the character (FR8.7). */
export const HAIR_STYLES = ["short", "long", "curly", "spiky", "bun"] as const;

export type HairStyle = (typeof HAIR_STYLES)[number];

export interface CharacterLook {
  hairStyle: HairStyle;
  hairColor: string;
  skinTone: string;
  outfitColor: string;
}

export const DEFAULT_LOOK: CharacterLook = {
  hairStyle: "short",
  hairColor: "#3b2a20",
  skinTone: "#f2c9a0",
  outfitColor: "#e76f51",
};
