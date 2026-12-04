"use client";

import { useId, useImperativeHandle, useRef, type PointerEvent, type ReactNode, type Ref } from "react";
import type { SceneTheme } from "@/lib/domain/themes";
import { FAR_H, GROUND_H, MID_H, THEME_ART, type Tile } from "./sceneArt";

/** Distance from the bottom of the scene to where feet stand on the ground. */
export const STAND_Y = GROUND_H - 18;

/** How fast each layer moves compared with the camera (parallax, D9). */
const FACTOR = { clouds: 0.06, far: 0.22, photo: 0.12, mid: 0.55, ground: 1 } as const;
/** Extra width so a layer still covers a wide (up to 1920 px+) viewport at the far end. */
const SLACK = 2600;

export interface SceneHandle {
  /** Moves every layer for a camera at world x (left edge of the view). */
  setCamera: (x: number) => void;
}

function safeId(raw: string): string {
  return `klm${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

function TileStrip({ tile, width, id }: { tile: Tile; width: number; id: string }) {
  return (
    <svg width={width} height={tile.height} style={{ display: "block" }} aria-hidden="true">
      <defs>
        <pattern id={id} width={tile.width} height={tile.height} patternUnits="userSpaceOnUse">
          {tile.content}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

const CLOUD_TILE: Tile = {
  width: 900,
  height: 150,
  content: (
    <g fill="#ffffff" opacity={0.85}>
      <g>
        <circle cx={90} cy={70} r={26} />
        <circle cx={120} cy={58} r={32} />
        <circle cx={158} cy={70} r={24} />
        <rect x={70} y={70} width={110} height={24} rx={12} />
      </g>
      <g opacity={0.8}>
        <circle cx={520} cy={40} r={18} />
        <circle cx={545} cy={30} r={24} />
        <circle cx={572} cy={42} r={17} />
        <rect x={505} y={40} width={84} height={18} rx={9} />
      </g>
      <g opacity={0.9}>
        <circle cx={760} cy={100} r={20} />
        <circle cx={786} cy={90} r={26} />
        <circle cx={816} cy={102} r={18} />
        <rect x={742} y={100} width={92} height={20} rx={10} />
      </g>
    </g>
  ),
};

const STAR_TILE: Tile = {
  width: 640,
  height: 150,
  content: (
    <g fill="#fffbe6">
      {[
        [30, 20, 1.6],
        [90, 70, 1.2],
        [150, 30, 2],
        [210, 100, 1.3],
        [280, 50, 1.7],
        [350, 15, 1.2],
        [420, 85, 2.1],
        [470, 40, 1.1],
        [540, 110, 1.5],
        [600, 25, 1.8],
      ].map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} opacity={0.85} />
      ))}
    </g>
  ),
};

export interface SceneProps {
  theme: SceneTheme;
  worldWidth: number;
  /** Optional uploaded background picture for this chapter (FR8.7). */
  backgroundSrc?: string | null;
  /** World content (frames, cards, the character), positioned in world pixels. */
  children?: ReactNode;
  /** Fixed content drawn over the scene (HUD, hints). */
  overlay?: ReactNode;
  className?: string;
  onPointerDown?: (event: PointerEvent<HTMLDivElement>) => void;
  ref?: Ref<SceneHandle>;
  label?: string;
}

/**
 * A themed side-scrolling scene with layered parallax: sky, distant
 * silhouettes (or Ken's own picture), midground objects and the ground.
 * The parent moves the camera through the imperative handle on every frame,
 * so React never re-renders the scene while walking (NFR9).
 */
export function Scene({ theme, worldWidth, backgroundSrc, children, overlay, className = "", onPointerDown, ref, label }: SceneProps) {
  const art = THEME_ART[theme];
  const baseId = safeId(useId());
  const skyLayer = useRef<HTMLDivElement>(null);
  const farLayer = useRef<HTMLDivElement>(null);
  const midLayer = useRef<HTMLDivElement>(null);
  const groundLayer = useRef<HTMLDivElement>(null);

  useImperativeHandle(
    ref,
    () => ({
      setCamera(x: number) {
        for (const layer of [skyLayer, farLayer, midLayer, groundLayer]) {
          const el = layer.current;
          if (!el) continue;
          const factor = Number(el.dataset.factor ?? "1");
          el.style.transform = `translate3d(${(-x * factor).toFixed(2)}px,0,0)`;
        }
      },
    }),
    [],
  );

  const widthFor = (factor: number) => Math.ceil(worldWidth * factor + SLACK);

  return (
    <div
      className={`relative overflow-hidden select-none touch-pan-y ${className}`}
      style={{ background: `linear-gradient(180deg, ${art.sky[0]} 0%, ${art.sky[1]} 55%, ${art.sky[2]} 100%)` }}
      onPointerDown={onPointerDown}
      data-testid="scene"
      data-theme={theme}
      role="group"
      aria-label={label}
    >
      <div
        aria-hidden="true"
        className="absolute rounded-full"
        style={{
          left: art.sun.x,
          top: art.sun.y,
          width: art.sun.size,
          height: art.sun.size,
          background: art.sun.color,
          boxShadow: `0 0 60px 24px ${art.sun.glow}`,
          transform: "translate(-50%, -50%)",
        }}
      >
        {art.sun.moon ? (
          <>
            <span className="absolute rounded-full bg-[#e3d9cc]" style={{ left: "22%", top: "30%", width: "18%", height: "18%" }} />
            <span className="absolute rounded-full bg-[#e3d9cc]" style={{ left: "55%", top: "55%", width: "12%", height: "12%" }} />
          </>
        ) : null}
      </div>

      <div ref={skyLayer} data-factor={FACTOR.clouds} className="absolute left-0 top-[6%] will-change-transform" aria-hidden="true">
        <TileStrip tile={art.clouds === "stars" ? STAR_TILE : CLOUD_TILE} width={widthFor(FACTOR.clouds)} id={`${baseId}-sky`} />
      </div>

      {backgroundSrc ? (
        <div
          ref={farLayer}
          data-factor={FACTOR.photo}
          className="absolute left-0 top-0 will-change-transform"
          style={{ bottom: GROUND_H - 4, width: widthFor(FACTOR.photo) }}
          aria-hidden="true"
        >
          <img src={backgroundSrc} alt="" className="h-full w-full object-cover" draggable={false} />
        </div>
      ) : (
        <div ref={farLayer} data-factor={FACTOR.far} className="absolute left-0 will-change-transform" style={{ bottom: GROUND_H - 6, height: FAR_H }} aria-hidden="true">
          <TileStrip tile={art.far} width={widthFor(FACTOR.far)} id={`${baseId}-far`} />
        </div>
      )}

      <div ref={midLayer} data-factor={FACTOR.mid} className="absolute left-0 will-change-transform" style={{ bottom: GROUND_H - 4, height: MID_H }} aria-hidden="true">
        <TileStrip tile={art.mid} width={widthFor(FACTOR.mid)} id={`${baseId}-mid`} />
      </div>

      <div ref={groundLayer} data-factor={FACTOR.ground} className="absolute inset-y-0 left-0 will-change-transform" style={{ width: widthFor(FACTOR.ground) }}>
        <div className="absolute bottom-0 left-0" aria-hidden="true">
          <TileStrip tile={art.ground} width={widthFor(FACTOR.ground)} id={`${baseId}-ground`} />
        </div>
        <div className="absolute inset-0">{children}</div>
      </div>

      {overlay}
    </div>
  );
}
