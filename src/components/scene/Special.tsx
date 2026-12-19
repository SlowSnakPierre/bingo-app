import type { CSSProperties } from "react";
import { Fireworks } from "../Fireworks";
import { NINETY_BURSTS } from "../show";

const BIG_FLAKES = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 23.6) % 62}%`,
  width: `calc(${7 + ((i * 5) % 8)} * var(--u))`,
  animationDuration: `${3.6 + ((i * 7) % 5) * 0.35}s`,
  animationDelay: `${((i * 3) % 11) * 0.16}s`,
}) as CSSProperties);

/** A surprise in the sky for a few numbers: Christmas Eve and Christmas Day, the lucky 7, and the last ball, 90. */
export function Special({ ball }: { ball: number | null }) {
  if (ball === 24 || ball === 25) return BIG_FLAKES.map((style, i) => (
    <svg key={i} className="big-flake" viewBox="-50 -50 100 100" style={style}>
      <g fill="none" stroke="#fffdf8" strokeWidth="5" strokeLinecap="round">
        {[0, 60, 120, 180, 240, 300].map((angle) => <path key={angle} transform={`rotate(${angle})`} d="M0 0V-44M0 -20L-11 -31M0 -20L11 -31M0 -34L-8 -42M0 -34L8 -42" />)}
      </g>
    </svg>
  ));
  if (ball === 7) return <div className="shooting-star" />;
  if (ball === 90) return <Fireworks bursts={NINETY_BURSTS} />;
  return null;
}
