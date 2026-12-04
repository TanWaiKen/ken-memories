"use client";

import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { formatMemoryDate } from "@/lib/domain/dates";
import { clampPosition, foundCount, isAtExit, layoutFrames, nearestFrame } from "@/lib/domain/explore";
import type { StorySegment } from "@/lib/domain/story";
import type { CharacterLook } from "@/lib/domain/themes";
import { useI18n } from "../ui/I18nProvider";
import { Character } from "./Character";
import { PhotoFrame } from "./PhotoFrame";
import { markVisited, useVisited } from "./progressStore";
import { Scene, STAND_Y, type SceneHandle } from "./Scene";
import { useElementWidth, useKeyControls } from "./useControls";
import { useGameLoop } from "./useGameLoop";

const WALK_SPEED = 300; // scene pixels per second
const CHARACTER_HEIGHT = 150;
const CHARACTER_WIDTH = CHARACTER_HEIGHT * 0.6;

export interface ExploreSpaceProps {
  segment: StorySegment;
  title: string;
  look: CharacterLook;
  age: number;
  isLast: boolean;
  onExit: () => void;
  onOpenMemory: (memoryId: string) => void;
  backgroundSrc?: string | null;
  initialX?: number;
}

/**
 * A chapter's explore space (FR8.3–FR8.6): a wide themed scene with one
 * framed photo per memory. The character walks with ←/→ or A/D, the on-screen
 * buttons, or by tapping the ground; Enter/Space or tapping a frame opens the
 * memory. Opened memories get a tick and count towards "found X of Y".
 */
