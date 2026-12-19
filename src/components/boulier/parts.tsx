import type { Layout, Point } from "./simulation";

/** Small wheel with a handle; the belt makes it turn with the cage. */
export function Crank({ at: [x, y], size, ref }: { at: Point; size: number; ref: React.Ref<SVGGElement> }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={size * 0.8} fill="#4a2414" />
      <circle r={size * 0.72} fill="#a9653b" /><circle r={size * 0.5} fill="#7d4426" />
      <g ref={ref}>
        <path d={`M0 -9L${size} -6V6L0 9Z`} fill="#b87a12" /><path d={`M0 -7L${size} -5V1L0 2Z`} fill="#ffd45e" />
      </g>
      <circle r={11} fill="#b87a12" /><circle cx={-1} cy={-1} r={8} fill="#ffe08a" />
    </g>
  );
}

/** Belt around the hoop of the cage and the small wheel. */
export function Belt({ layout, to: [x, y], size }: { layout: Layout; to: Point; size: number }) {
  const [cx, cy] = layout.centre;
  const big = layout.radius + 20, small = size * 0.76;
  const distance = Math.hypot(x - cx, y - cy);
  const towards = Math.atan2(y - cy, x - cx), open = Math.acos((big - small) / distance);
  return (
    <g stroke="#3a1a10" strokeWidth="6">
      {[-1, 1].map((side) => {
        const angle = towards + side * open;
        return (
          <line key={side} x1={cx + Math.cos(angle) * big} y1={cy + Math.sin(angle) * big}
            x2={x + Math.cos(angle) * small} y2={y + Math.sin(angle) * small} />
        );
      })}
    </g>
  );
}

/** Inside of the cage, behind the balls. */
export function CageBack({ layout }: { layout: Layout }) {
  const [cx, cy] = layout.centre;
  return (
    <>
      <circle cx={cx} cy={cy} r={layout.radius + 4} fill="#1a3466" />
      {/* Shadow of the hoop on the back of the drum, light coming from the upper left. */}
      <path fillRule="evenodd" fill="#0c1c3a" opacity="0.6"
        d={`M${cx - layout.radius - 4} ${cy}a${layout.radius + 4} ${layout.radius + 4} 0 1 0 ${2 * layout.radius + 8} 0a${layout.radius + 4} ${layout.radius + 4} 0 1 0 ${-2 * layout.radius - 8} 0M${cx - layout.radius + 18} ${cy + 16}a${layout.radius - 2} ${layout.radius - 2} 0 1 0 ${2 * layout.radius - 4} 0a${layout.radius - 2} ${layout.radius - 2} 0 1 0 ${-2 * layout.radius + 4} 0`} />
    </>
  );
}
