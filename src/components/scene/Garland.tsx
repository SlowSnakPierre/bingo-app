import { round } from "./random";

const SWAGS = 5;
const BULBS_PER_SWAG = 7;
const BULB_COLORS = ["#ffcf5c", "#ef4b50", "#6fcf8e", "#fff3d6"];
const swagWidth = 1920 / SWAGS;
const BULBS = Array.from({ length: SWAGS * BULBS_PER_SWAG }, (_, i) => {
  const swag = Math.floor(i / BULBS_PER_SWAG);
  const t = ((i % BULBS_PER_SWAG) + 0.5) / BULBS_PER_SWAG;
  // Point of the quadratic curve drawn below, so every bulb hangs from the wire.
  return {
    x: round((swag + t) * swagWidth),
    y: round(2 * (1 - t) * t * 54 - 6),
    tilt: round((0.5 - t) * -24),
    color: BULB_COLORS[i % BULB_COLORS.length]!,
  };
});

/** Calm, running along while the drum turns, then all flashing together when the ball is out. */
export type Lights = "calm" | "running" | "flashing";

/** Lights along the top. A picture of its own, so the landscape is never repainted. */
export function Garland({ lights }: { lights: Lights }) {
  return (
    <svg className="garland" data-lights={lights} viewBox="0 0 1920 90">
      <defs>
        {BULB_COLORS.map((color, i) => (
          <radialGradient key={color} id={`bulb-${i}`}><stop stopColor={color} stopOpacity="0.55" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient>
        ))}
      </defs>
      <path fill="none" stroke="#071022" strokeWidth="3.5"
        d={Array.from({ length: SWAGS }, (_, i) => `M${i * swagWidth} -6q${swagWidth / 2} 54 ${swagWidth} 0`).join("")} />
      {BULBS.map((b, i) => (
        <g key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.tilt})`}>
          <g className="bulb" style={{ "--i": i, "--step": i % 4 }}>
            <circle cy="20" r="34" fill={`url(#bulb-${i % BULB_COLORS.length})`} />
            <path fill={b.color} d="M-6 9Q-12 20 -5 29Q0 35 5 29Q12 20 6 9Z" />
            <ellipse cx="-3" cy="17" rx="2" ry="4.5" fill="#fff" opacity="0.6" />
          </g>
          <rect x="-4.5" y="-1" width="9" height="11" rx="2" fill="#071022" />
        </g>
      ))}
    </svg>
  );
}