export function ExploreSpace({ segment, title, look, age, isLast, onExit, onOpenMemory, backgroundSrc, initialX }: ExploreSpaceProps) {
  const { t, locale } = useI18n();
  const reduceMotion = useReducedMotion() ?? false;
  const layout = useMemo(() => layoutFrames(segment.memories.map((memory) => memory.id)), [segment.memories]);
  const memoriesById = useMemo(() => new Map(segment.memories.map((memory) => [memory.id, memory])), [segment.memories]);

  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneHandle>(null);
  const characterRef = useRef<HTMLDivElement>(null);
  const viewWidth = useElementWidth(containerRef, 960);

  const startX = clampPosition(layout, initialX ?? layout.startX);
  const position = useRef(startX);
  const camera = useRef(0);
  const held = useRef<-1 | 0 | 1>(0);
  const target = useRef<number | null>(null);

  const [near, setNear] = useState(() => nearestFrame(layout.frames, startX));
  const [atExit, setAtExit] = useState(() => isAtExit(layout, startX));
  const [moving, setMoving] = useState(false);
  const [facing, setFacing] = useState<"left" | "right">("right");
  const visited = useVisited();
  const nearRef = useRef(near);
  const exitRef = useRef(atExit);

  const draw = useCallback(() => {
    const maxCamera = Math.max(0, layout.width - viewWidth);
    camera.current = Math.min(maxCamera, Math.max(0, position.current - viewWidth * 0.42));
    sceneRef.current?.setCamera(camera.current);
    if (characterRef.current) {
      characterRef.current.style.transform = `translate3d(${(position.current - CHARACTER_WIDTH / 2).toFixed(1)}px,0,0)`;
    }
  }, [layout.width, viewWidth]);

  const updateProximity = useCallback(() => {
    const nextNear = nearestFrame(layout.frames, position.current);
    if (nextNear !== nearRef.current) {
      nearRef.current = nextNear;
      setNear(nextNear);
    }
    const nextExit = isAtExit(layout, position.current);
    if (nextExit !== exitRef.current) {
      exitRef.current = nextExit;
      setAtExit(nextExit);
    }
  }, [layout]);

  useLayoutEffect(() => {
    draw();
  }, [draw]);

  const startMoving = useCallback((direction: -1 | 1) => {
    setFacing(direction < 0 ? "left" : "right");
    setMoving(true);
  }, []);

  useGameLoop((dt) => {
    let direction: number = held.current;
    if (direction === 0 && target.current !== null) {
      const distance = target.current - position.current;
      if (Math.abs(distance) < 4) target.current = null;
      else direction = Math.sign(distance);
    }
    if (direction === 0) {
      setMoving(false);
      return false;
    }
    let next = position.current + direction * WALK_SPEED * (dt / 1000);
    if (target.current !== null && held.current === 0) {
      const passed = direction > 0 ? next >= target.current : next <= target.current;
      if (passed) {
        next = target.current;
        target.current = null;
      }
    }
    position.current = clampPosition(layout, next);
    draw();
    updateProximity();
    return true;
  }, moving);

  const open = useCallback(
    (memoryId: string) => {
      markVisited(memoryId);
      onOpenMemory(memoryId);
    },
    [onOpenMemory],
  );

  const act = useCallback(() => {
    if (nearRef.current >= 0) open(layout.frames[nearRef.current].memoryId);
    else if (exitRef.current) onExit();
  }, [layout.frames, onExit, open]);

  const hold = useCallback(
    (direction: -1 | 1) => {
      held.current = direction;
      target.current = null;
      startMoving(direction);
    },
    [startMoving],
  );

  const release = useCallback((direction?: -1 | 1) => {
    if (direction === undefined || held.current === direction) held.current = 0;
  }, []);

  const walkTo = useCallback(
    (worldX: number) => {
      const destination = clampPosition(layout, worldX);
      if (reduceMotion) {
        position.current = destination;
        draw();
        updateProximity();
        return;
      }
      target.current = destination;
      startMoving(destination < position.current ? -1 : 1);
    },
    [draw, layout, reduceMotion, startMoving, updateProximity],
  );

  const stepBy = useCallback((direction: -1 | 1) => walkTo(position.current + direction * 220), [walkTo]);

  useKeyControls({
    onPress: (key) => {
      if (key === "action") return act();
      hold(key === "left" ? -1 : 1);
    },
    onRelease: (key) => {
      if (key !== "action") release(key === "left" ? -1 : 1);
    },
  });

  const onScenePointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      walkTo(event.clientX - rect.left + camera.current);
    },
    [walkTo],
  );

  const found = foundCount(layout.frames, visited);
  const nearMemory = near >= 0 ? memoriesById.get(layout.frames[near].memoryId) : undefined;
  const exitLabel = isLast ? t("explore.finish") : t("explore.exit");

  return (
    <div ref={containerRef} className="relative h-full w-full" data-testid="explore-space">
      <Scene
        ref={sceneRef}
        theme={segment.theme}
        worldWidth={layout.width}
        backgroundSrc={backgroundSrc}
        onPointerDown={onScenePointerDown}
        className="h-full w-full cursor-pointer"
        label={t("explore.title", { chapter: title })}
        overlay={
          <>
            <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 p-3 sm:p-4">
              <div className="rounded-2xl bg-white/85 px-3 py-2 shadow-soft backdrop-blur">
                <p className="font-display text-base font-extrabold text-ink sm:text-lg">{t("explore.title", { chapter: title })}</p>
                <p className="text-xs text-ink-soft sm:text-sm">{t("explore.intro")}</p>
              </div>
              <p
                className="rounded-full bg-night/85 px-3 py-1.5 text-sm font-bold text-white shadow-soft"
                data-testid="explore-found"
                aria-live="polite"
              >
                ★ {t("explore.found", found)}
              </p>
            </div>
            {nearMemory ? (
              <div
                className="klm-float pointer-events-none absolute bottom-[200px] left-1/2 max-w-[90%] rounded-full bg-white px-4 py-2 text-center text-sm font-bold text-ink shadow-card"
                data-testid="explore-hint"
              >
                {nearMemory.title} · <span className="text-coral-dark">{t("explore.openHint")}</span>
              </div>
            ) : null}
            {atExit ? (
              <div className="absolute bottom-[200px] left-1/2 -translate-x-1/2">
                <button
                  type="button"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={onExit}
                  data-testid="explore-exit"
                  className="rounded-full bg-coral px-5 py-2.5 font-bold text-white shadow-card transition hover:bg-coral-dark"
                >
                  {exitLabel} →
                </button>
              </div>
            ) : null}
          </>
        }
      >
        {layout.frames.map((frame, index) => {
          const memory = memoriesById.get(frame.memoryId);
          if (!memory) return null;
          return (
            <PhotoFrame
              key={frame.memoryId}
              memoryId={frame.memoryId}
              title={memory.title}
              dateLabel={formatMemoryDate(memory.date, memory.datePrecision, locale)}
              coverPhotoId={memory.coverPhotoId}
              x={frame.x}
              near={index === near}
              visited={visited.has(frame.memoryId)}
              onOpen={open}
              frameColor={segment.color}
            />
          );
        })}
        <ExitSign x={layout.exitX} label={t("explore.exitSign")} />
        <div ref={characterRef} className="absolute left-0 will-change-transform" style={{ bottom: STAND_Y - 6 }}>
          <Character age={age} look={look} walking={moving} facing={facing} reducedMotion={reduceMotion} height={CHARACTER_HEIGHT} stepSeconds={0.36} />
        </div>
      </Scene>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
        <HoldButton direction={-1} label={t("explore.walkLeft")} testId="explore-left" onHold={hold} onRelease={release} onStep={stepBy}>
          ◀
        </HoldButton>
        <div className="pointer-events-auto flex flex-col items-center gap-1 text-center">
          <p className="hidden rounded-full bg-white/80 px-3 py-1 text-xs text-ink-soft sm:block">{t("explore.controls")}</p>
          <Link href="/timeline" className="rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-ink shadow-soft" data-testid="explore-leave">
            {t("explore.leave")}
          </Link>
        </div>
        <HoldButton direction={1} label={t("explore.walkRight")} testId="explore-right" onHold={hold} onRelease={release} onStep={stepBy}>
          ▶
        </HoldButton>
      </div>
    </div>
  );
}

