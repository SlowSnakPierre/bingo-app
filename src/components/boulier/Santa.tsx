import { useEffect, useId, useRef } from "react";
import type { VoiceListener } from "@/audio/sound";

/** Santa, drawn facing the room. Both parts share an origin on the ground, between his boots. */

const COAT = "M-48 -238C-98 -214 -122 -128 -114 -44Q0 -18 114 -44C122 -128 98 -214 48 -238Z";
const BEARD = "M-63 -42C-80 2 -78 52 -58 76C-56 96 -36 104 -26 95C-18 116 18 116 26 95C36 104 56 96 58 76C78 52 80 2 63 -42Z";
const MOUSTACHE = "M0 13C10 2 30 2 42 15C50 24 62 23 68 15C69 35 51 47 33 43C17 40 6 33 0 25C-6 33 -17 40 -33 43C-51 47 -69 35 -68 15C-62 23 -50 24 -42 15C-30 2 -10 2 0 13Z";
const MOUTH = "M-15 38L0 22L15 38Q15 59 0 59Q-15 59 -15 38Z";
const HAT = "M-58 -56C-56 -118 -20 -154 22 -152C70 -149 100 -112 106 -60C96 -74 82 -80 70 -80L60 -54Z";

export function SantaBody() {
  const coat = useId();
  return (
    <g>
      <defs>
        <clipPath id={coat}><path d={COAT} /></clipPath>
      </defs>
      {/* Boots */}
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d="M16 -44H70V-16C88 -14 96 -8 96 2H16Z" fill="#2a2530" />
          <path d="M54 -44H70V-16C88 -14 96 -8 96 2H62Z" fill="#17131c" />
          <rect x="14" y="-3" width="84" height="8" rx="4" fill="#0e0b12" />
        </g>
      ))}
      <path d={COAT} fill="#cf2734" />
      <g clipPath={`url(#${coat})`}>
        <path d="M130 -260V0H-20C70 -30 92 -140 46 -250Z" fill="#a51a28" />
        <path d="M-92 -196C-112 -150 -112 -90 -106 -60" fill="none" stroke="#ea5560" strokeWidth="9" strokeLinecap="round" opacity="0.7" />
        <path d="M-15 -250H15V0H-15Z" fill="#fbf7ee" /><path d="M6 -250H15V0H6Z" fill="#d9dfec" />
        <path d="M-130 -138Q0 -104 130 -138V-106Q0 -72 -130 -106Z" fill="#29232f" />
        <path d="M-130 -138Q0 -104 130 -138V-131Q0 -97 -130 -131Z" fill="#4a4152" />
      </g>
      <rect x="-25" y="-126" width="50" height="42" rx="8" fill="#b87a12" /><rect x="-25" y="-129" width="50" height="42" rx="8" fill="#ffd45e" />
      <rect x="-14" y="-118" width="28" height="20" rx="3" fill="#29232f" /><rect x="-3" y="-111" width="20" height="6" rx="3" fill="#ffe9a6" />
      {/* Hem */}
      <path d="M-112 -52Q0 -26 112 -52" fill="none" stroke="#cfd7e8" strokeWidth="31" strokeLinecap="round" />
      <path d="M-112 -56Q0 -30 112 -56" fill="none" stroke="#fbf7ee" strokeWidth="25" strokeLinecap="round" />
    </g>
  );
}

const UPPER = 76, FORE = 54;

