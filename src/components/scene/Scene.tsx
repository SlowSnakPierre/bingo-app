import { memo, type CSSProperties } from "react";
import { Sleigh } from "../Sleigh";
import { Fir } from "./Fir";
import { Garland, type Lights } from "./Garland";
import { Mountains } from "./Mountains";
import { round, seeded } from "./random";
import { Special } from "./Special";
import { Village, WINDOWS_AT } from "./Village";
import { VillageLife } from "./VillageLife";

const random = seeded(2026);

const STARS = Array.from({ length: 170 }, () => {
  const depth = random();
  return { x: round(random() * 1920), y: round(60 + random() ** 1.4 * 500), r: round(0.6 + depth ** 4 * 2.2), opacity: round(0.3 + depth * 0.7) };
});
const SPARKLES = [[560, 130, 11], [830, 150, 8], [1090, 250, 10], [500, 400, 7], [690, 420, 6], [1010, 90, 7]] as const;

/** A row of firs: they get taller where the row is not seen from the front. */
const wood = (count: number, y: number, h: number) => Array.from({ length: count }, (_, i) => ({
  x: round(((i + random() * 0.7) * 1960) / count - 20), y: round(y + random() * 14), h: round(h * (0.7 + random() * 0.6)),
}));
const FAR_WOOD = wood(62, 668, 62);
const NEAR_WOOD = wood(34, 716, 96);

const FLAKES = Array.from({ length: 44 }, (_, i) => ({
  left: `${round((i * 37.7) % 100)}%`,
  "--size": `${3 + ((i * 7) % 7)}px`,
  "--drift": `${((i * 29) % 120) - 60}px`,
  animationDuration: `${14 + ((i * 5) % 16)}s`,
  animationDelay: `-${round((i * 3.3) % 30)}s`,
}) as CSSProperties);

const stops = (...list: [offset: number, color: string, opacity?: number][]) =>
  list.map(([offset, color, opacity = 1]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />);

const MOON = { cx: 618, cy: 262 };

interface Props {
  open: "welcome" | "win" | null;
  lights: Lights;
  /** Number of the sleigh's flight: a new one starts each time it changes; 0 for none yet. */
  flight: number;
  /** Balls out in this game, and whether a full card has been won: the village lights up. */
  drawnCount: number;
  treeLit: boolean;
  /** Ball that has just come out, if it is to have its surprise. */
  ball: number | null;
}

/** The snowy village at night, behind the game. Where nothing covers it (`open`), the moon leaves room for the title. */
export function Scene({ open, lights, flight, drawnCount, treeLit, ball }: Props) {
  return (
    <div className="scene" data-open={open ?? undefined} aria-hidden="true">
      <Landscape litWindows={open ? WINDOWS_AT.length : WINDOWS_AT.filter((count) => drawnCount >= count).length}
        treeLit={open !== null || treeLit} />
      <VillageLife treeLit={open !== null || treeLit} />
      {/* Hidden, not removed, behind a win: it would start again once the win is closed. */}
      <div style={{ visibility: open ? "hidden" : undefined }}><Special key={ball} ball={ball} /></div>
      {open === "welcome" ? <div className="flight" data-again="true"><Sleigh /></div>
        : open === null && flight > 0 && <div key={flight} className="flight"><Sleigh /></div>}
      <Garland lights={lights} />
      {FLAKES.map((style, i) => <i key={i} style={style} />)}
    </div>
  );
}

/** Drawn again only when a light goes on. */
const Landscape = memo(function Landscape({ litWindows, treeLit }: { litWindows: number; treeLit: boolean }) {
  return (
      <svg className="landscape" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            {stops([0, "#081430"], [0.28, "#12295a"], [0.48, "#2f4d8c"], [0.6, "#7a78b4"], [0.68, "#e3a7a8"])}
          </linearGradient>
          <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">{stops([0, "#c3c4e6", 0], [1, "#c9d3ee", 0.85])}</linearGradient>
          <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1">{stops([0, "#c6d5ef"], [1, "#9db3da"])}</linearGradient>
          <linearGradient id="snow" x1="0" y1="0" x2="0" y2="1">{stops([0, "#fafcff"], [0.35, "#e3ebf8"], [1, "#bccce6"])}</linearGradient>
          <radialGradient id="halo">{stops([0, "#fff0c4", 0.6], [0.3, "#cfd6ff", 0.24], [1, "#9fb4ff", 0])}</radialGradient>
          <radialGradient id="moon" cx="0.38" cy="0.35">{stops([0, "#fffdf2"], [0.7, "#ffeec2"], [1, "#f2d596"])}</radialGradient>
          <radialGradient id="lamp">{stops([0, "#ffd98a", 0.6], [1, "#ffd98a", 0])}</radialGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#sky)" />
        {STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.opacity} />)}
        {SPARKLES.map(([x, y, r]) => (
          <path key={x} transform={`translate(${x} ${y})`} fill="#fff8df"
            d={`M0 ${-r}Q0 0 ${r} 0Q0 0 0 ${r}Q0 0 ${-r} 0Q0 0 0 ${-r}Z`} />
        ))}
        <g className="moon">
        <circle {...MOON} r="300" fill="url(#halo)" />
        <circle {...MOON} r="66" fill="url(#moon)" />
        {[[-22, -14, 13], [14, 18, 17], [24, -24, 8], [-20, 28, 8]].map(([x, y, r]) => (
          <circle key={x} cx={MOON.cx + x!} cy={MOON.cy + y!} r={r} fill="#e8cb8c" opacity="0.4" />
        ))}
        </g>

        <Mountains base={700} lit="#8089bd" shade="#666fa8" snow="#d5dcf3" snowShade="#a3add6"
          peaks={[[60, 500, 260], [420, 470, 290], [800, 490, 270], [1150, 450, 300], [1500, 480, 280], [1850, 460, 280]]} />
        <Mountains base={720} lit="#5f74ad" shade="#455a94" snow="#eff3fd" snowShade="#a9b9e0"
          peaks={[[230, 530, 270], [610, 545, 240], [980, 505, 290], [1330, 550, 250], [1690, 520, 290]]} />
        <rect y="520" width="1920" height="190" fill="url(#haze)" />

        {FAR_WOOD.map((tree) => <Fir key={tree.x} {...tree} lit="#6f8db5" shade="#5c79a4" snow="#cfdcf2" />)}
        <path d="M0 676Q240 640 520 668T1080 662T1920 660V900H0Z" fill="url(#hill)" />
        {NEAR_WOOD.map((tree) => <Fir key={tree.x} {...tree} lit="#356781" shade="#27506b" snow="#dfe9f8" />)}
        <path d="M0 722Q300 690 640 722T1300 716T1920 722V1000H0Z" fill="#d3dff3" />
        <Village litWindows={litWindows} treeLit={treeLit} />
        <path d="M0 760Q190 726 430 752T900 758T1420 750T1920 756V1080H0Z" fill="url(#snow)" />
        {/* Drifts in the foreground */}
        <path d="M0 800Q260 768 560 800T1120 806T1920 796V830Q1300 850 900 826T0 838Z" fill="#fff" opacity="0.55" />
        <Fir x={14} y={792} h={250} lit="#1f5f4a" shade="#134334" snow="#f0f5fd" />
        <Fir x={1912} y={800} h={300} lit="#1f5f4a" shade="#134334" snow="#f0f5fd" />
      </svg>
  );
});
