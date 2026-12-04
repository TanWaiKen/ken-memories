import type { ReactNode } from "react";
import type { SceneTheme } from "@/lib/domain/themes";

/*
 * Original, code-drawn scenery for the five chapter themes (D10, FR8.7).
 * Each theme has a sky, a far layer of silhouettes, a midground of objects
 * and a ground strip. Layers are repeating SVG tiles so a scene can be as
 * wide as an explore space needs.
 */

export const FAR_H = 230;
export const MID_H = 170;
export const GROUND_H = 86;

export interface Tile {
  width: number;
  height: number;
  content: ReactNode;
}

export interface ThemeArt {
  sky: [string, string, string];
  sun: { color: string; glow: string; x: string; y: string; size: number; moon?: boolean };
  clouds: "clouds" | "stars";
  far: Tile;
  mid: Tile;
  ground: Tile;
}

function windows(x: number, y: number, cols: number, rows: number, w: number, h: number, gap: number, fill: string, off = "") {
  const out: ReactNode[] = [];
  for (let c = 0; c < cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      const lit = off === "" || (c * 7 + r * 3) % 5 !== 0;
      out.push(<rect key={`${x}-${c}-${r}`} x={x + c * (w + gap)} y={y + r * (h + gap)} width={w} height={h} rx={1.5} fill={lit ? fill : off} />);
    }
  }
  return out;
}

function tree(x: number, base: number, size: number, leaf: string, trunk = "#8d6346"): ReactNode {
  return (
    <g key={`tree-${x}`}>
      <rect x={x - size * 0.08} y={base - size * 0.9} width={size * 0.16} height={size * 0.9} rx={size * 0.05} fill={trunk} />
      <circle cx={x} cy={base - size * 1.05} r={size * 0.42} fill={leaf} />
      <circle cx={x - size * 0.3} cy={base - size * 0.85} r={size * 0.32} fill={leaf} />
      <circle cx={x + size * 0.32} cy={base - size * 0.88} r={size * 0.3} fill={leaf} />
      <circle cx={x - size * 0.1} cy={base - size * 1.2} r={size * 0.12} fill="#ffffff" opacity={0.18} />
    </g>
  );
}

function pine(x: number, base: number, size: number, color: string): ReactNode {
  return (
    <g key={`pine-${x}`}>
      <rect x={x - size * 0.06} y={base - size * 0.25} width={size * 0.12} height={size * 0.25} fill="#7a5537" />
      <polygon points={`${x},${base - size * 1.25} ${x - size * 0.42},${base - size * 0.55} ${x + size * 0.42},${base - size * 0.55}`} fill={color} />
      <polygon points={`${x},${base - size * 0.95} ${x - size * 0.5},${base - size * 0.2} ${x + size * 0.5},${base - size * 0.2}`} fill={color} />
    </g>
  );
}

function house(x: number, base: number, w: number, h: number, wall: string, roof: string, glow: string): ReactNode {
  return (
    <g key={`house-${x}`}>
      <rect x={x} y={base - h} width={w} height={h} fill={wall} />
      <polygon points={`${x - 8},${base - h} ${x + w / 2},${base - h - w * 0.45} ${x + w + 8},${base - h}`} fill={roof} />
      <rect x={x + w * 0.18} y={base - h * 0.7} width={w * 0.22} height={h * 0.25} rx={2} fill={glow} />
      <rect x={x + w * 0.6} y={base - h * 0.7} width={w * 0.22} height={h * 0.25} rx={2} fill={glow} />
      <rect x={x + w * 0.42} y={base - h * 0.42} width={w * 0.16} height={h * 0.42} rx={2} fill={roof} />
    </g>
  );
}

