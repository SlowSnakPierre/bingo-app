const COLORS = {
  red: { line: "#7f101c", tail: "#a51a28", loop: "#cf2734", inside: "#8a1522", light: "#f2747c", knot: "#e0424e" },
  gold: { line: "#8f5c08", tail: "#cf8a14", loop: "#f0b93c", inside: "#a86f0c", light: "#ffe9a6", knot: "#ffd45e" },
};

/** Ribbon bow, its knot at the origin, about 130 wide. */
export function Bow({ color }: { color: keyof typeof COLORS }) {
  const { line, tail, loop, inside, light, knot } = COLORS[color];
  return (
    <>
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`} stroke={line} strokeWidth="1.6" strokeLinejoin="round">
          <path d="M2 4C14 18 24 34 46 50L34 54L32 67C18 50 8 34 -2 12Z" fill={tail} />
          <path d="M0 0C16 -24 48 -32 64 -22C74 -14 74 12 64 18C46 26 16 14 0 0Z" fill={loop} />
          <path d="M10 0C26 -10 44 -14 56 -10C60 -4 60 6 56 9C42 12 26 8 10 0Z" fill={inside} stroke="none" />
          <path d="M22 -16C34 -23 48 -25 57 -20" fill="none" stroke={light} strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
      <rect x="-13" y="-13" width="26" height="27" rx="9" fill={knot} stroke={line} strokeWidth="1.6" />
      <path d="M-5 -7Q-7 0 -5 7" fill="none" stroke={light} strokeWidth="3.5" strokeLinecap="round" />
    </>
  );
}
