import { useEffect, useRef, type CSSProperties } from "react";
import { SantaStanding } from "./boulier/Santa";
import { Gift } from "./Gift";

export interface Win { title: string; group: string; prize: string | null; undo: () => void }

const CONFETTI = Array.from({ length: 70 }, (_, i) => ({
  left: `${(i * 61.8) % 100}%`,
  background: ["#ffd45e", "#bcd3f5", "#2b9b62", "#f2747c"][i % 4],
  "--turn": `${500 + ((i * 97) % 700)}deg`,
  animationDuration: `${2.8 + ((i * 13) % 20) / 10}s`,
  animationDelay: `${((i * 7) % 24) / 10}s`,
}) as CSSProperties);

/** In the village, Santa hands over the present with the name of the prize. The game is hidden meanwhile. */
export function Celebration({ win, onClose }: { win: Win; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    next.current?.focus();
    return () => element.close();
  }, []);
  return (
    <dialog ref={dialog} className="celebration" aria-label="Gagné"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      // A click beside the buttons keeps the focus on them: the keyboard goes on working.
      onMouseDown={(event) => event.preventDefault()}>
      {CONFETTI.map((style, i) => <i key={i} style={style} aria-hidden="true" />)}
      <p>{win.group}</p>
      <h2>{win.title}&nbsp;!</h2>
      <div className="win-scene">
        <SantaStanding />
        <div className="win-gift">
          <svg viewBox="-360 -400 720 410" aria-hidden="true"><Gift w={640} h={310} paper="green" /></svg>
          {win.prize && <span>{win.prize}</span>}
        </div>
      </div>
      <div className="win-buttons">
        <button ref={next} type="button" className="primary" onClick={onClose}>Continuer</button>
        <button type="button" onClick={() => { win.undo(); onClose(); }}>C’était une erreur</button>
      </div>
    </dialog>
  );
}