const HOME: ThemeArt = {
  sky: ["#ffcf9f", "#ffe4c2", "#fff4e2"],
  sun: { color: "#ffb347", glow: "#ffd9a0", x: "78%", y: "18%", size: 90 },
  clouds: "clouds",
  far: {
    width: 680,
    height: FAR_H,
    content: (
      <>
        <path d={`M0 ${FAR_H} L0 150 Q 120 95 260 140 T 520 130 T 680 150 L680 ${FAR_H} Z`} fill="#cfe3a8" />
        <path d={`M0 ${FAR_H} L0 185 Q 160 150 340 180 T 680 175 L680 ${FAR_H} Z`} fill="#b7d68f" />
        {house(90, 168, 70, 46, "#f0c9a0", "#c4715a", "#fff1a8")}
        {house(420, 172, 58, 40, "#ecd2b2", "#b5654f", "#fff1a8")}
        {tree(250, 175, 46, "#9cc57a")}
        {tree(590, 178, 40, "#94bf72")}
      </>
    ),
  },
  mid: {
    width: 540,
    height: MID_H,
    content: (
      <>
        {Array.from({ length: 18 }, (_, i) => (
          <g key={`picket-${i}`}>
            <rect x={i * 30} y={MID_H - 52} width={16} height={52} fill="#fffaf3" stroke="#e8d9c4" />
            <polygon points={`${i * 30},${MID_H - 52} ${i * 30 + 8},${MID_H - 62} ${i * 30 + 16},${MID_H - 52}`} fill="#fffaf3" stroke="#e8d9c4" />
          </g>
        ))}
        <rect x={0} y={MID_H - 40} width={540} height={7} fill="#f4ebdd" />
        {tree(120, MID_H - 4, 92, "#7fb069", "#7a5537")}
        <g>
          <rect x={392} y={MID_H - 70} width={6} height={70} fill="#7a5537" />
          <rect x={372} y={MID_H - 92} width={46} height={28} rx={12} fill="#e76f51" />
          <rect x={410} y={MID_H - 104} width={4} height={16} fill="#3b2f2f" />
          <rect x={410} y={MID_H - 104} width={14} height={8} fill="#f4a261" />
        </g>
      </>
    ),
  },
  ground: {
    width: 240,
    height: GROUND_H,
    content: (
      <>
        <rect x={0} y={0} width={240} height={GROUND_H} fill="#a7c97e" />
        <rect x={0} y={0} width={240} height={14} fill="#8fbf62" />
        <rect x={0} y={34} width={240} height={28} fill="#e3c79c" />
        {[16, 70, 130, 190].map((x) => (
          <path key={x} d={`M${x} 14 l3 -9 l3 9 M${x + 8} 14 l2 -7 l2 7`} stroke="#6fa046" strokeWidth={2} fill="none" />
        ))}
        {[40, 150].map((x) => (
          <ellipse key={`stone-${x}`} cx={x} cy={48} rx={9} ry={4} fill="#d1b386" />
        ))}
      </>
    ),
  },
};

