const LEAF = "M2 0Q8 -5 10 -13Q17 -9 22 -14Q27 -8 36 -10Q36 -3 44 1Q36 4 35 11Q27 7 21 12Q16 6 9 10Q8 4 2 0Z";

/** Two leaves opening from the origin, raised by `lift` degrees. */
export function HollyLeaves({ lift }: { lift: number }) {
  return [-1, 1].map((side) => (
    <g key={side} transform={`scale(${side} 1) rotate(${-lift})`}>
      <path d={LEAF} fill={side < 0 ? "#2b9b62" : "#1b7347"} stroke="#0f4a2d" strokeWidth="1.2" />
      <path d="M5 0Q22 -2 38 1" fill="none" stroke="#0f4a2d" strokeWidth="1.2" opacity="0.6" />
    </g>
  ));
}

export function HollyBerries() {
  return [[-5, -3], [6, -2], [0, 6]].map(([x, y]) => (
    <g key={x}>
      <circle cx={x} cy={y} r="6" fill="#cf2734" stroke="#7f101c" strokeWidth="1.2" />
      <circle cx={x! - 2} cy={y! - 2} r="1.7" fill="#ffd3cf" />
    </g>
  ));
}