/** Arm on the far side: hand on the hip, then up to wave when a ball comes out. */
export function SantaFreeArm() {
  return (
    <g transform="translate(62 -204)">
      {([["#9c1523", 42, 0], ["#c1222f", 31, -3]] as const).map(([color, width, up]) => (
        <g key={color} transform={`translate(0 ${up})`} stroke={color} strokeWidth={width} strokeLinecap="round">
          <g className="santa-upper-arm">
            <path d={`M0 0H${UPPER}`} />
            <g transform={`translate(${UPPER} 0)`}><g className="santa-forearm"><path d={`M0 0H${FORE - 32}`} /></g></g>
          </g>
        </g>
      ))}
      <g className="santa-upper-arm"><g transform={`translate(${UPPER} 0)`}><g className="santa-forearm">
        <g transform={`translate(${FORE} 0)`}>
          <g className="santa-thumb"><ellipse cx="0" cy="-17" rx="8" ry="12" fill="#1f8250" stroke="#14613a" strokeWidth="2.5" transform="rotate(28 0 -17)" /></g>
          <ellipse cx="7" rx="22" ry="18" fill="#14613a" /><ellipse cx="6" cy="-2" rx="19" ry="14.5" fill="#1f8250" />
          <rect x="-29" y="-27" width="22" height="54" rx="11" fill="#cfd7e8" /><rect x="-29" y="-27" width="22" height="47" rx="11" fill="#fffdf8" />
        </g>
      </g></g></g>
    </g>
  );
}