const SCHOOL: ThemeArt = {
  sky: ["#8fd3e8", "#c6ecf3", "#effafc"],
  sun: { color: "#ffd166", glow: "#fff0b3", x: "18%", y: "16%", size: 80 },
  clouds: "clouds",
  far: {
    width: 780,
    height: FAR_H,
    content: (
      <>
        <rect x={120} y={98} width={330} height={132} fill="#e88f6c" />
        <rect x={120} y={92} width={330} height={10} fill="#c96e4e" />
        <rect x={250} y={40} width={70} height={60} fill="#e88f6c" />
        <polygon points="240,40 285,8 330,40" fill="#c96e4e" />
        <circle cx={285} cy={66} r={17} fill="#fffaf3" stroke="#c96e4e" strokeWidth={4} />
        <path d="M285 66 L285 55 M285 66 L293 70" stroke="#3b2f2f" strokeWidth={3} strokeLinecap="round" />
        <rect x={360} y={10} width={4} height={82} fill="#6b5a52" />
        <rect x={364} y={12} width={34} height={20} fill="#2a9d8f" />
        {windows(140, 116, 9, 3, 22, 20, 12, "#fdf0d5")}
        <rect x={268} y={186} width={34} height={44} fill="#9c4f36" />
        {tree(60, 225, 64, "#79b473")}
        {tree(530, 225, 70, "#6fa86a")}
        {tree(690, 225, 58, "#79b473")}
      </>
    ),
  },
  mid: {
    width: 520,
    height: MID_H,
    content: (
      <>
        <g>
          <line x1={60} y1={MID_H} x2={100} y2={MID_H - 110} stroke="#e76f51" strokeWidth={7} />
          <line x1={140} y1={MID_H} x2={100} y2={MID_H - 110} stroke="#e76f51" strokeWidth={7} />
          <line x1={180} y1={MID_H} x2={220} y2={MID_H - 110} stroke="#e76f51" strokeWidth={7} />
          <line x1={260} y1={MID_H} x2={220} y2={MID_H - 110} stroke="#e76f51" strokeWidth={7} />
          <rect x={96} y={MID_H - 114} width={128} height={8} rx={4} fill="#c4533a" />
          <line x1={145} y1={MID_H - 106} x2={145} y2={MID_H - 40} stroke="#6b5a52" strokeWidth={2} />
          <line x1={175} y1={MID_H - 106} x2={175} y2={MID_H - 40} stroke="#6b5a52" strokeWidth={2} />
          <rect x={138} y={MID_H - 42} width={44} height={8} rx={3} fill="#264653" />
        </g>
        <g>
          <rect x={360} y={MID_H - 36} width={110} height={10} rx={4} fill="#b5835a" />
          <rect x={360} y={MID_H - 56} width={110} height={8} rx={4} fill="#c79a6f" />
          <rect x={368} y={MID_H - 26} width={8} height={26} fill="#6b5a52" />
          <rect x={454} y={MID_H - 26} width={8} height={26} fill="#6b5a52" />
        </g>
        <circle cx={320} cy={MID_H - 18} r={22} fill="#7fb069" />
        <circle cx={296} cy={MID_H - 10} r={16} fill="#8cc06f" />
      </>
    ),
  },
  ground: {
    width: 200,
    height: GROUND_H,
    content: (
      <>
        <rect x={0} y={0} width={200} height={GROUND_H} fill="#d9826b" />
        <rect x={0} y={0} width={200} height={10} fill="#88c070" />
        <rect x={0} y={26} width={200} height={3} fill="#fbe9dd" />
        <rect x={0} y={52} width={200} height={3} fill="#fbe9dd" />
        <rect x={60} y={66} width={40} height={4} fill="#fbe9dd" opacity={0.7} />
      </>
    ),
  },
};

const CAMPUS: ThemeArt = {
  sky: ["#b8a1d9", "#e8c7dc", "#ffe8e1"],
  sun: { color: "#fff6e9", glow: "#ffd6c9", x: "70%", y: "24%", size: 70 },
  clouds: "clouds",
  far: {
    width: 860,
    height: FAR_H,
    content: (
      <>
        <rect x={40} y={110} width={220} height={120} fill="#b5654f" />
        <polygon points="30,110 150,62 270,110" fill="#8f4b3a" />
        {windows(60, 128, 6, 2, 22, 34, 12, "#ffe5b4")}
        <rect x={330} y={100} width={200} height={130} fill="#e3c9a8" />
        <ellipse cx={430} cy={100} rx={62} ry={50} fill="#d4a373" />
        <rect x={424} y={34} width={12} height={18} fill="#8f6a4a" />
        {[350, 385, 420, 455, 490].map((x) => (
          <rect key={x} x={x} y={130} width={14} height={100} fill="#f5e6d3" />
        ))}
        <rect x={330} y={120} width={200} height={10} fill="#c9a27e" />
        <rect x={600} y={126} width={200} height={104} fill="#a85b47" />
        {windows(618, 142, 6, 2, 20, 30, 11, "#ffe5b4")}
        {tree(570, 228, 60, "#7a9e6e")}
        {tree(830, 228, 56, "#86a878")}
      </>
    ),
  },
  mid: {
    width: 440,
    height: MID_H,
    content: (
      <>
        <g>
          <rect x={80} y={MID_H - 130} width={7} height={130} fill="#3b2f2f" />
          <rect x={70} y={MID_H - 146} width={27} height={20} rx={6} fill="#3b2f2f" />
          <circle cx={83} cy={MID_H - 132} r={22} fill="#ffe8a3" opacity={0.35} />
          <rect x={75} y={MID_H - 140} width={17} height={10} rx={3} fill="#ffe8a3" />
        </g>
        <g>
          <ellipse cx={270} cy={MID_H - 110} rx={42} ry={62} fill="#6f9a6a" />
          <rect x={264} y={MID_H - 60} width={12} height={60} fill="#7a5537" />
        </g>
        <g>
          <rect x={330} y={MID_H - 34} width={90} height={9} rx={4} fill="#5b4636" />
          <rect x={330} y={MID_H - 52} width={90} height={7} rx={3} fill="#6e5643" />
          <rect x={338} y={MID_H - 25} width={6} height={25} fill="#3b2f2f" />
          <rect x={406} y={MID_H - 25} width={6} height={25} fill="#3b2f2f" />
        </g>
      </>
    ),
  },
  ground: {
    width: 120,
    height: GROUND_H,
    content: (
      <>
        <rect x={0} y={0} width={120} height={GROUND_H} fill="#c8956c" />
        <rect x={0} y={0} width={120} height={10} fill="#93b07f" />
        {[10, 30, 50, 70].map((y, row) => (
          <g key={y}>
            <line x1={0} y1={y + 8} x2={120} y2={y + 8} stroke="#ad7b55" strokeWidth={2} />
            {[0, 40, 80].map((x) => (
              <line key={x} x1={x + (row % 2) * 20} y1={y + 8} x2={x + (row % 2) * 20} y2={y + 28} stroke="#ad7b55" strokeWidth={2} />
            ))}
          </g>
        ))}
      </>
    ),
  },
};

