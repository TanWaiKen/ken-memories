"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** True when the key press belongs to a text field or a button-like control. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

export type ControlKey = "left" | "right" | "action";

function controlFor(event: KeyboardEvent): ControlKey | null {
  if (event.altKey || event.ctrlKey || event.metaKey) return null;
  switch (event.key) {
    case "ArrowLeft":
    case "a":
    case "A":
      return "left";
    case "ArrowRight":
    case "d":
    case "D":
      return "right";
    case "Enter":
    case " ":
      return "action";
    default:
      return null;
  }
}

export interface KeyHandlers {
  onPress?: (key: ControlKey, event: KeyboardEvent) => void;
  onRelease?: (key: ControlKey) => void;
}

/**
 * Keyboard controls for Story mode and explore spaces (FR2.2, FR8.3, NFR4):
 * ←/→ (and A/D) to move, Enter/Space to act. Ignored while typing.
 */
export function useKeyControls(handlers: KeyHandlers, enabled = true): void {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    if (!enabled) return;
    const down = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return;
      const key = controlFor(event);
      if (!key) return;
      // Let Enter/Space activate a focused button or link normally.
      if (key === "action" && event.target instanceof HTMLElement && event.target.closest("button, a")) return;
      event.preventDefault();
      ref.current.onPress?.(key, event);
    };
    const up = (event: KeyboardEvent) => {
      const key = controlFor(event);
      if (key) ref.current.onRelease?.(key);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [enabled]);
}

/** Horizontal swipe detection on an element (FR2.2, FR5.2). */
export function useSwipe(
  target: RefObject<HTMLElement | null>,
  handlers: { onSwipeLeft?: () => void; onSwipeRight?: () => void },
  threshold = 50,
): void {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    const el = target.current;
    if (!el) return;
    let startX = 0;
    let startY = 0;
    let tracking = false;
    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      tracking = true;
    };
    const onEnd = (event: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (Math.abs(dx) < threshold || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      if (dx < 0) ref.current.onSwipeLeft?.();
      else ref.current.onSwipeRight?.();
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchend", onEnd);
    };
  }, [target, threshold]);
}

/** Width of an element in pixels, updated on resize (re-renders only when it changes). */
export function useElementWidth(target: RefObject<HTMLElement | null>, fallback = 960): number {
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const measure = () => {
      const next = el.clientWidth || (typeof window !== "undefined" ? window.innerWidth : fallback) || fallback;
      setWidth((current) => (current === next ? current : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [target, fallback]);
  return width;
}
