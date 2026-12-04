"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ageForMemory } from "@/lib/domain/age";
import { formatMemoryDate, parseIsoDate, yearOf } from "@/lib/domain/dates";
import {
  anchorMemory,
  buildStory,
  canGoBack,
  canGoForward,
  clampStep,
  firstStepForYear,
  segmentOfStep,
  stepBack,
  stepForMemory,
  stepForward,
  type Story,
  type StoryChapter,
  type StoryMemory,
  type StorySegment,
} from "@/lib/domain/story";
import type { CharacterLook } from "@/lib/domain/themes";
import { chapterSegments, lifeProgress } from "@/lib/domain/timeline";
import { backgroundUrl, thumbUrl } from "@/lib/photoUrls";
import { EmptyState } from "../ui/EmptyState";
import { useI18n } from "../ui/I18nProvider";
import { AgeCounter } from "./AgeCounter";
import { ChapterCard } from "./ChapterCard";
import { Character } from "./Character";
import { ExploreSpace } from "./ExploreSpace";
import { LifeProgress } from "./LifeProgress";
import { saveLastMemory } from "./progressStore";
import { Scene, STAND_Y, type SceneHandle } from "./Scene";
import { useElementWidth, useKeyControls, useSwipe } from "./useControls";
import { useGameLoop } from "./useGameLoop";

export interface StoryPlayerProps {
  profile: { displayName: string; birthDate: string; look: CharacterLook };
  chapters: StoryChapter[];
  memories: StoryMemory[];
  backgroundVersions?: Record<string, string>;
  /** Where to start: a memory, a year, an explore space or a step index. */
  start?: { memory?: string; year?: number; explore?: string; step?: number };
  /** "YYYY-MM-DD" of today, from the server. */
  today: string;
}

const CHARACTER_HEIGHT = 150;

function initialStep(story: Story, start: StoryPlayerProps["start"]): number {
  if (!start) return 0;
  if (start.memory) {
    const index = stepForMemory(story, start.memory);
    if (index !== null) return index;
  }
  if (start.explore) {
    const index = story.steps.findIndex((step) => step.kind === "explore" && story.segments[step.segment].key === start.explore);
    if (index !== -1) return index;
  }
  if (start.year !== undefined) {
    const index = firstStepForYear(story, start.year);
    if (index !== null) return index;
  }
  return clampStep(story, start.step ?? 0);
}

/** Position of the current memory inside its segment (chapter card → 0, explore/end → last). */
function memoryIndexOfStep(story: Story, index: number): number {
  const step = story.steps[index];
  if (!step) return 0;
  const segment = story.segments[segmentOfStep(story, index)];
  if (step.kind === "memory") return segment.memories.findIndex((memory) => memory.id === step.memoryId);
  if (step.kind === "chapter") return -1;
  return segment.memories.length - 1;
}

function easeInOut(p: number): number {
  return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
}

function urlFor(story: Story, index: number): string {
  const step = story.steps[index];
  if (step?.kind === "memory") return `/play?memory=${step.memoryId}`;
  if (step?.kind === "explore") return `/play?explore=${encodeURIComponent(story.segments[step.segment].key)}`;
  return `/play?step=${index}`;
}

/**
 * Story mode (FR2, FR8): the character walks from scene to scene, one scene
 * per memory, through themed chapters. Each chapter opens with a title card
 * and ends in an explore space; the age counter and the life bar follow along.
 */