const CITY: ThemeArt = {
  sky: ["#1d1f3a", "#3b3d6b", "#6c5b8e"],
  sun: { color: "#f6efe4", glow: "#9a8fc7", x: "82%", y: "16%", size: 56, moon: true },
  clouds: "stars",
  far: {
    width: 720,
    height: FAR_H,
    content: (
      <>
        {[
          [0, 90, 70],
          [80, 40, 60],
          [150, 120, 80],
          [240, 20, 56],
          [306, 80, 90],
          [406, 55, 64],
          [480, 130, 70],
          [560, 30, 76],
          [646, 100, 74],
        ].map(([x, top, w]) => (
          <g key={x}>
            <rect x={x} y={top} width={w} height={FAR_H - top} fill="#2e3157" />
            {windows(x + 8, top + 12, Math.floor((w - 8) / 16), Math.floor((FAR_H - top - 20) / 20), 8, 11, 8, "#ffd166", "#3d4170")}
          </g>
        ))}
        <rect x={262} y={2} width={3} height={20} fill="#2e3157" />
        <circle cx={263.5} cy={2} r={3} fill="#ff6b6b" />
      </>
    ),
  },
  mid: {
    width: 500,
    height: MID_H,
    content: (
      <>
        <g>
          <rect x={40} y={MID_H - 140} width={6} height={140} fill="#22223b" />
          <path d={`M43 ${MID_H - 140} q 0 -14 26 -14`} stroke="#22223b" strokeWidth={6} fill="none" />
          <rect x={62} y={MID_H - 158} width={22} height={9} rx={4} fill="#22223b" />
          <polygon points={`64,${MID_H - 149} 82,${MID_H - 149} 96,${MID_H - 60} 50,${MID_H - 60}`} fill="#ffe8a3" opacity={0.16} />
        </g>
        <g>
          <rect x={170} y={MID_H - 100} width={170} height={100} fill="#4a4e69" />
          <path d={`M164 ${MID_H - 100} h182 l-10 22 h-162 z`} fill="#e76f51" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={174 + i * 28} y={MID_H - 100} width={14} height={22} fill="#f4a261" opacity={0.85} />
          ))}
          <rect x={186} y={MID_H - 66} width={70} height={46} fill="#ffd98e" opacity={0.85} />
          <rect x={272} y={MID_H - 66} width={50} height={66} fill="#2e3157" />
        </g>
        <g>
          <rect x={410} y={MID_H - 92} width={5} height={92} fill="#8d99ae" />
          <circle cx={412} cy={MID_H - 98} r={14} fill="#2a9d8f" stroke="#fffaf3" strokeWidth={3} />
          <rect x={430} y={MID_H - 34} width={56} height={8} rx={3} fill="#8d99ae" />
        </g>
      </>
    ),
  },
  ground: {
    width: 220,
    height: GROUND_H,
    content: (
      <>
        <rect x={0} y={0} width={220} height={GROUND_H} fill="#4a4e5a" />
        <rect x={0} y={0} width={220} height={24} fill="#8d8f99" />
        <rect x={0} y={24} width={220} height={5} fill="#c9cad1" />
        <rect x={30} y={56} width={60} height={5} rx={2} fill="#f2e9e4" opacity={0.8} />
        <rect x={140} y={56} width={60} height={5} rx={2} fill="#f2e9e4" opacity={0.8} />
        {[0, 55, 110, 165].map((x) => (
          <line key={x} x1={x} y1={0} x2={x} y2={24} stroke="#767884" strokeWidth={2} />
        ))}
      </>
    ),
  },
};

