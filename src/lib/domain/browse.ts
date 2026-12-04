import { sortByDate } from "./dates";

export interface BrowsableMemory {
  id: string;
  date: string;
  place: string | null;
  people: string[];
}

export interface BrowseGroup<T> {
  name: string;
  count: number;
  /** Matching memories in date order (FR4.1, FR4.2). */
  memories: T[];
}

function groupBy<T extends BrowsableMemory>(memories: readonly T[], keysOf: (memory: T) => string[]): BrowseGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const memory of memories) {
    for (const key of new Set(keysOf(memory))) {
      const list = groups.get(key) ?? [];
      list.push(memory);
      groups.set(key, list);
    }
  }
  return [...groups.entries()]
    .map(([name, list]) => ({ name, count: list.length, memories: sortByDate(list) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Memories grouped by place, with counts (FR4.1). */
export function groupByPlace<T extends BrowsableMemory>(memories: readonly T[]): BrowseGroup<T>[] {
  return groupBy(memories, (memory) => (memory.place ? [memory.place] : []));
}

/** Memories grouped by person named, with counts (FR4.2). */
export function groupByPerson<T extends BrowsableMemory>(memories: readonly T[]): BrowseGroup<T>[] {
  return groupBy(memories, (memory) => memory.people);
}
