import { useRef } from "react";
import { Key } from "./Key";

export interface Correction { label: string; disabled: boolean; run: () => void }

interface Props {
  rolling: boolean;
  isEmpty: boolean;
  /** Everything is won: name of the next game, or null when the evening is over. */
  next: { title: string | null } | null;
  /** The check opens when the ball lands. */
  checking: boolean;
  hasDrawn: boolean;
  auto: boolean;
  recalling: boolean;
  muted: boolean;
  music: boolean;
  corrections: readonly Correction[];
  onDraw: () => void;
  onNextGame: () => void;
  onToggleAuto: () => void;
  onRepeat: () => void;
  onToggleRecall: () => void;
  onCheck: () => void;
  onTie: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onFullscreen: () => void;
  onSettings: () => void;
}

export function Controls(props: Props) {
  const { rolling, isEmpty, next, checking, hasDrawn, auto, recalling, muted, music, corrections } = props;
  const menu = useRef<HTMLDivElement>(null);
  return (
    <footer className="controls">
      {next ? (
        <button type="button" className="primary" disabled={rolling || !next.title} onClick={props.onNextGame}>
          {next.title ? `Passer au ${next.title}` : "Joyeux Noël\u00a0!"}
        </button>
      ) : (
        <>
          <button type="button" className="primary" disabled={rolling || isEmpty} onClick={props.onDraw}>
            {isEmpty ? "Tout est sorti" : "Tirer une boule"}{!auto && <Key name="Espace" />}
          </button>
          <button type="button" aria-pressed={auto} disabled={isEmpty} onClick={props.onToggleAuto}>
            {/* While it runs, Space stops it rather than drawing one more ball. */}
            {auto ? "Arrêter l’automatique" : "Automatique"}<Key name={auto ? "Espace ou A" : "A"} />
          </button>
        </>
      )}
      <button type="button" disabled={rolling || recalling || !hasDrawn} onClick={props.onRepeat}>Répéter<Key name="R" /></button>
      <button type="button" aria-pressed={recalling} disabled={rolling || !hasDrawn} onClick={props.onToggleRecall}>
        {recalling ? "Arrêter le rappel" : "Tout répéter"}<Key name="T" />
      </button>
      <button type="button" aria-pressed={checking} onClick={props.onCheck}>Vérifier un carton<Key name="V" /></button>
      <button type="button" disabled={rolling} onClick={props.onTie}>Départager<Key name="D" /></button>

      <div className="secondary">
        <button type="button" className="quiet" disabled={rolling} popoverTarget="corrections">Corriger</button>
        <button type="button" className="quiet" onClick={props.onToggleMusic}>
          {music ? "Couper la musique" : "Mettre la musique"}<Key name="N" />
        </button>
        <button type="button" className="quiet" data-alert={muted} onClick={props.onToggleSound}>
          {muted ? "Remettre le son" : "Couper le son"}<Key name="M" />
        </button>
        <button type="button" className="quiet" onClick={props.onFullscreen}>Plein écran<Key name="F" /></button>
        <button type="button" className="quiet" disabled={rolling} onClick={props.onSettings}>Réglages</button>
      </div>
      <div id="corrections" ref={menu} popover="auto">
        {corrections.map(({ label, disabled, run }) => (
          <button key={label} type="button" className="quiet" disabled={disabled || rolling}
            onClick={() => { menu.current?.hidePopover(); run(); }}>
            {label}
          </button>
        ))}
      </div>
    </footer>
  );
}
