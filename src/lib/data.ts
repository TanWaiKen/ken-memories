import { requireSessionOrRedirect } from "./auth/guard";
import { getDb } from "./db/client";
import type { ChapterRow, ProfileRow } from "./db/schema";
import { chapterForDate } from "./domain/chapters";
import type { StoryChapter, StoryMemory } from "./domain/story";
import { listChapters } from "./repo/chapters";
import { getMemory, listMemories, listPeople, listPlaces, listTags, type MemoryDetail, type MemorySummary, type NameCount } from "./repo/memories";
import { listPhotosBetweenYears, type PhotoChoice } from "./repo/photos";
import { getProfile } from "./repo/profile";

/*
 * Data access for pages. Every loader checks the session first, so a page
 * never reads data for a visitor without one, even if the request
 * interceptor were bypassed (FR1.2).
 */

export interface ProfileView {
  displayName: string;
  birthDate: string;
  look: ProfileRow["characterLook"];
}

function toProfileView(row: ProfileRow): ProfileView {
  return { displayName: row.displayName, birthDate: row.birthDate, look: row.characterLook };
}

export function toStoryChapter(row: ChapterRow): StoryChapter {
  return {
    id: row.id,
    title: row.title,
    startYear: row.startYear,
    endYear: row.endYear,
    color: row.color,
    theme: row.theme,
    coverPhotoId: row.coverPhotoId,
    hasBackground: row.backgroundPhotoKey !== null,
  };
}

function toStoryMemory(memory: MemorySummary): StoryMemory {
  return {
    id: memory.id,
    title: memory.title,
    date: memory.date,
    datePrecision: memory.datePrecision,
    place: memory.place,
    coverPhotoId: memory.coverPhotoId,
  };
}

export async function loadProfile(): Promise<ProfileView> {
  await requireSessionOrRedirect();
  return toProfileView(await getProfile(await getDb()));
}

export interface StoryData {
  profile: ProfileView;
  chapters: StoryChapter[];
  memories: StoryMemory[];
  /** Background picture versions, so a replaced picture is not served from cache. */
  backgroundVersions: Record<string, string>;
}

export async function loadStoryData(): Promise<StoryData> {
  await requireSessionOrRedirect();
  const db = await getDb();
  const [profile, chapterRows, memories] = await Promise.all([getProfile(db), listChapters(db), listMemories(db)]);
  const backgroundVersions: Record<string, string> = {};
  for (const row of chapterRows) {
    if (row.backgroundPhotoKey) backgroundVersions[row.id] = row.updatedAt.getTime().toString(36);
  }
  return {
    profile: toProfileView(profile),
    chapters: chapterRows.map(toStoryChapter),
    memories: memories.map(toStoryMemory),
    backgroundVersions,
  };
}

export interface BrowseData {
  profile: ProfileView;
  chapters: StoryChapter[];
  memories: MemorySummary[];
}

export async function loadBrowseData(): Promise<BrowseData> {
  await requireSessionOrRedirect();
  const db = await getDb();
  const [profile, chapterRows, memories] = await Promise.all([getProfile(db), listChapters(db), listMemories(db)]);
  return { profile: toProfileView(profile), chapters: chapterRows.map(toStoryChapter), memories };
}

export interface MemoryPageData {
  profile: ProfileView;
  memory: MemoryDetail;
  chapterTitle: string | null;
}

export async function loadMemoryPage(id: string): Promise<MemoryPageData | null> {
  await requireSessionOrRedirect();
  const db = await getDb();
  const memory = await getMemory(db, id);
  if (!memory) return null;
  const [profile, chapterRows] = await Promise.all([getProfile(db), listChapters(db)]);
  return {
    profile: toProfileView(profile),
    memory,
    chapterTitle: chapterForDate(chapterRows, memory.date)?.title ?? null,
  };
}

export interface Suggestions {
  places: string[];
  people: string[];
  tags: string[];
}

async function loadSuggestions(): Promise<Suggestions> {
  const db = await getDb();
  const [places, people, tags] = await Promise.all([listPlaces(db), listPeople(db), listTags(db)]);
  const names = (list: NameCount[]) => list.map((item) => item.name);
  return { places: names(places), people: names(people), tags: names(tags) };
}

export interface StudioData {
  profile: ProfileView;
  chapters: ChapterRow[];
  memories: MemorySummary[];
  photoChoices: Record<string, PhotoChoice[]>;
}

export async function loadStudioData(): Promise<StudioData> {
  await requireSessionOrRedirect();
  const db = await getDb();
  const [profile, chapters, memories] = await Promise.all([getProfile(db), listChapters(db), listMemories(db)]);
  const photoChoices: Record<string, PhotoChoice[]> = {};
  for (const chapter of chapters) {
    photoChoices[chapter.id] = await listPhotosBetweenYears(db, chapter.startYear, chapter.endYear);
  }
  return { profile: toProfileView(profile), chapters, memories, photoChoices };
}

export interface MemoryEditorData {
  profile: ProfileView;
  memory: MemoryDetail | null;
  suggestions: Suggestions;
}

export async function loadMemoryEditor(id: string | null): Promise<MemoryEditorData | null> {
  await requireSessionOrRedirect();
  const db = await getDb();
  const memory = id ? await getMemory(db, id) : null;
  if (id && !memory) return null;
  const [profile, suggestions] = await Promise.all([getProfile(db), loadSuggestions()]);
  return { profile: toProfileView(profile), memory, suggestions };
}
