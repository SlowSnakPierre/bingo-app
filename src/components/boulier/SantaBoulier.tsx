import { useCallback, useRef } from "react";
import type { VoiceListener } from "@/audio/sound";
import { Bow } from "../Bow";
import { HollyBerries, HollyLeaves } from "../Holly";
import { BALL_COUNT } from "@/game/engine";
import { Boulier, type DrumProps } from "./Boulier";
import { Belt, CageBack, Crank } from "./parts";
import { reaction, SNOWBALL_AT } from "./reaction";
import { SantaBody, SantaFreeArm, SantaHead } from "./Santa";
import type { Layout, Point } from "./simulation";

const LAYOUT: Layout = {
  width: 830,
  height: 775,
  centre: [278, 300],
  radius: 226,
  ballRadius: 17.5,
  ramp: [[278, 586], [252, 592], [100, 648], [76, 654]],
};
const CRANK: Point = [560, 516];
const CRANK_SIZE = 34;
const SHOULDER: Point = [660, 538];
const HEAD: Point = [712, 470];
const FEET: Point = [716, 752];
const SANTA_AT = `translate(${FEET.join(" ")})`;
const UPPER_ARM = 74;
const FOREARM = 70;

function around([x, y]: Point, degrees: number): Point {
  const a = (degrees * Math.PI) / 180, dx = x - FEET[0], dy = y - FEET[1];
  return [FEET[0] + dx * Math.cos(a) - dy * Math.sin(a), FEET[1] + dx * Math.sin(a) + dy * Math.cos(a)];
}

/** Elbow of an arm going from the shoulder to the hand, bent downwards. */
function elbow([sx, sy]: Point, [hx, hy]: Point): Point {
  const dx = hx - sx, dy = hy - sy;
  const distance = Math.min(Math.hypot(dx, dy), UPPER_ARM + FOREARM - 1);
  const along = (distance ** 2 + UPPER_ARM ** 2 - FOREARM ** 2) / (2 * distance);
  const bend = Math.sqrt(Math.max(0, UPPER_ARM ** 2 - along ** 2));
  return [sx + (dx / distance) * along + (dy / distance) * bend, sy + (dy / distance) * along - (dx / distance) * bend];
}

const [CX, CY] = LAYOUT.centre;

/** Beam with a lit face and a shaded side. */
const leg = (x1: number, x2: number, light: boolean) => (
  <>
    <path d={`M${x1} ${CY}L${x2 - 22} 748H${x2 + 22}L${x1 + 26} ${CY}Z`} fill={light ? "#9a5a34" : "#6b371f"} />
    <path d={`M${x1 + 16} ${CY}L${x2 + 10} 748H${x2 + 22}L${x1 + 26} ${CY}Z`} fill={light ? "#6b371f" : "#4a2414"} />
    <path d={`M${x2 - 34} 752Q${x2 - 28} 728 ${x2} 730Q${x2 + 28} 728 ${x2 + 34} 752Q${x2} 764 ${x2 - 34} 752Z`} fill="#f4f7fc" />
  </>
);

const BACK = (
  <>
    <ellipse cx="290" cy="754" rx="262" ry="15" fill="#8ea3cb" opacity="0.5" />
    {/* Far side of the cage: it gives the drum its depth. */}
    <circle cx={CX + 20} cy={CY - 10} r={LAYOUT.radius + 11} fill="#10234a" stroke="#4a2414" strokeWidth="24" />
    {leg(CX + 8, 452, false)}
    {leg(CX - 34, 112, true)}
    <rect x="132" y="634" width="300" height="30" rx="6" fill="#6b371f" /><rect x="132" y="634" width="300" height="20" rx="6" fill="#a9653b" />
    <path d={`M${CRANK[0] - 13} ${CRANK[1]}L${CRANK[0] - 24} 750H${CRANK[0] + 24}L${CRANK[0] + 13} ${CRANK[1]}Z`} fill="#9a5a34" />
    <path d={`M${CRANK[0] + 3} ${CRANK[1]}L${CRANK[0] + 8} 750H${CRANK[0] + 24}L${CRANK[0] + 13} ${CRANK[1]}Z`} fill="#6b371f" />
    <path d={`M${CRANK[0] - 36} 752Q${CRANK[0]} 722 ${CRANK[0] + 36} 752Q${CRANK[0]} 764 ${CRANK[0] - 36} 752Z`} fill="#f4f7fc" />
    <Belt layout={LAYOUT} to={CRANK} size={CRANK_SIZE} />
    <CageBack layout={LAYOUT} />
    {/* Ramp: a trough with a raised edge on the far side. */}
    <path d="M316 590L96 672V690L316 610Z" fill="#7d4426" />
    <path d="M316 606L96 688V702L316 622Z" fill="#b87345" />
    <path d="M316 618L96 698V706L316 628Z" fill="#6b371f" />
    <path d="M116 696V750H132V690Z" fill="#6b371f" />
    <rect x="309" y="582" width="12" height="52" rx="5" fill="#4a2414" />
  </>
);

