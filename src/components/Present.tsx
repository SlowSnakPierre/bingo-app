import type { CSSProperties, ReactNode } from "react";
import { GiftBox, GiftLid } from "./Gift";

const BOX = { w: 640, h: 246, paper: "green" } as const;
const STARS = Array.from({ length: 18 }, (_, i) => ({
  "--angle": `${-85 + i * 10}deg`, "--far": `${-260 - ((i * 89) % 190)}px`, fill: i % 3 ? "#ffd45e" : "#fffaf0",
}) as CSSProperties);

/** A big present that shakes for `opening` seconds, opens, and lets its label out. Without a label, it stays closed. */
export function Present({ opening, children }: { opening: number; children?: ReactNode }) {
  return (
    <div className="win-gift" data-closed={!children} style={{ "--opening": `${opening}s` }}>
      {/* The label comes out between the back and the front of the box. */}
      <svg viewBox="-360 -400 720 410" aria-hidden="true"><path d="M-320 -200L-296 -222H296L320 -200Z" fill="#0d3f27" /></svg>
      {children && <span>{children}</span>}
      <svg viewBox="-360 -400 720 410" aria-hidden="true">
        <GiftBox {...BOX} />
        <g className="gift-lid"><GiftLid {...BOX} /></g>
        {children && <g transform="translate(0 -200)">
          {STARS.map((style, i) => <path key={i} className="gift-star" style={style} d="M0 -17Q2 -2 17 0Q2 2 0 17Q-2 2 -17 0Q-2 -2 0 -17Z" />)}
        </g>}
      </svg>
    </div>
  );
}