const NATURE: ThemeArt = {
  sky: ["#7fd1e8", "#bde8f2", "#ecfaf7"],
  sun: { color: "#ffd60a", glow: "#fff3a3", x: "24%", y: "20%", size: 84 },
  clouds: "clouds",
  far: {
    width: 920,
    height: FAR_H,
    content: (
      <>
        <polygon points={`0,${FAR_H} 180,40 360,${FAR_H}`} fill="#8fb5ae" />
        <polygon points="180,40 150,84 168,78 186,92 206,80 216,86" fill="#ffffff" />
        <polygon points={`260,${FAR_H} 470,20 700,${FAR_H}`} fill="#6e9c8f" />
        <polygon points="470,20 432,72 452,66 474,80 494,66 512,74" fill="#ffffff" />
        <polygon points={`620,${FAR_H} 790,70 920,${FAR_H}`} fill="#8fb5ae" />
        <path d={`M0 ${FAR_H} L0 196 Q 230 168 460 194 T 920 190 L920 ${FAR_H} Z`} fill="#86c39b" />
      </>
    ),
  },
  mid: {
    width: 560,
    height: MID_H,
    content: (
      <>
        {pine(60, MID_H, 120, "#2d6a4f")}
        {pine(130, MID_H, 90, "#40916c")}
        {pine(400, MID_H, 130, "#2d6a4f")}
        <ellipse cx={250} cy={MID_H - 10} rx={40} ry={22} fill="#a3a7a0" />
        <ellipse cx={240} cy={MID_H - 18} rx={14} ry={6} fill="#c4c8c0" />
        {[300, 320, 340, 500, 520].map((x, i) => (
          <g key={x}>
            <line x1={x} y1={MID_H} x2={x} y2={MID_H - 22} stroke="#40916c" strokeWidth={2} />
            <circle cx={x} cy={MID_H - 24} r={5} fill={["#ff8fab", "#ffd166", "#ffffff", "#ff8fab", "#cdb4db"][i]} />
          </g>
        ))}
      </>
    ),
  },
  ground: {
    width: 260,
    height: GROUND_H,
    content: (
      <>
        <rect x={0} y={0} width={260} height={GROUND_H} fill="#95d5b2" />
        <rect x={0} y={0} width={260} height={12} fill="#74c69d" />
        <path d={`M0 38 Q 65 30 130 38 T 260 38 L260 64 Q 195 72 130 64 T 0 64 Z`} fill="#ddb892" />
        {[20, 90, 170, 230].map((x) => (
          <path key={x} d={`M${x} 12 l3 -9 l3 9`} stroke="#52b788" strokeWidth={2} fill="none" />
        ))}
      </>
    ),
  },
};

export const THEME_ART: Record<SceneTheme, ThemeArt> = {
  home: HOME,
  school: SCHOOL,
  campus: CAMPUS,
  city: CITY,
  nature: NATURE,
};
