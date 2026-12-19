import { Bow } from "./Bow";

const PAPERS = {
  green: { front: "#1f8250", side: "#14613a", lid: "#2b9b62", dots: "#6cc795", ribbon: "#cf2734", ribbonShade: "#8a1522", bow: "red" },
  red: { front: "#cf2734", side: "#a51a28", lid: "#e0424e", dots: "#f2747c", ribbon: "#f0b93c", ribbonShade: "#cf8a14", bow: "gold" },
  cream: { front: "#f6ecd8", side: "#dcc7a0", lid: "#fffaf0", dots: "#dcc7a0", ribbon: "#cf2734", ribbonShade: "#8a1522", bow: "red" },
} as const;

interface Props { x?: number; y?: number; w: number; h: number; paper: keyof typeof PAPERS }

const measure = (w: number, h: number) => ({ half: w / 2, shade: w * 0.16, band: Math.min(w * 0.13, 44), top: Math.min(h * 0.2, 46) });

/** Wrapped present standing on (x, y), its middle. */
export function Gift({ x = 0, y = 0, ...size }: Props) {
  return <g transform={`translate(${x} ${y})`}><GiftBox {...size} /><GiftLid {...size} /></g>;
}

export function GiftBox({ w, h, paper }: Props) {
  const { front, side, dots, ribbon, ribbonShade } = PAPERS[paper];
  const { half, shade, band, top } = measure(w, h);
  const rows = Math.floor((h - top) / 34), columns = Math.floor(w / 34);
  return (
    <>
      <ellipse cy="3" rx={half * 1.12} ry={Math.min(14, w * 0.06)} fill="#8ea3cb" opacity="0.55" />
      <path d={`M${-half} ${-h + top}H${half}V0H${-half}Z`} fill={front} />
      <path d={`M${half - shade} ${-h + top}H${half}V0H${half - shade * 1.25}Z`} fill={side} />
      {Array.from({ length: rows * columns }, (_, i) => {
        const row = Math.floor(i / columns), dx = -half + ((i % columns) + (row % 2 ? 0.9 : 0.45)) * (w / columns);
        return dx < half - 8 && <circle key={i} cx={dx} cy={-h + top + 22 + row * 34} r="4" fill={dots} opacity="0.55" />;
      })}
      <path d={`M${-band / 2} ${-h + top}H${band / 2}V0H${-band / 2}Z`} fill={ribbon} />
      <path d={`M${band / 2 - band * 0.28} ${-h + top}H${band / 2}V0H${band / 2 - band * 0.28}Z`} fill={ribbonShade} />
      <path d={`M${-half} ${-h + top}H${half}V${-h + top + 9}H${-half}Z`} fill="#1d0a10" opacity="0.25" />
    </>
  );
}

/** A little wider than the box, with the bow. */
export function GiftLid({ w, h, paper }: Props) {
  const { side, lid, ribbon, ribbonShade, bow } = PAPERS[paper];
  const { half, shade, band, top } = measure(w, h);
  return (
    <>
      <rect x={-half - 11} y={-h} width={w + 22} height={top} rx="5" fill={lid} />
      <path d={`M${half - shade} ${-h}H${half + 6}Q${half + 11} ${-h} ${half + 11} ${-h + 5}V${-h + top - 5}Q${half + 11} ${-h + top} ${half + 6} ${-h + top}H${half - shade}Z`} fill={side} />
      <rect x={-band / 2 - 2} y={-h} width={band + 4} height={top} fill={ribbon} />
      <rect x={band / 2 - band * 0.28} y={-h} width={band * 0.28 + 2} height={top} fill={ribbonShade} />
      <g transform={`translate(0 ${-h - 6}) scale(${Math.min(1.5, w / 150)})`}><Bow color={bow} /></g>
    </>
  );
}
