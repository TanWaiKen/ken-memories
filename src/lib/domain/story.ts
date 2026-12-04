import { chapterForDate, sortChapters } from "./chapters";
import { sortByDate, yearOf, type DatePrecision } from "./dates";
import type { SceneTheme } from "./themes";

export interface StoryMemory {
  id: string;
  title: string;
  date: string;
  datePrecision: DatePrecision;
  place: string | null;
  coverPhotoId: string | null;
}

export interface StoryChapter {
  id: string;
  title: string;
  startYear: number;
  endYear: number;
  color: string;
  theme: SceneTheme;
  coverPhotoId: string | null;
  hasBackground: boolean;
}

/**
 * A run of consecutive memories in one chapter, or in the automatic
 * "Other memories" group when no chapter covers them (FR6.2).
 */
export interface StorySegment {
  key: string;
  chapter: StoryChapter | null;
  memories: StoryMemory[];
  theme: SceneTheme;
  color: string;
  startYear: number;
  endYear: number;
}

export type StoryStep =
  | { kind: "chapter"; segment: number }
  | { kind: "memory"; segment: number; memoryId: string }
  | { kind: "explore"; segment: number }
  | { kind: "end" };

export interface Story {
  segments: StorySegment[];
  steps: StoryStep[];
}

export const OTHER_THEME: SceneTheme = "nature";
export const OTHER_COLOR = "#9c8f80";

function groupIntoSegments(memories: StoryMemory[], chapters: StoryChapter[]): StorySegment[] {
  const segments: StorySegment[] = [];
  for (const memory of memories) {
    const chapter = chapterForDate(chapters, memory.date);
    const last = segments[segments.length - 1];
    const sameGroup = last && (last.chapter?.id ?? null) === (chapter?.id ?? null);
    if (sameGroup) {
      last.memories.push(memory);
      last.endYear = chapter ? last.endYear : yearOf(memory.date);
      continue;
    }
    segments.push({
      key: chapter ? `chapter-${chapter.id}` : `other-${memory.id}`,
      chapter,
      memories: [memory],
      theme: chapter?.theme ?? OTHER_THEME,
      color: chapter?.color ?? OTHER_COLOR,
      startYear: chapter?.startYear ?? yearOf(memory.date),
      endYear: chapter?.endYear ?? yearOf(memory.date),
    });
  }
  return segments;
}

/**
 * Builds the story (FR2.2, FR2.4, FR8.3–FR8.5): for each chapter that has
 * memories, its title card, one scene per memory in date order, then its
 * explore space; finally the "end of the story so far" screen. Chapters with
 * no memories are skipped. No memories at all gives an empty story (FR2.6).
 */
export function buildStory(memories: readonly StoryMemory[], chapters: readonly StoryChapter[]): Story {
  if (memories.length === 0) return { segments: [], steps: [] };
  const segments = groupIntoSegments(sortByDate(memories), sortChapters(chapters));
  const steps: StoryStep[] = [];
  segments.forEach((segment, index) => {
    steps.push({ kind: "chapter", segment: index });
    for (const memory of segment.memories) steps.push({ kind: "memory", segment: index, memoryId: memory.id });
    steps.push({ kind: "explore", segment: index });
  });
  steps.push({ kind: "end" });
  return { segments, steps };
}

export function isEmptyStory(story: Story): boolean {
  return story.steps.length === 0;
}

/** Keeps a step index inside the story; both ends clamp (FR2.2). */
export function clampStep(story: Story, index: number): number {
  if (story.steps.length === 0) return 0;
  return Math.min(Math.max(0, Math.trunc(index)), story.steps.length - 1);
}

export function stepForward(story: Story, index: number): number {
  return clampStep(story, index + 1);
}

export function stepBack(story: Story, index: number): number {
  return clampStep(story, index - 1);
}

export function canGoBack(story: Story, index: number): boolean {
  return index > 0;
}

export function canGoForward(story: Story, index: number): boolean {
  return index < story.steps.length - 1;
}

/** Step that shows a memory, or null when the memory is not in the story. */
export function stepForMemory(story: Story, memoryId: string): number | null {
  const index = story.steps.findIndex((step) => step.kind === "memory" && step.memoryId === memoryId);
  return index === -1 ? null : index;
}

/** First memory step of a year, for the Timeline (FR3.2). */
export function firstStepForYear(story: Story, year: number): number | null {
  const byId = new Map(story.segments.flatMap((segment) => segment.memories.map((m) => [m.id, m] as const)));
  const index = story.steps.findIndex(
    (step) => step.kind === "memory" && yearOf(byId.get(step.memoryId)?.date ?? "0000") === year,
  );
  return index === -1 ? null : index;
}

export function memoryOfStep(story: Story, step: StoryStep): StoryMemory | null {
  if (step.kind !== "memory") return null;
  return story.segments[step.segment].memories.find((memory) => memory.id === step.memoryId) ?? null;
}

/** Segment index a step belongs to; the end screen belongs to the last one. */
export function segmentOfStep(story: Story, index: number): number {
  const step = story.steps[index];
  if (!step) return 0;
  if (step.kind === "end") return Math.max(0, story.segments.length - 1);
  return step.segment;
}

/** Memory whose date drives the age counter at a step (nearest memory at or before it). */
export function anchorMemory(story: Story, index: number): StoryMemory | null {
  for (let i = clampStep(story, index); i >= 0; i -= 1) {
    const memory = memoryOfStep(story, story.steps[i]);
    if (memory) return memory;
  }
  const first = story.segments[0]?.memories[0];
  return first ?? null;
}
