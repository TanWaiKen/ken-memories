/** Geometry of an explore space, in scene pixels (FR8.3–FR8.6). */
export const EXPLORE_LAYOUT = {
  /** Where the character appears when the space opens. */
  startX: 220,
  /** Distance from the entrance to the first frame. */
  firstFrameOffset: 300,
  /** Distance between frames. */
  spacing: 340,
  /** Width of the exit zone at the right end. */
  exitZone: 360,
  /** How close the character must stand to a frame to open it. */
  reach: 110,
} as const;

export interface FramePlacement {
  memoryId: string;
  x: number;
}

export interface ExploreLayout {
  frames: FramePlacement[];
  width: number;
  startX: number;
  /** Centre of the exit sign. */
  exitX: number;
}

/** Places one frame per memory, in the given (date) order, along the scene (FR8.4). */
export function layoutFrames(memoryIds: readonly string[]): ExploreLayout {
  const { startX, firstFrameOffset, spacing, exitZone } = EXPLORE_LAYOUT;
  const frames = memoryIds.map((memoryId, index) => ({
    memoryId,
    x: startX + firstFrameOffset + index * spacing,
  }));
  const lastX = frames.length > 0 ? frames[frames.length - 1].x : startX;
  const width = lastX + spacing / 2 + exitZone;
  return { frames, width, startX, exitX: width - exitZone / 2 };
}

/** Index of the frame nearest to x within reach, or -1 (FR8.4). */
export function nearestFrame(frames: readonly FramePlacement[], x: number, reach: number = EXPLORE_LAYOUT.reach): number {
  let best = -1;
  let bestDistance = Number.POSITIVE_INFINITY;
  frames.forEach((frame, index) => {
    const distance = Math.abs(frame.x - x);
    if (distance <= reach && distance < bestDistance) {
      best = index;
      bestDistance = distance;
    }
  });
  return best;
}

/** True when the character stands in the exit zone at the right end (FR8.5). */
export function isAtExit(layout: ExploreLayout, x: number): boolean {
  return x >= layout.width - EXPLORE_LAYOUT.exitZone;
}

/** Keeps the character inside the scene. */
export function clampPosition(layout: ExploreLayout, x: number): number {
  return Math.min(Math.max(60, x), layout.width - 60);
}

/** "found X of Y" for a space from the set of opened memories (FR8.6). */
export function foundCount(frames: readonly FramePlacement[], visited: Iterable<string>): { found: number; total: number } {
  const seen = new Set(visited);
  return { found: frames.filter((frame) => seen.has(frame.memoryId)).length, total: frames.length };
}