/** Ribbon tied at the top of the cage, with a sprig of holly tucked behind the knot. */
const SPRIG = (
  <g transform={`translate(${CX} ${CY - LAYOUT.radius - 13})`}>
    <g transform="translate(0 -8) scale(1.25)"><HollyLeaves lift={38} /></g>
    <Bow color="red" />
    <g transform="translate(0 -20) scale(1.1)"><HollyBerries /></g>
  </g>
);

const SPLASH = Array.from({ length: 12 }, (_, i) => ({ "--angle": `${i * 30}deg`, "--far": `${-60 - ((i * 37) % 50)}px` }));

/** Turns of the small wheel for one of the cage. */
const GEAR = 2.2;

interface Props extends DrumProps {
  onVoice: (listener: VoiceListener) => () => void;
  /** Nobody has drawn for a while. */
  asleep: boolean;
  /** A ball has just come out: not after a cancel, a resume or a nap. */
  reacting: boolean;
  /** The lights go down before the ball comes out. */
  suspense: boolean;
}

/** An old wooden loto cage that Santa turns with a crank. */
export function SantaBoulier({ onVoice, asleep, reacting, suspense, ...props }: Props) {
  const crankRef = useRef<SVGGElement>(null);
  const armRef = useRef<SVGPathElement>(null);
  const armLightRef = useRef<SVGPathElement>(null);
  const handRef = useRef<SVGGElement>(null);
  const headRef = useRef<SVGGElement>(null);
  const bodyRef = useRef<SVGGElement>(null);
  const spotRef = useRef<SVGGElement>(null);
  const frontArmRef = useRef<SVGGElement>(null);

  const onTurn = useCallback((turn: number, leaving: Point | null) => {
    const [spotX, spotY] = leaving ?? [CX, CY + LAYOUT.radius - 60];
    spotRef.current?.setAttribute("transform", `translate(${spotX} ${spotY})`);
    const angle = turn * GEAR - 0.6;
    const hand: Point = [CRANK[0] + Math.cos(angle) * CRANK_SIZE, CRANK[1] + Math.sin(angle) * CRANK_SIZE];
    // He leans into each turn, pivoting on his boots; the shoulder follows.
    const lean = -1 - Math.cos(angle) * 1.8;
    const shoulder = around(SHOULDER, lean);
    const [ex, ey] = elbow(shoulder, hand);
    for (const part of [bodyRef, frontArmRef]) part.current?.setAttribute("transform", `rotate(${lean} ${FEET.join(" ")})`);
    crankRef.current?.setAttribute("transform", `rotate(${(angle * 180) / Math.PI})`);
    // The sleeve stops at the cuff.
    const reach = 1 - 37 / FOREARM;
    const arm = `M${shoulder.join(" ")}L${ex} ${ey}L${ex + (hand[0] - ex) * reach} ${ey + (hand[1] - ey) * reach}`;
    armRef.current?.setAttribute("d", arm);
    armLightRef.current?.setAttribute("d", arm);
    const tilt = (Math.atan2(hand[1] - ey, hand[0] - ex) * 180) / Math.PI;
    handRef.current?.setAttribute("transform", `translate(${hand.join(" ")}) rotate(${tilt})`);
    headRef.current?.setAttribute("transform", `translate(${around(HEAD, lean).join(" ")}) rotate(${Math.sin(angle) * 4 - 4})`);
  }, []);

  // Back to rest, he reacts once, in one of the ways of reaction.ts: see boulier.css.
  const front = (
    <g className="santa" data-turning={props.rollingBall !== null} data-reaction={asleep ? "sleep" : reacting ? reaction(BALL_COUNT - props.balls.length) : undefined}
      style={{ "--snowball": `${SNOWBALL_AT}s`, "--roll": `${props.rollMs}ms` }} data-suspense={suspense}>
      {/* Brass funnel */}
      <path d="M240 543Q278 556 316 543L306 588H250Z" fill="#dca233" /><path d="M290 552Q304 548 316 543L306 588H288Z" fill="#a86f0c" />
      <path d="M254 553L258 584" stroke="#ffeab0" strokeWidth="6" strokeLinecap="round" />
      <rect x="244" y="583" width="68" height="11" rx="5.5" fill="#ffd45e" />
      {/* Cup */}
      <path d="M66 712H86L90 738H62Z" fill="#a86f0c" /><path d="M42 752Q46 734 76 734Q106 734 110 752Z" fill="#dca233" />
      <path d="M32 674C34 704 52 718 76 718C100 718 118 704 120 674Z" fill="#cf2734" />
      <path d="M84 717C104 714 118 702 120 674H98C100 696 96 708 84 717Z" fill="#8a1522" />
      <path d="M44 684Q48 700 60 706" fill="none" stroke="#f07a82" strokeWidth="6" strokeLinecap="round" />
      <rect x="26" y="667" width="100" height="12" rx="6" fill="#ffd45e" /><rect x="84" y="667" width="42" height="12" rx="6" fill="#dca233" />
      {SPRIG}
      <Crank at={CRANK} size={CRANK_SIZE} ref={crankRef} />
      <ellipse cx="716" cy="756" rx="122" ry="13" fill="#8ea3cb" opacity="0.5" />
      <g ref={bodyRef}><g transform={SANTA_AT}><SantaBody /><g className="santa-back-arm"><SantaFreeArm /></g></g></g>
      <path ref={armRef} fill="none" stroke="#9c1523" strokeWidth="42" strokeLinecap="round" strokeLinejoin="round" />
      <path ref={armLightRef} transform="translate(-1 -4)" fill="none" stroke="#dd3a47" strokeWidth="32" strokeLinecap="round" strokeLinejoin="round" />
      <g ref={handRef}>
        {/* Wooden handle held across the fist */}
        <rect x="-7" y="-33" width="14" height="66" rx="6" fill="#7d4426" /><rect x="-7" y="-33" width="9" height="66" rx="4.5" fill="#c98550" />
        <ellipse rx="22" ry="19" fill="#14613a" /><ellipse cx="1" cy="2" rx="19" ry="15.5" fill="#1f8250" />
        <path d="M2 -14V13M10 -11V10" stroke="#14613a" strokeWidth="2.6" strokeLinecap="round" />
        <ellipse cx="-7" cy="9" rx="7.5" ry="12" fill="#2b9b62" stroke="#14613a" strokeWidth="2" transform="rotate(-38 -7 9)" />
        <rect x="-41" y="-27" width="23" height="54" rx="11" fill="#cfd7e8" /><rect x="-41" y="-20" width="23" height="47" rx="11" fill="#fffdf8" />
      </g>
      <g ref={headRef}><SantaHead onVoice={onVoice} /></g>
      {/* To wipe his forehead, his arm passes in front of his face. */}
      <g ref={frontArmRef}><g transform={SANTA_AT} className="santa-front-arm"><SantaFreeArm /></g></g>
      <g transform={`translate(${HEAD[0] + 34} ${HEAD[1] - 92})`}>
        <circle className="snowball" r="21" fill="#fffdf8" stroke="#cfd7e8" strokeWidth="4" />
        {SPLASH.map((style, i) => <circle key={i} className="splash" r={4 + (i % 3) * 2} style={style} fill="#fffdf8" />)}
      </g>
      <g transform={`translate(${HEAD[0] + 62} ${HEAD[1] - 96})`} className="snores">
        {[26, 36, 48].map((size, i) => <text key={size} x={i * 26} y={i * -40} fontSize={size} style={{ "--i": i }}>z</text>)}
      </g>
      {/* A spotlight on the ball, all the rest in the dark */}
      <defs><radialGradient id="spot" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="150">
        <stop offset="0.3" stopColor="#ffe9b0" stopOpacity="0.12" /><stop offset="0.5" stopColor="#040a1c" stopOpacity="0.5" /><stop offset="1" stopColor="#040a1c" />
      </radialGradient></defs>
      <g ref={spotRef} className="suspense"><rect x="-2600" y="-1600" width="5200" height="3200" fill="url(#spot)" /></g>
    </g>
  );
  return <Boulier {...props} layout={LAYOUT} back={BACK} front={front} onTurn={onTurn} />;
}
