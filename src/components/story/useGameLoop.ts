"use client";

import { useEffect, useRef } from "react";

/**
 * A requestAnimationFrame loop (D9, NFR9). The callback receives the time
 * since the previous frame (capped at 50 ms so a slow frame never makes the
 * character jump) and returns false when it has nothing left to animate.
 * The loop pauses while the tab is hidden and resumes when it is shown.
 * Callers update DOM transforms through refs, so frames do not re-render React.
 */
export function useGameLoop(step: (dtMs: number) => boolean | void, active: boolean): void {
  const stepRef = useRef(step);

  useEffect(() => {
    stepRef.current = step;
  });

  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    let frame = 0;
    let last = 0;
    let running = true;

    const tick = (now: number) => {
      if (!running) return;
      const dt = last === 0 ? 16 : Math.min(50, now - last);
      last = now;
      const keepGoing = stepRef.current(dt);
      if (keepGoing === false) {
        running = false;
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (frame) window.cancelAnimationFrame(frame);
      running = true;
      last = 0;
      frame = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        window.cancelAnimationFrame(frame);
        frame = 0;
      } else {
        start();
      }
    };

    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [active]);
}
