import { useEffect, useRef, type CSSProperties } from "react";
import type { VoiceListener } from "@/audio/sound";
import { SantaStanding } from "./boulier/Santa";
import { Fireworks } from "./Fireworks";
import { Gift } from "./Gift";
import { Present } from "./Present";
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
        <Present opening={OPENING}>{win.prize ?? "Bravo\u00a0!"}</Present>
      </div>
      <div className="win-buttons">
        <button ref={next} type="button" className="primary" onClick={close}>Continuer</button>
        <button type="button" onClick={() => { win.undo(); onClose(); }}>C’était une erreur</button>
      </div>
    </dialog>
  );
}