/** On-screen walk button: hold to keep walking; a keyboard press takes one stride. */
function HoldButton({
  direction,
  label,
  testId,
  onHold,
  onRelease,
  onStep,
  children,
}: {
  direction: -1 | 1;
  label: string;
  testId: string;
  onHold: (direction: -1 | 1) => void;
  onRelease: (direction?: -1 | 1) => void;
  onStep: (direction: -1 | 1) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      data-testid={testId}
      className="pointer-events-auto h-14 w-14 touch-none rounded-full bg-white/90 text-2xl font-black text-ink shadow-card active:scale-95"
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        event.currentTarget.setPointerCapture?.(event.pointerId);
        onHold(direction);
      }}
      onPointerUp={() => onRelease(direction)}
      onPointerCancel={() => onRelease(direction)}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        // Keyboard activation (Enter/Space on the focused button) has no pointer press.
        if (event.detail === 0) onStep(direction);
      }}
    >
      {children}
    </button>
  );
}

function ExitSign({ x, label }: { x: number; label: string }) {
  return (
    <div className="pointer-events-none absolute -translate-x-1/2" style={{ left: x, bottom: STAND_Y }} aria-hidden="true">
      <div className="relative flex flex-col items-center">
        <div className="relative rounded-md bg-[#2a9d8f] px-4 py-2 font-display text-lg font-black uppercase tracking-wider text-white shadow-card">
          {label} →
          <span className="absolute -right-3 top-1/2 h-0 w-0 -translate-y-1/2 border-y-[14px] border-l-[14px] border-y-transparent border-l-[#2a9d8f]" />
        </div>
        <div className="h-24 w-3 rounded-b bg-[#7a5537]" />
      </div>
    </div>
  );
}
