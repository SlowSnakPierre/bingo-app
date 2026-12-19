import { useEffect, useRef, type CSSProperties } from "react";
import type { VoiceListener } from "@/audio/sound";
import { SantaStanding } from "./boulier/Santa";
import { Fireworks } from "./Fireworks";
import { Gift, GiftBox, GiftLid } from "./Gift";
import { BURSTS, OPENING } from "./show";
import { Sleigh } from "./Sleigh";

export interface Win { title: string; group: string; prize: string | null; /** A full card: fireworks and the sleigh. */ big: boolean; undo: () => void }

const CONFETTI = Array.from({ length: 70 }, (_, i) => ({
  left: `${(i * 61.8) % 100}%`,
  background: ["#ffd45e", "#bcd3f5", "#2b9b62", "#f2747c"][i % 4],
  "--turn": `${500 + ((i * 97) % 700)}deg`,
  animationDuration: `${2.8 + ((i * 13) % 20) / 10}s`,
  animationDelay: `${((i * 7) % 24) / 10}s`,
}) as CSSProperties);

const BOX = { w: 640, h: 246, paper: "green" } as const;
const STARS = Array.from({ length: 18 }, (_, i) => ({
  "--angle": `${-85 + i * 10}deg`, "--far": `${-260 - ((i * 89) % 190)}px`, fill: i % 3 ? "#ffd45e" : "#fffaf0",
}) as CSSProperties);

/** Presents dropped by the sleigh on its way: how far along, in percent. */
const DROPS = [[12, "red"], [27, "cream"], [58, "green"], [74, "red"], [90, "cream"]] as const;

/** A nervous press must not skip the prize before anyone has read it. */
const HOLD = OPENING * 1000 + 1200;

interface Props { win: Win; onVoice: (listener: VoiceListener) => () => void; onClose: () => void }

/** In the village, the present shakes, opens, and the name of the prize comes out. The game is hidden meanwhile. */
export function Celebration({ win, onVoice, onClose }: Props) {
  const openedAt = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    openedAt.current = performance.now();
    next.current?.focus();
    return () => element.close();
  }, []);
  const close = () => { if (performance.now() - openedAt.current > HOLD) onClose(); };
  return (
    <dialog ref={dialog} className="celebration" aria-label="Gagné"
      style={{ "--opening": `${OPENING}s` }}
      onCancel={(event) => { event.preventDefault(); close(); }}
      // A click beside the buttons keeps the focus on them: the keyboard goes on working.
      onMouseDown={(event) => event.preventDefault()}>
      {win.big ? (
        <div className="big-show" aria-hidden="true">
          <Fireworks bursts={BURSTS} />
          <div className="sleigh-pass"><Sleigh /></div>
          {DROPS.map(([x, paper]) => (
            <svg key={x} viewBox="-60 -90 120 100" style={{ "--x": x }}><Gift w={74} h={60} paper={paper} /></svg>
          ))}
        </div>
      ) : CONFETTI.map((style, i) => <i key={i} style={style} aria-hidden="true" />)}
      <p>{win.group}</p>
      <h2>{win.title}&nbsp;!</h2>
      <div className="win-scene">
        <SantaStanding onVoice={onVoice} />
        <div className="win-gift">
          {/* The prize comes out between the back and the front of the box. */}
          <svg viewBox="-360 -400 720 410" aria-hidden="true"><path d="M-320 -200L-296 -222H296L320 -200Z" fill="#0d3f27" /></svg>
          <span>{win.prize ?? "Bravo !"}</span>
          <svg viewBox="-360 -400 720 410" aria-hidden="true">
            <GiftBox {...BOX} />
            <g className="gift-lid"><GiftLid {...BOX} /></g>
            <g transform="translate(0 -200)">
              {STARS.map((style, i) => <path key={i} className="gift-star" style={style} d="M0 -17Q2 -2 17 0Q2 2 0 17Q-2 2 -17 0Q-2 -2 0 -17Z" />)}
            </g>
          </svg>
        </div>
      </div>
      <div className="win-buttons">
        <button ref={next} type="button" className="primary" onClick={close}>Continuer</button>
        <button type="button" onClick={() => { win.undo(); onClose(); }}>C’était une erreur</button>
      </div>
    </dialog>
  );
}
