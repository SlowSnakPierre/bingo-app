import { round, seeded } from "./random";

interface Props { x: number; y: number; h: number; lit: string; shade: string; snow: string; children?: React.ReactNode }

/** Fir tree standing on (x, y), its branches loaded with snow, lit from the left. */
export function Fir({ x, y, h, lit, shade, snow, children }: Props) {
  const random = seeded(Math.round(x * 7 + h));
  const tiers = Array.from({ length: 5 }, (_, i) => {
    const top = -h + i * h * 0.165;
    const half = h * (0.1 + i * 0.052) * (0.94 + random() * 0.12);
    return { top, half, bottom: top + h * 0.27 };
  });
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-h * 0.025} ${-h * 0.12}H${h * 0.025}L${h * 0.035} 0H${-h * 0.035}Z`} fill="#3a2018" />
      {tiers.toReversed().map(({ top, half, bottom }) => {
        // Drooping branch tips along the bottom edge.
        const tips = (from: number, to: number) => Array.from({ length: 3 }, (_, i) => {
          const a = from + ((to - from) * (i + 0.5)) / 3, b = from + ((to - from) * (i + 1)) / 3;
          const sag = (at: number) => bottom + h * 0.035 * (1 - (at / half) ** 2);
          return `Q${round(a)} ${round(sag(a) - h * 0.035)} ${round(b)} ${round(sag(b))}`;
        }).join("");
        const side = (s: number) => `Q${round(s * half * 0.34)} ${round(bottom - h * 0.1)} ${round(s * half)} ${round(bottom)}`;
        return (
          <g key={top}>
            <path fill={lit} d={`M0 ${round(top)}${side(-1)}${tips(-half, half)}Q${round(half * 0.34)} ${round(bottom - h * 0.1)} 0 ${round(top)}Z`} />
            <path fill={shade} d={`M0 ${round(top)}${side(1)}${tips(half, half * 0.1)}Q${round(half * 0.2)} ${round(bottom - h * 0.12)} 0 ${round(top)}Z`} />
            <path fill={snow} d={`M0 ${round(top - h * 0.008)}${side(-1)}Q${round(-half * 0.74)} ${round(bottom - h * 0.005)} ${round(-half * 0.62)} ${round(bottom - h * 0.045)}Q${round(-half * 0.42)} ${round(bottom - h * 0.02)} ${round(-half * 0.3)} ${round(bottom - h * 0.085)}Q${round(-half * 0.1)} ${round(bottom - h * 0.08)} ${round(half * 0.06)} ${round(bottom - h * 0.16)}Q${round(half * 0.1)} ${round(top + h * 0.06)} 0 ${round(top - h * 0.008)}Z`} />
          </g>
        );
      })}
      {children}
    </g>
  );
}
