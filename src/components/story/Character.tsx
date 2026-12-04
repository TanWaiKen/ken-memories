import type { CSSProperties } from "react";
import { shade, tint } from "@/lib/color";
import { lifeStage, type LifeStage } from "@/lib/domain/character";
import type { CharacterLook, HairStyle } from "@/lib/domain/themes";

/*
 * Ken's character: an original chibi figure drawn entirely in SVG (D10).
 * Four life stages change the proportions (FR8.2): big head and short legs
 * for the toddler, longer legs and a smaller head as he grows. Colours come
 * from the look picked in the Studio (FR8.7). The walk cycle swings arms and
 * legs with CSS keyframes (globals.css) and is switched off for reduced
 * motion (NFR4).
 */

interface Dims {
  headR: number;
  torsoW: number;
  torsoH: number;
  legL: number;
  armL: number;
  legW: number;
  eyeScale: number;
}

const DIMS: Record<LifeStage, Dims> = {
  toddler: { headR: 29, torsoW: 42, torsoH: 30, legL: 17, armL: 21, legW: 12, eyeScale: 1.2 },
  child: { headR: 26, torsoW: 38, torsoH: 38, legL: 31, armL: 29, legW: 11, eyeScale: 1.08 },
  teen: { headR: 23.5, torsoW: 37, torsoH: 48, legL: 45, armL: 39, legW: 11, eyeScale: 1 },
  adult: { headR: 22.5, torsoW: 40, torsoH: 54, legL: 53, armL: 45, legW: 12, eyeScale: 0.96 },
};

const CX = 60;
const FOOT_Y = 194;
const INK = "#2b2020";

interface Geometry extends Dims {
  legTop: number;
  legBottom: number;
  torsoTop: number;
  torsoBottom: number;
  shoulderY: number;
  headY: number;
}

function geometry(stage: LifeStage): Geometry {
  const d = DIMS[stage];
  const legBottom = FOOT_Y - 5;
  const legTop = legBottom - d.legL;
  const torsoBottom = legTop + 7;
  const torsoTop = torsoBottom - d.torsoH;
  return { ...d, legBottom, legTop, torsoTop, torsoBottom, shoulderY: torsoTop + 7, headY: torsoTop - d.headR + 8 };
}

function Leg({ g, x, color, shoe, className }: { g: Geometry; x: number; color: string; shoe: string; className: string }) {
  return (
    <g className={`klm-limb ${className}`}>
      <rect x={x - g.legW / 2} y={g.legTop} width={g.legW} height={g.legBottom - g.legTop + 2} rx={g.legW / 2} fill={color} stroke={shade(color, 0.3)} strokeWidth={1.2} />
      <ellipse cx={x + 3} cy={g.legBottom + 2} rx={g.legW * 0.72} ry={4.6} fill={shoe} stroke={shade(shoe, 0.35)} strokeWidth={1.2} />
    </g>
  );
}

function Arm({ g, x, sleeve, skin, className }: { g: Geometry; x: number; sleeve: string; skin: string; className: string }) {
  const w = 9.5;
  return (
    <g className={`klm-limb ${className}`}>
      <rect x={x - w / 2} y={g.shoulderY - 3} width={w} height={g.armL} rx={w / 2} fill={sleeve} stroke={shade(sleeve, 0.3)} strokeWidth={1.2} />
      <circle cx={x} cy={g.shoulderY - 3 + g.armL} r={5.4} fill={skin} stroke={shade(skin, 0.25)} strokeWidth={1.1} />
    </g>
  );
}

function BackHair({ style, g, color }: { style: HairStyle; g: Geometry; color: string }) {
  const r = g.headR;
  const y = g.headY;
  if (style !== "long") return null;
  return <rect x={CX - r * 1.08} y={y - r * 0.3} width={r * 2.16} height={r * 1.55} rx={r * 0.55} fill={shade(color, 0.08)} stroke={shade(color, 0.35)} strokeWidth={1.3} />;
}

