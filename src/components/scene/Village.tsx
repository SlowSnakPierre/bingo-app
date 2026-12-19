import { Fir } from "./Fir";

interface HouseProps { x: number; y: number; w: number; depth: number; h: number; wall: string; side: string; door: string; /** Lit windows: the gable, then the long side. */ lit: readonly [boolean, boolean, boolean] }

const GLOW = "#ffd27a";

function Window({ x, y, w, h, lit }: { x: number; y: number; w: number; h: number; lit: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-2} y={-2} width={w + 4} height={h + 4} rx="1.5" fill="#3a1d16" />
      <rect className="pane" width={w} height={h} fill={lit ? GLOW : "#2c3a66"} /><rect className="pane" width={w} height={h * 0.45} fill={lit ? "#fff0bd" : "#46588c"} opacity="0.7" />
      <path d={`M${w / 2} 0V${h}M0 ${h * 0.48}H${w}`} stroke="#3a1d16" strokeWidth="1.8" />
      <rect x={-4} y={h + 1} width={w + 8} height="4.5" rx="2.2" fill="#f5f8fe" />
    </g>
  );
}

/** House seen from a corner: its gable faces us, its long roof runs to the right. Floor at (x, y). */
function House({ x, y, w, depth, h, wall, side, door, lit }: HouseProps) {
  const half = w / 2, peak = h + w * 0.56, over = w * 0.11;
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* Light on the snow in front of the windows */}
      <ellipse cx={half * 0.6} cy="6" rx={w * 0.95} ry="11" fill="#ffc96b" opacity={0.12 * lit.filter(Boolean).length} />
      <rect x={half} y={-h} width={depth} height={h} fill={side} />
      {depth > 55 && <Window x={half + depth * 0.16} y={-h * 0.68} w={w * 0.17} h={h * 0.34} lit={lit[1]} />}
      <Window x={half + depth * 0.6} y={-h * 0.68} w={w * 0.17} h={h * 0.34} lit={lit[2]} />
      <path d={`M${half + depth * 0.45} ${-peak + 6}v${-w * 0.24}h${w * 0.15}v${w * 0.24}Z`} fill="#7a3b2c" />
      <rect x={half + depth * 0.45 - 3} y={-peak - w * 0.24} width={w * 0.15 + 6} height="8" rx="4" fill="#f5f8fe" />
      <path d={`M${-half} 0V${-h}L0 ${-peak}L${half} ${-h}V0Z`} fill={wall} />
      {/* Timbers of the gable */}
      <path d={`M${-half} ${-h}H${half}M0 ${-h}V${-peak}M${-half * 0.5} ${-h}L0 ${-h - w * 0.28}L${half * 0.5} ${-h}`} fill="none" stroke="#4a241a" strokeWidth="3.5" />
      <Window x={-half * 0.74} y={-h * 0.7} w={w * 0.2} h={h * 0.36} lit={lit[0]} />
      <path d={`M${half * 0.14} 0V${-h * 0.5}a${w * 0.1} ${w * 0.1} 0 0 1 ${w * 0.2} 0V0Z`} fill={door} stroke="#3a1d16" strokeWidth="2" />
      <circle cx={half * 0.14 + w * 0.1} cy={-h * 0.44} r={w * 0.052} fill="none" stroke="#2f8a57" strokeWidth="3.4" />
      {/* Roof under a thick layer of snow */}
      <path d={`M0 ${-peak - 4}H${depth + 2}L${half + depth + over} ${-h + over}H${half + over}Z`} fill="#c5d3ea" />
      <path d={`M0 ${-peak - 4}H${depth + 2}L${half + depth + over} ${-h + over - 8}Q${half + depth * 0.75} ${-h + over + 3} ${half + depth * 0.5} ${-h + over - 6}T${half + over} ${-h + over - 6}Z`} fill="#e6edf9" />
      <path d={`M${-half - over} ${-h + over}L0 ${-peak - 3}L${half + over} ${-h + over}`} fill="none" stroke="#b9c8e2" strokeWidth={w * 0.115} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${-half - over} ${-h + over - 3}L0 ${-peak - 6}L${half + over} ${-h + over - 3}`} fill="none" stroke="#fbfdff" strokeWidth={w * 0.085} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function Church({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="30" cy="6" rx="90" ry="11" fill="#ffc96b" opacity="0.3" />
      <path d="M20 0V-62L30 -82H96L112 -56V0Z" fill="#b89a8c" />
      <path d="M18 -60L34 -94H94L120 -54Q100 -48 84 -56T50 -56T18 -60Z" fill="#e6edf9" />
      {[40, 64, 88].map((wx) => <path key={wx} d={`M${wx} -14V-34a6 6 0 0 1 12 0V-14Z`} fill={GLOW} stroke="#4a241a" strokeWidth="2" />)}
      <rect x="-24" y="-124" width="48" height="124" fill="#dcc3b0" /><rect x="6" y="-124" width="18" height="124" fill="#b89a8c" />
      <path d="M-10 0V-26a10 10 0 0 1 20 0V0Z" fill="#7d2a26" stroke="#4a241a" strokeWidth="2" />
      <circle cy="-62" r="10" fill={GLOW} stroke="#4a241a" strokeWidth="2.4" /><path d="M0 -72V-52M-10 -62H10" stroke="#4a241a" strokeWidth="1.8" />
      <path d="M-9 -88V-102a9 9 0 0 1 18 0V-88Z" fill="#4a241a" /><path d="M-5 -90Q-5 -101 0 -101T5 -90Z" fill={GLOW} />
      <path d="M-32 -120L0 -212L32 -120Z" fill="#c5d3ea" /><path d="M-32 -120L0 -212L6 -120Q-4 -112 -12 -119T-32 -120Z" fill="#fbfdff" />
      <path d="M0 -212V-234M-7 -226H7" stroke="#ffd45e" strokeWidth="3.4" strokeLinecap="round" />
    </g>
  );
}

const BAUBLES = [[-8, -128], [11, -112], [-20, -98], [3, -90], [24, -80], [-30, -66], [-7, -62], [16, -54], [36, -46], [-40, -36], [-16, -32], [8, -27], [30, -20]] as const;

/** Windows that light up one after the other, as the balls come out: how many balls each one waits for. */
export const WINDOWS_AT = [1, 5, 10, 16, 23, 31, 40];

/** The village square: houses, church and the big tree, which shines once a full card is won. */
export function Village({ litWindows, treeLit }: { litWindows: number; treeLit: boolean }) {
  // Those seen beside the board take turns; the others, behind it, follow.
  const on = (...order: [number, number, number]) => order.map((n) => litWindows > n) as [boolean, boolean, boolean];
  return (
    <>
      <House x={745} y={738} w={74} depth={62} h={52} wall="#c9743f" side="#8f4a2a" door="#8a1522" lit={on(0, 4, 2)} />
      <House x={905} y={740} w={84} depth={76} h={56} wall="#d19a56" side="#94653a" door="#8a1522" lit={on(1, 3, 5)} />
      <House x={1200} y={736} w={80} depth={74} h={56} wall="#b5473a" side="#7d2d28" door="#1d5c43" lit={on(6, 2, 4)} />
      <Church x={1372} y={738} />
      <House x={1560} y={740} w={80} depth={70} h={54} wall="#b5473a" side="#7d2d28" door="#1d5c43" lit={on(0, 5, 3)} />
      <House x={1800} y={744} w={84} depth={70} h={56} wall="#c9743f" side="#8f4a2a" door="#8a1522" lit={on(1, 6, 4)} />
      <circle cx="1096" cy="672" r={treeLit ? 190 : 110} fill="url(#lamp)" opacity={treeLit ? 1 : 0.6} />
      <Fir x={1096} y={752} h={158} lit="#237a50" shade="#155238" snow="#eaf2fc">
        {BAUBLES.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="4.6" fill={["#ffd45e", "#f0525a", "#fff6dc"][i % 3]} />
        ))}
        <path d="M0 -180L5 -165L20 -165L8 -156L12 -141L0 -150L-12 -141L-8 -156L-20 -165L-5 -165Z" fill="#ffe08a" />
      </Fir>
    </>
  );
}
