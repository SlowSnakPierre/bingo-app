import { round, seeded } from "./random";

type Peak = readonly [x: number, y: number, halfWidth: number];

interface Props { peaks: readonly Peak[]; base: number; lit: string; shade: string; snow: string; snowShade: string }

/** Snowy peaks lit from the left: each has a bright face, a shaded one and a jagged snow line. */
export function Mountains({ peaks, base, lit, shade, snow, snowShade }: Props) {
  return peaks.map(([x, y, half], index) => {
    const random = seeded(index * 97 + 13);
    const height = base - y;
    // The ridge comes down from the summit towards the viewer, in zigzag.
    const ridge = Array.from({ length: 6 }, (_, i) => {
      const t = (i + 1) / 6;
      return [x + (i % 2 ? -1 : 1) * half * 0.07 * (0.5 + random()) + half * 0.12 * t, y + height * t] as const;
    });
    const slope = (side: -1 | 1) => Array.from({ length: 7 }, (_, i) => {
      const t = (i + 1) / 7;
      return [x + side * half * t, y + height * (t + (i < 6 ? (random() - 0.5) * 0.09 : 0))] as const;
    });
    const left = slope(-1), right = slope(1);
    const cap = (edge: readonly (readonly [number, number])[], side: -1 | 1) => {
      const [ex, ey] = edge[2]!, [rx, ry] = ridge[2]!;
      const teeth = Array.from({ length: 5 }, (_, i) => {
        const t = (i + 1) / 6;
        return [ex + (rx - ex) * t, ey + (ry - ey) * t + (i % 2 ? -1 : 1) * height * (0.05 + random() * 0.05)] as const;
      });
      return line([[x, y], edge[0]!, edge[1]!, [ex, ey], ...teeth, [rx + side, ry], ridge[1]!, ridge[0]!]);
    };
    return (
      <g key={x}>
        <path d={line([[x, y], ...left, ...ridge.toReversed()])} fill={lit} />
        <path d={line([[x, y], ...right, ...ridge.toReversed()])} fill={shade} />
        <path d={cap(left, -1)} fill={snow} />
        <path d={cap(right, 1)} fill={snowShade} />
      </g>
    );
  });
}

const line = (points: readonly (readonly [number, number])[]) =>
  `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join("L")}Z`;