function capPath(r: number, y: number, fringe: string): string {
  return `M ${CX - r * 1.03} ${y + r * 0.08} C ${CX - r * 1.12} ${y - r * 1.3} ${CX + r * 1.12} ${y - r * 1.3} ${CX + r * 1.03} ${y + r * 0.08} ${fringe} Z`;
}

function FrontHair({ style, g, color, toddler }: { style: HairStyle; g: Geometry; color: string; toddler: boolean }) {
  const r = g.headR;
  const y = g.headY;
  const stroke = shade(color, 0.35);
  const sideFringe = `Q ${CX + r * 0.8} ${y - r * 0.42} ${CX + r * 0.38} ${y - r * 0.36} Q ${CX + r * 0.05} ${y - r * 0.08} ${CX - r * 0.22} ${y - r * 0.4} Q ${CX - r * 0.62} ${y - r * 0.28} ${CX - r * 1.03} ${y + r * 0.08}`;
  const pieces = [<path key="cap" d={capPath(r, y, sideFringe)} fill={color} stroke={stroke} strokeWidth={1.3} strokeLinejoin="round" />];

  if (style === "curly") {
    for (let angle = 195; angle <= 345; angle += 25) {
      const rad = (angle * Math.PI) / 180;
      pieces.push(
        <circle key={`c${angle}`} cx={CX + Math.cos(rad) * r * 0.92} cy={y + Math.sin(rad) * r * 0.92} r={r * 0.3} fill={color} stroke={stroke} strokeWidth={1.1} />,
      );
    }
  }
  if (style === "spiky") {
    const tips = [-0.85, -0.45, 0, 0.45, 0.85].map((t, i) => {
      const baseX = CX + t * r;
      const baseY = y - Math.sqrt(Math.max(0, 1 - t * t)) * r * 0.95;
      const tipX = baseX + t * r * 0.35;
      const tipY = baseY - r * (i % 2 === 0 ? 0.5 : 0.62);
      return `${baseX - r * 0.2},${baseY + r * 0.1} ${tipX},${tipY} ${baseX + r * 0.2},${baseY + r * 0.1}`;
    });
    tips.forEach((points, i) =>
      pieces.push(<polygon key={`s${i}`} points={points} fill={color} stroke={stroke} strokeWidth={1.1} strokeLinejoin="round" />),
    );
  }
  if (style === "bun") {
    pieces.push(
      <circle key="bun" cx={CX} cy={y - r * 1.05} r={r * 0.4} fill={color} stroke={stroke} strokeWidth={1.3} />,
      <rect key="band" x={CX - r * 0.28} y={y - r * 0.78} width={r * 0.56} height={r * 0.14} rx={r * 0.07} fill={tint(color, 0.45)} />,
    );
  }
  if (style === "long") {
    pieces.push(
      <path key="side" d={`M ${CX - r * 1.03} ${y + r * 0.05} Q ${CX - r * 1.12} ${y + r * 0.7} ${CX - r * 0.86} ${y + r * 0.95}`} fill="none" stroke={stroke} strokeWidth={1.2} />,
    );
  }
  if (toddler) {
    pieces.push(
      <path key="tuft" d={`M ${CX + 2} ${y - r * 1.0} q -4 -10 4 -12 q 7 -1 3 7`} fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" />,
    );
  }
  pieces.push(
    <path key="shine" d={`M ${CX - r * 0.6} ${y - r * 0.62} Q ${CX - r * 0.2} ${y - r * 0.92} ${CX + r * 0.25} ${y - r * 0.88}`} fill="none" stroke={tint(color, 0.45)} strokeWidth={2.4} strokeLinecap="round" opacity={0.7} />,
  );
  return <g>{pieces}</g>;
}

