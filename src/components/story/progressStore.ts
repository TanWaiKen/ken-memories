"use client";

import { useMemo, useSyncExternalStore } from "react";

/*
 * Per-browser progress (FR2.1, FR8.6): the last memory viewed and which
 * memories have been opened in explore spaces. Stored in localStorage and
 * read through useSyncExternalStore, so the server render (which has no
 * storage) and the browser agree. When storage is unavailable (private mode,
 * blocked) the site still works, it just does not remember.
 */

const LAST_MEMORY_KEY = "klm:lastMemory";
const VISITED_KEY = "klm:visited";
const CHANGE_EVENT = "klm-progress-change";

export interface SavedPosition {
  id: string;
  title: string;
}

function warn(action: string, error: unknown): void {
  console.warn(`Could not ${action} in this browser's storage:`, error);
}

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    warn(`read "${key}"`, error);
    return null;
  }
}

function writeRaw(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    warn(`save "${key}"`, error);
    return;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function parsePosition(raw: string | null): SavedPosition | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SavedPosition>;
    return typeof parsed.id === "string" && typeof parsed.title === "string" ? { id: parsed.id, title: parsed.title } : null;
  } catch (error) {
    warn("understand the saved position", error);
    return null;
  }
}

function parseVisited(raw: string | null): Set<string> {
  if (!raw) return new Set();
  try {
    const parsed: unknown = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []);
  } catch (error) {
    warn("understand visited memories", error);
    return new Set();
  }
}

export function saveLastMemory(position: SavedPosition): void {
  writeRaw(LAST_MEMORY_KEY, JSON.stringify(position));
}

export function markVisited(memoryId: string): void {
  const visited = parseVisited(readRaw(VISITED_KEY));
  if (visited.has(memoryId)) return;
  visited.add(memoryId);
  writeRaw(VISITED_KEY, JSON.stringify([...visited]));
}

const noSnapshot = () => null;

/** The last memory viewed in this browser, or null (FR2.1). */
export function useLastMemory(): SavedPosition | null {
  const raw = useSyncExternalStore(subscribe, () => readRaw(LAST_MEMORY_KEY), noSnapshot);
  return useMemo(() => parsePosition(raw), [raw]);
}

/** Memories opened from explore spaces in this browser (FR8.6). */
export function useVisited(): Set<string> {
  const raw = useSyncExternalStore(subscribe, () => readRaw(VISITED_KEY), noSnapshot);
  return useMemo(() => parseVisited(raw), [raw]);
}
