import type { CSSProperties } from "react";
import { HollyBerries, HollyLeaves } from "./Holly";
import { ballColor } from "./palette";

const around = (count: number) => Array.from({ length: count }, (_, i) => (i * 360) / count);
const SNOWFLAKE = around(6).map((angle) => {
  const a = (angle * Math.PI) / 180;
  const at = (r: number, turn = 0) => `${(Math.cos(a + turn) * r).toFixed(2)} ${(Math.sin(a + turn) * r).toFixed(2)}`;
  return `M0 0L${at(9)}M${at(8.4, 0.42)}L${at(5)}L${at(8.4, -0.42)}`;
}).join("");
const SPARKS = around(12).map((angle, i) => ({ "--angle": `${angle + 15}deg`, "--far": i % 2 ? "148px" : "128px" }) as CSSProperties);

/** The number just drawn, on a decorated Christmas bauble hung on its thread. */
export function Bauble({ ball, still }: { ball: number; still: boolean }) {
  const { fill, light, shade, deco } = ballColor(ball);
  return (
    <div className="bauble" data-still={still}>
      <svg viewBox="-100 -100 200 200">
        <defs>
          <clipPath id="bauble-body"><circle r="100" /></clipPath>
          <clipPath id="bauble-plate"><circle r="65" /></clipPath>
          <radialGradient id="bauble-glow"><stop offset="0.6" stopColor="#ffe9ad" stopOpacity="0.28" /><stop offset="1" stopColor="#ffe9ad" stopOpacity="0" /></radialGradient>
        </defs>
        <circle r="128" fill="url(#bauble-glow)" />
        <g className="sparks" fill="#ffe08a">
          {SPARKS.map((style, i) => <path key={i} style={style} d="M0 -9Q0 0 9 0Q0 0 0 9Q0 0 -9 0Q0 0 0 -9Z" />)}
        </g>
        {/* Thread ring and cap */}
        <circle cy="-124" r="8" fill="none" stroke="#b87a12" strokeWidth="5" /><circle cy="-124" r="8" fill="none" stroke="#ffe08a" strokeWidth="2" />
        <path d="M-21 -117Q0 -123 21 -117L25 -92Q0 -84 -25 -92Z" fill="#dca233" />
        <path d="M6 -120Q14 -119 21 -117L25 -92Q17 -89 9 -88Z" fill="#a86f0c" />
        <path d="M-14 -116L-16 -93" stroke="#fff0bd" strokeWidth="4.5" strokeLinecap="round" />
        <circle r="100" fill={fill} />
        <g clipPath="url(#bauble-body)">
          <path d="M100 -100V100H-70C40 92 98 20 66 -84Z" fill={shade} />
          <path d="M-88 22A91 91 0 0 1 -22 -88" fill="none" stroke={light} strokeWidth="7" strokeLinecap="round" />
          <circle cx="-4" cy="-91" r="3.5" fill={light} />
          {[-24, -12, 0, 12, 24].map((x) => <circle key={x} cx={x} cy={-92 + (x * x) / 160} r="7.5" fill="#dca233" />)}
        </g>
        <g fill="none" stroke={deco} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {/* None under the holly. */}
          {around(10).slice(1, -1).map((angle) => (
            <g key={angle} transform={`rotate(${angle + 18}) translate(0 -84) rotate(${-angle - 18})`}><path d={SNOWFLAKE} /></g>
          ))}
        </g>
        {around(10).slice(0, -1).map((angle) => <circle key={angle} r="2.8" fill={deco} transform={`rotate(${angle + 36}) translate(0 -84)`} />)}
        {/* Beaded gold frame around the number */}
        <circle r="70" fill="#8f5c08" />
        {around(44).map((angle) => <circle key={angle} r="4.7" cy="-70" fill="#ffd45e" transform={`rotate(${angle})`} />)}
        <circle r="68" fill="#b87a12" /><circle r="66.5" fill="#ffe08a" />
        <circle r="65" fill="#fff9ea" />
        <path clipPath="url(#bauble-plate)" fillRule="evenodd" fill="#ead9b4" d="M-70 -70H70V70H-70ZM-60 5a65 65 0 1 0 130 0a65 65 0 1 0 -130 0Z" />
        <text y="1" textAnchor="middle" dominantBaseline="central" fill="#7a0f1f">{ball}</text>
        {/* Holly on the cap */}
        <g transform="translate(0 -95)"><HollyLeaves lift={-12} /><HollyBerries /></g>
      </svg>
    </div>
  );
}