function Face({ g, skin }: { g: Geometry; skin: string }) {
  const r = g.headR;
  const y = g.headY;
  const dx = 3;
  const eyeY = y + r * 0.14;
  const rx = r * 0.12 * g.eyeScale;
  const ry = r * 0.165 * g.eyeScale;
  const eyes = [-1, 1].map((side) => {
    const ex = CX + dx + side * r * 0.36;
    return (
      <g key={side}>
        <ellipse cx={ex} cy={eyeY} rx={rx} ry={ry} fill={INK} />
        <circle cx={ex + rx * 0.35} cy={eyeY - ry * 0.4} r={rx * 0.45} fill="#fff" />
      </g>
    );
  });
  return (
    <g>
      {[-1, 1].map((side) => (
        <circle key={`ear${side}`} cx={CX + side * r * 0.97} cy={y + r * 0.12} r={r * 0.17} fill={skin} stroke={shade(skin, 0.25)} strokeWidth={1.1} />
      ))}
      <circle cx={CX} cy={y} r={r} fill={skin} stroke={shade(skin, 0.25)} strokeWidth={1.4} />
      {eyes}
      {[-1, 1].map((side) => (
        <ellipse key={`cheek${side}`} cx={CX + dx + side * r * 0.58} cy={y + r * 0.42} rx={r * 0.15} ry={r * 0.09} fill="#f28b82" opacity={0.5} />
      ))}
      <path d={`M ${CX + dx - 4} ${y + r * 0.44} Q ${CX + dx} ${y + r * 0.44 + 4} ${CX + dx + 4} ${y + r * 0.44}`} fill="none" stroke="#7a3e2e" strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}

interface Outfit {
  top: string;
  legs: string;
  shoes: string;
  sleeve: string;
}

function outfitFor(stage: LifeStage, look: CharacterLook): Outfit {
  const top = look.outfitColor;
  switch (stage) {
    case "toddler":
      return { top, legs: tint(top, 0.15), shoes: shade(top, 0.35), sleeve: top };
    case "child":
      return { top, legs: look.skinTone, shoes: "#4a3b35", sleeve: top };
    case "teen":
      return { top, legs: "#4a6fa5", shoes: "#f7f3ee", sleeve: top };
    default:
      return { top, legs: "#3d405b", shoes: "#3b2f2f", sleeve: top };
  }
}

function TorsoDetails({ stage, g, outfit }: { stage: LifeStage; g: Geometry; outfit: Outfit }) {
  const left = CX - g.torsoW / 2;
  const dark = shade(outfit.top, 0.25);
  if (stage === "toddler") {
    return <ellipse cx={CX} cy={g.torsoTop + 7} rx={g.torsoW * 0.32} ry={6} fill="#fffaf3" stroke={shade("#fffaf3", 0.2)} strokeWidth={1} />;
  }
  if (stage === "child") {
    return (
      <g>
        <rect x={left + 1} y={g.torsoBottom - 13} width={g.torsoW - 2} height={13} rx={5} fill={dark} />
        <path d={`M ${left + 9} ${g.torsoTop + 2} L ${left + 12} ${g.torsoBottom - 14}`} stroke="#264653" strokeWidth={3} strokeLinecap="round" />
        <path d={`M ${left + g.torsoW - 9} ${g.torsoTop + 2} L ${left + g.torsoW - 12} ${g.torsoBottom - 14}`} stroke="#264653" strokeWidth={3} strokeLinecap="round" />
      </g>
    );
  }
  if (stage === "teen") {
    return (
      <g>
        <path d={`M ${CX - 4} ${g.torsoTop + 6} l -1 12 M ${CX + 4} ${g.torsoTop + 6} l 1 12`} stroke="#fffaf3" strokeWidth={1.6} strokeLinecap="round" />
        <rect x={CX - g.torsoW * 0.3} y={g.torsoBottom - 20} width={g.torsoW * 0.6} height={10} rx={4} fill={dark} opacity={0.55} />
      </g>
    );
  }
  return (
    <g>
      <path d={`M ${CX - 9} ${g.torsoTop + 1} L ${CX} ${g.torsoTop + 10} L ${CX + 9} ${g.torsoTop + 1} Z`} fill="#fffaf3" stroke={shade("#fffaf3", 0.25)} strokeWidth={1} />
      <path d={`M ${left + 5} ${g.torsoTop + 3} L ${left + g.torsoW - 6} ${g.torsoBottom - 6}`} stroke="#6b4f3a" strokeWidth={3} strokeLinecap="round" opacity={0.85} />
    </g>
  );
}

function BackExtras({ stage, g, outfit }: { stage: LifeStage; g: Geometry; outfit: Outfit }) {
  const left = CX - g.torsoW / 2;
  if (stage === "child") {
    // School backpack peeking out behind the body.
    return <rect x={left - 7} y={g.torsoTop + 3} width={16} height={g.torsoH * 0.62} rx={6} fill="#2a9d8f" stroke={shade("#2a9d8f", 0.3)} strokeWidth={1.2} />;
  }
  if (stage === "teen") {
    // Hoodie hood behind the neck.
    return <ellipse cx={CX} cy={g.torsoTop + 1} rx={g.torsoW * 0.42} ry={9} fill={shade(outfit.top, 0.15)} stroke={shade(outfit.top, 0.35)} strokeWidth={1.2} />;
  }
  return null;
}

export interface CharacterProps {
  /** Age at the memory being shown; picks the life stage (FR8.2). */
  age: number;
  look: CharacterLook;
  walking?: boolean;
  facing?: "left" | "right";
  reducedMotion?: boolean;
  /** Rendered height in pixels of the full drawing area. */
  height?: number;
  label?: string;
  className?: string;
  style?: CSSProperties;
  /** Duration of one step of the walk cycle, in seconds. */
  stepSeconds?: number;
}

export function Character({
  age,
  look,
  walking = false,
  facing = "right",
  reducedMotion = false,
  height = 150,
  label,
  className = "",
  style,
  stepSeconds = 0.46,
}: CharacterProps) {
  const stage = lifeStage(age);
  const g = geometry(stage);
  const outfit = outfitFor(stage, look);
  const isWalking = walking && !reducedMotion;
  const flip = facing === "left" ? `translate(120 0) scale(-1 1)` : undefined;

  return (
    <svg
      viewBox="0 0 120 200"
      width={height * 0.6}
      height={height}
      role={label === "" ? undefined : "img"}
      aria-label={label === "" ? undefined : (label ?? stage)}
      aria-hidden={label === "" ? true : undefined}
      data-testid="character"
      data-stage={stage}
      data-walking={isWalking ? "true" : "false"}
      className={`klm-char overflow-visible ${className}`}
      style={{ ...style, ["--klm-step" as string]: `${stepSeconds}s` }}
    >
      <ellipse cx={CX} cy={FOOT_Y + 2} rx={g.torsoW * 0.62} ry={3.6} fill="#000" opacity={0.14} />
      <g transform={flip}>
        <Leg g={g} x={CX - 4} color={shade(outfit.legs, 0.12)} shoe={shade(outfit.shoes, 0.1)} className="klm-leg-back" />
        <Arm g={g} x={CX - g.torsoW / 2 + 2} sleeve={shade(outfit.sleeve, 0.12)} skin={shade(look.skinTone, 0.06)} className="klm-arm-back" />
        <g className="klm-torso">
          <BackExtras stage={stage} g={g} outfit={outfit} />
          <rect
            x={CX - g.torsoW / 2}
            y={g.torsoTop}
            width={g.torsoW}
            height={g.torsoBottom - g.torsoTop}
            rx={Math.min(15, g.torsoW / 2.6)}
            fill={outfit.top}
            stroke={shade(outfit.top, 0.3)}
            strokeWidth={1.4}
          />
          <TorsoDetails stage={stage} g={g} outfit={outfit} />
          <BackHair style={look.hairStyle} g={g} color={look.hairColor} />
          <Face g={g} skin={look.skinTone} />
          <FrontHair style={look.hairStyle} g={g} color={look.hairColor} toddler={stage === "toddler"} />
        </g>
        <Leg g={g} x={CX + 4} color={outfit.legs} shoe={outfit.shoes} className="klm-leg-front" />
        <Arm g={g} x={CX + g.torsoW / 2 - 2} sleeve={outfit.sleeve} skin={look.skinTone} className="klm-arm-front" />
      </g>
    </svg>
  );
}