export function StoryPlayer({ profile, chapters, memories, backgroundVersions = {}, start, today }: StoryPlayerProps) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const reduceMotion = useReducedMotion() ?? false;
  const story = useMemo(() => buildStory(memories, chapters), [memories, chapters]);
  const [index, setIndex] = useState(() => initialStep(story, start));
  const [flash, setFlash] = useState<number | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneHandle>(null);
  const viewWidth = useElementWidth(stageRef, 960);
  const camera = useRef({ x: 0, from: 0, to: 0, elapsed: 0, duration: 0 });
  const shownSegment = useRef<string | null>(null);
  const [walking, setWalking] = useState(false);
  const [facing, setFacing] = useState<"left" | "right">("right");

  const step = story.steps[index];
  const segmentIndex = segmentOfStep(story, index);
  const segment: StorySegment | undefined = story.segments[segmentIndex];
  const memoryIndex = memoryIndexOfStep(story, index);

  const sceneOrigin = viewWidth; // padding before the first scene so the camera never shows empty space
  const cameraFor = useCallback(
    (memoryPosition: number) => (memoryPosition < 0 ? sceneOrigin - viewWidth * 0.8 : sceneOrigin + memoryPosition * viewWidth),
    [sceneOrigin, viewWidth],
  );

  const segmentTitle = (s: StorySegment | undefined) => (s?.chapter ? s.chapter.title : t("story.otherMemories"));

  const goTo = useCallback(
    (next: number) => {
      const target = clampStep(story, next);
      if (target === index) return;
      // Entering an earlier chapter backwards still shows its title card briefly (FR2.4).
      const toSegment = segmentOfStep(story, target);
      if (target < index && toSegment < segmentOfStep(story, index) && story.steps[target]?.kind !== "chapter") {
        setFlash(toSegment);
      }
      setIndex(target);
    },
    [story, index],
  );

  const forward = useCallback(() => goTo(stepForward(story, index)), [goTo, story, index]);
  const back = useCallback(() => goTo(stepBack(story, index)), [goTo, story, index]);

  // Camera: walk to the new scene, or jump when the chapter (theme) changes or motion is reduced.
  useLayoutEffect(() => {
    if (!segment || step?.kind === "explore") return;
    const target = cameraFor(memoryIndex);
    const cam = camera.current;
    const segmentChanged = shownSegment.current !== segment.key;
    shownSegment.current = segment.key;
    if (segmentChanged || reduceMotion || Math.abs(target - cam.x) < 1) {
      cam.x = target;
      cam.to = target;
      cam.duration = 0;
      sceneRef.current?.setCamera(cam.x);
      setWalking(false);
      return;
    }
    cam.from = cam.x;
    cam.to = target;
    cam.elapsed = 0;
    cam.duration = Math.min(1700, 750 + Math.abs(target - cam.x) * 0.35);
    setFacing(target < cam.x ? "left" : "right");
    setWalking(true);
  }, [cameraFor, memoryIndex, reduceMotion, segment, step?.kind]);

  useGameLoop((dt) => {
    const cam = camera.current;
    cam.elapsed += dt;
    const progress = cam.duration > 0 ? Math.min(1, cam.elapsed / cam.duration) : 1;
    cam.x = cam.from + (cam.to - cam.from) * easeInOut(progress);
    sceneRef.current?.setCamera(cam.x);
    if (progress >= 1) {
      setWalking(false);
      return false;
    }
    return true;
  }, walking);

  // Remember the position (FR2.1) and keep the URL in step for back/forward navigation.
  useEffect(() => {
    if (step?.kind === "memory" && segment) {
      const memory = segment.memories.find((m) => m.id === step.memoryId);
      if (memory) saveLastMemory({ id: memory.id, title: memory.title });
    }
    if (story.steps.length > 0) window.history.replaceState(null, "", urlFor(story, index));
  }, [index, segment, step, story]);

  useEffect(() => {
    if (flash === null) return;
    const timer = window.setTimeout(() => setFlash(null), 1400);
    return () => window.clearTimeout(timer);
  }, [flash]);

  useKeyControls(
    {
      onPress: (key) => {
        if (key === "left") back();
        else if (key === "right") forward();
        else if (step?.kind === "chapter") forward();
      },
    },
    step?.kind !== "explore",
  );

  useSwipe(stageRef, { onSwipeLeft: forward, onSwipeRight: back });

  if (story.steps.length === 0 || !step || !segment) {
    return <EmptyState />;
  }

  const birthYear = yearOf(profile.birthDate);
  const currentYear = parseIsoDate(today)?.year ?? new Date().getFullYear();
  const anchor = step.kind === "chapter" ? segment.memories[0] : anchorMemory(story, index);
  const age = anchor ? ageForMemory(profile.birthDate, anchor.date, anchor.datePrecision) : 0;
  const year = anchor ? yearOf(anchor.date) : birthYear;
  const progress = anchor ? lifeProgress(profile.birthDate, anchor.date, today) : 0;
  const segments = chapterSegments(chapters, birthYear, currentYear);
  const background = segment.chapter?.hasBackground
    ? backgroundUrl(segment.chapter.id, backgroundVersions[segment.chapter.id] ?? "1")
    : null;
  const worldWidth = sceneOrigin + (segment.memories.length + 1) * viewWidth;
  const coverFor = (s: StorySegment) => s.chapter?.coverPhotoId ?? s.memories.find((m) => m.coverPhotoId)?.coverPhotoId ?? null;
  const flashSegment = flash !== null ? story.segments[flash] : null;

  return (
    <div className="flex flex-col gap-3" data-testid="story-player" aria-label={t("story.player")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex max-w-full items-center gap-2 truncate rounded-full bg-white/80 px-3 py-1.5 text-sm font-bold text-ink shadow-soft" data-testid="story-chapter">
          <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: segment.color }} aria-hidden="true" />
          <span className="truncate">{segmentTitle(segment)}</span>
        </p>
        <AgeCounter age={age} year={year} />
        <p className="text-xs font-semibold text-ink-soft" data-testid="story-step">
          {t("story.stepOf", { n: index + 1, total: story.steps.length })}
        </p>
      </div>

      <div
        ref={stageRef}
        className="relative h-[clamp(380px,64vh,640px)] w-full overflow-hidden rounded-3xl shadow-card ring-4 ring-white/70"
        data-testid="story-stage"
      >
        {step.kind === "explore" ? (
          <ExploreSpace
            key={segment.key}
            segment={segment}
            title={segmentTitle(segment)}
            look={profile.look}
            age={age}
            isLast={segmentIndex === story.segments.length - 1}
            onExit={forward}
            onOpenMemory={(memoryId) => router.push(`/memory/${memoryId}?from=${encodeURIComponent(`explore:${segment.key}`)}`)}
            backgroundSrc={background}
          />
        ) : (
          <Scene
            key={segment.key}
            ref={sceneRef}
            theme={segment.theme}
            worldWidth={worldWidth}
            backgroundSrc={background}
            className="h-full w-full"
            label={segmentTitle(segment)}
            overlay={
              <div className="pointer-events-none absolute left-[8%] sm:left-[16%]" style={{ bottom: STAND_Y - 6 }}>
                <Character age={age} look={profile.look} walking={walking} facing={facing} reducedMotion={reduceMotion} height={CHARACTER_HEIGHT} />
              </div>
            }
          >
            {segment.memories.map((memory, position) =>
              Math.abs(position - Math.max(0, memoryIndex)) <= 2 ? (
                <MemoryScene
                  key={memory.id}
                  memory={memory}
                  x={sceneOrigin + position * viewWidth + viewWidth * 0.6}
                  current={step.kind === "memory" && position === memoryIndex}
                  dateLabel={formatMemoryDate(memory.date, memory.datePrecision, locale)}
                  openLabel={t("story.openMemory")}
                  noPhotoLabel={t("story.noPhoto")}
                />
              ) : null,
            )}
          </Scene>
        )}

        {step.kind === "end" ? (
          <EndScreen onRestart={() => goTo(0)} />
        ) : null}
      </div>

      <LifeProgress segments={segments} position={progress} birthYear={birthYear} currentYear={currentYear} />

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={back}
          disabled={!canGoBack(story, index)}
          data-testid="story-back"
          className="rounded-full bg-white px-5 py-3 font-bold text-ink shadow-soft transition hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-40"
        >
          ← {t("story.back")}
        </button>
        <p className="hidden text-center text-sm text-ink-soft sm:block">
          {step.kind === "memory" && memoryIndex === segment.memories.length - 1 ? t("story.exploreNext") : t("story.keysHint")}
        </p>
        <button
          type="button"
          onClick={forward}
          disabled={!canGoForward(story, index)}
          data-testid="story-forward"
          className="rounded-full bg-coral px-5 py-3 font-bold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-coral-dark disabled:translate-y-0 disabled:opacity-40"
        >
          {t("story.forward")} →
        </button>
      </div>

      <AnimatePresence>
        {step.kind === "chapter" ? (
          <ChapterCard
            key={`card-${segment.key}`}
            title={segmentTitle(segment)}
            startYear={segment.startYear}
            endYear={segment.endYear}
            color={segment.color}
            coverPhotoId={coverFor(segment)}
            memoryCount={segment.memories.length}
            onContinue={forward}
            onBack={back}
            canGoBack={canGoBack(story, index)}
          />
        ) : flashSegment ? (
          <ChapterCard
            key={`flash-${flashSegment.key}`}
            title={segmentTitle(flashSegment)}
            startYear={flashSegment.startYear}
            endYear={flashSegment.endYear}
            color={flashSegment.color}
            coverPhotoId={coverFor(flashSegment)}
            memoryCount={flashSegment.memories.length}
            passive
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function MemoryScene({
  memory,
  x,
  current,
  dateLabel,
  openLabel,
  noPhotoLabel,
}: {
  memory: StoryMemory;
  x: number;
  current: boolean;
  dateLabel: string;
  openLabel: string;
  noPhotoLabel: string;
}) {
  return (
    <article
      className={`absolute w-[min(280px,54vw)] -translate-x-1/2 transition-opacity duration-500 ${current ? "opacity-100" : "opacity-60"}`}
      style={{ left: x, bottom: STAND_Y + 34 }}
      data-testid={current ? "story-memory-current" : "story-memory"}
      aria-hidden={current ? undefined : true}
    >
      <div className="relative -rotate-[1.5deg] rounded-sm bg-white p-2.5 pb-3 shadow-card">
        <span className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 rotate-2 bg-honey/70" aria-hidden="true" />
        {memory.coverPhotoId ? (
          <img src={thumbUrl(memory.coverPhotoId)} alt={memory.title} className="aspect-[4/3] max-h-[34vh] w-full object-cover" draggable={false} />
        ) : (
          <div className="flex aspect-[4/3] max-h-[34vh] w-full flex-col items-center justify-center gap-1 bg-sand text-ink-soft">
            <span className="text-3xl" aria-hidden="true">
              ✿
            </span>
            <span className="text-xs font-semibold">{noPhotoLabel}</span>
          </div>
        )}
        <h2 className="mt-2 line-clamp-2 font-display text-base font-extrabold leading-snug text-ink sm:text-lg" data-testid={current ? "story-memory-title" : undefined}>
          {memory.title}
        </h2>
        <p className="text-xs text-ink-soft">
          {dateLabel}
          {memory.place ? ` · ${memory.place}` : ""}
        </p>
        {current ? (
          <Link
            href={`/memory/${memory.id}?from=story`}
            className="mt-2 inline-block rounded-full bg-teal px-3 py-1 text-xs font-bold text-white"
            data-testid="story-open-memory"
          >
            {openLabel} →
          </Link>
        ) : null}
      </div>
      <div className="mx-auto flex w-24 justify-between" aria-hidden="true">
        <span className="h-9 w-1.5 origin-top rotate-12 rounded bg-[#8a5a35]" />
        <span className="h-9 w-1.5 origin-top -rotate-12 rounded bg-[#8a5a35]" />
      </div>
    </article>
  );
}

function EndScreen({ onRestart }: { onRestart: () => void }) {
  const { t } = useI18n();
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-night/45 p-4 backdrop-blur-sm" data-testid="story-end">
      <div className="max-w-md rounded-3xl bg-paper p-6 text-center shadow-card">
        <p className="text-4xl" aria-hidden="true">
          ✨
        </p>
        <h2 className="mt-2 font-display text-2xl font-black text-ink">{t("story.endTitle")}</h2>
        <p className="mt-2 text-ink-soft">{t("story.endBody")}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={onRestart} className="rounded-full bg-coral px-4 py-2 font-bold text-white" data-testid="story-restart">
            {t("story.restart")}
          </button>
          <Link href="/timeline" className="rounded-full bg-white px-4 py-2 font-bold text-ink shadow-soft">
            {t("story.toTimeline")}
          </Link>
          <Link href="/studio/memories/new" className="rounded-full bg-white px-4 py-2 font-bold text-ink shadow-soft">
            {t("story.toStudio")}
          </Link>
        </div>
      </div>
    </div>
  );
}