/** Its own origin is the tip of the nose. */
export function SantaHead({ onVoice }: { onVoice?: (listener: VoiceListener) => () => void }) {
  const id = useId();
  const mouth = useRef<SVGGElement>(null);
  const beard = useRef<SVGGElement>(null);
  const brows = useRef<SVGGElement>(null);
  // He says the numbers himself: mouth, beard and eyebrows follow the voice.
  useEffect(() => onVoice?.((level) => {
    const wide = 1 + level * 0.25, high = 1 + level * 1.5;
    mouth.current?.setAttribute("transform", level === 0 ? "" : `translate(0 40) scale(${wide} ${high}) translate(0 -40)`);
    beard.current?.setAttribute("transform", `translate(0 ${level * 7})`);
    brows.current?.setAttribute("transform", `translate(0 ${level * -4})`);
  }), [onVoice]);
  return (
    <g className="santa-head">
      <defs>
        <clipPath id={`${id}-beard`}><path d={BEARD} /></clipPath>
        <clipPath id={`${id}-hat`}><path d={HAT} /></clipPath>
        <clipPath id={`${id}-mouth`}><path d={MOUTH} /></clipPath>
      </defs>
      <g ref={beard}>
      <path d={BEARD} transform="translate(0 8) scale(0.97 1)" fill="#7a0f1b" opacity="0.35" />
      <path d={BEARD} fill="#fffdf8" />
      <g clipPath={`url(#${id}-beard)`}>
        <path d="M84 -50V120H-4C34 96 56 50 50 -50Z" fill="#dfe5f1" />
        <path d="M-44 58Q-40 78 -28 88M-14 64Q-12 88 0 100M18 62Q20 82 30 90M44 44Q46 62 54 70" fill="none" stroke="#c8d1e3" strokeWidth="4" strokeLinecap="round" />
      </g>
      </g>
      <path d="M-52 -50H52C57 -10 38 22 0 22C-38 22 -57 -10 -52 -50Z" fill="#f8cfae" />
      <path d="M22 -50H52C57 -10 38 22 0 22C28 10 36 -18 22 -50Z" fill="#eeb892" />
      <circle cx="-33" cy="-3" r="12" fill="#ee8d7c" opacity="0.6" /><circle cx="33" cy="-3" r="12" fill="#e57f6f" opacity="0.6" />
      <g className="santa-eyes">
        <g className="santa-look">
          {[-20, 20].map((x) => (
            <g key={x} transform={`translate(${x} -20)`}><g className={x < 0 ? "santa-eye" : "santa-eye santa-winking-eye"}>
              <ellipse rx="5" ry="6.5" fill="#2b1a20" /><circle cx="-1.5" cy="-2.5" r="1.8" fill="#fff" />
            </g></g>
          ))}
        </g>
      </g>
      <g fill="none" stroke="#2b1a20" strokeWidth="4.5" strokeLinecap="round">
        <path className="santa-closed" d="M-28 -17Q-20 -28 -12 -17" />
        <path className="santa-closed santa-winking" d="M12 -17Q20 -28 28 -17" />
      </g>
      <g ref={mouth}><path d={MOUTH} fill="#7a0f1f" /><ellipse cy="59" rx="10" ry="7" fill="#ee8d7c" clipPath={`url(#${id}-mouth)`} /></g>
      <path d={MOUSTACHE} transform="translate(0 5)" fill="#c8d1e3" />
      <path d={MOUSTACHE} fill="#fffdf8" />
      <ellipse cy="1" rx="14" ry="12" fill="#d9705f" /><ellipse cx="-1.5" cy="-1" rx="12" ry="10" fill="#ee8d7c" />
      <ellipse cx="-5" cy="-5" rx="4" ry="2.6" fill="#fff" opacity="0.75" />
      {/* Hat */}
      <path d={HAT} fill="#cf2734" />
      <g clipPath={`url(#${id}-hat)`}>
        <path d="M22 -160C120 -150 120 -60 106 -50H30C66 -70 62 -126 22 -134Z" fill="#a51a28" />
        <path d="M70 -80C68 -104 52 -120 32 -126" fill="none" stroke="#7f101c" strokeWidth="5" strokeLinecap="round" />
        <path d="M-42 -74C-38 -108 -18 -130 8 -138" fill="none" stroke="#ea5560" strokeWidth="9" strokeLinecap="round" opacity="0.75" />
      </g>
      <path d="M-56 -46Q0 -62 56 -46" fill="none" stroke="#cfd7e8" strokeWidth="31" strokeLinecap="round" />
      <path d="M-56 -50Q0 -66 56 -50" fill="none" stroke="#fffdf8" strokeWidth="25" strokeLinecap="round" />
      <g ref={brows}><path className="santa-brows" d="M-33 -29Q-22 -37 -11 -31M11 -31Q22 -37 33 -29" fill="none" stroke="#fffdf8" strokeWidth="7" strokeLinecap="round" /></g>
      <g className="santa-snow" fill="#fffdf8">
        <path d="M2 -138C14 -152 52 -146 64 -126C74 -112 66 -98 54 -102C48 -92 38 -96 34 -104C24 -96 14 -104 14 -114C2 -114 -6 -128 2 -138Z" />
        <path d="M14 -114C14 -104 24 -96 34 -104C38 -96 48 -92 54 -102C66 -98 74 -112 64 -126C62 -112 40 -110 14 -114Z" fill="#cfd7e8" />
      </g>
      <g className="santa-sweat" fill="#9fd0f5">{[[-64, -44], [70, -30], [-74, -14]].map(([x, y], i) => (
        <path key={x} transform={`translate(${x} ${y})`} style={{ "--i": i }} d="M0 -11C5 -3 8 1 8 5A8 8 0 0 1 -8 5C-8 1 -5 -3 0 -11Z" />
      ))}</g>
      <g className="santa-pompom"><circle cx="107" cy="-50" r="18" fill="#cfd7e8" /><circle cx="105" cy="-53" r="15.5" fill="#fffdf8" /></g>
    </g>
  );
}

/** Santa on his own, waving without end. */
export function SantaStanding({ onVoice }: { onVoice?: (listener: VoiceListener) => () => void }) {
  return (
    <svg className="santa santa-standing" data-turning="false" data-reaction="laugh" viewBox="-190 -440 380 460" aria-hidden="true">
      <ellipse cy="4" rx="126" ry="13" fill="#8ea3cb" opacity="0.5" />
      <SantaBody />
      <g className="santa-resting" transform="scale(-1 1)"><SantaFreeArm /></g>
      <SantaFreeArm />
      <g transform="translate(-2 -282) rotate(-3)"><SantaHead onVoice={onVoice} /></g>
    </svg>
  );
}
