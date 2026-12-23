import Link from "next/link";
import { SantaStanding } from "./boulier/Santa";
import { Gift } from "./Gift";
import { toggleFullscreen } from "./fullscreen";
import { Key } from "./Key";

interface Props {
  startLabel: string;
  musicOn: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
  onToggleMusic: () => void;
  /** Only when a game is already saved. */
  onNewEvening: (() => void) | null;
}

/** Title page, on screen while the guests arrive. */
export function Welcome({ startLabel, musicOn, muted, onToggleMute, onStart, onToggleMusic, onNewEvening }: Props) {
  return (
    <div className="welcome">
      <h1>Le loto<br />de Noël</h1>
      <SantaStanding />
      <svg className="presents" viewBox="-200 -330 400 350" aria-hidden="true">
        <Gift x={-80} y={-14} w={150} h={190} paper="cream" />
        <Gift x={78} y={-8} w={180} h={130} paper="red" />
        <Gift x={-28} y={8} w={120} h={88} paper="green" />
      </svg>
      <div>
        <button type="button" className="primary" onClick={onStart}>{startLabel}<Key name="Entrée" /></button>
        {onNewEvening && <button type="button" onClick={onNewEvening}>Nouvelle soirée</button>}
        <p className="welcome-sound">
          <button type="button" onClick={onToggleMusic}>{musicOn ? "Couper la musique" : "Mettre la musique"}<Key name="N" /></button>
          <button type="button" aria-pressed={muted} onClick={onToggleMute}>{muted ? "Remettre le son" : "Couper le son"}<Key name="M" /></button>
          <button type="button" onClick={toggleFullscreen}>Plein écran<Key name="F" /></button>
        </p>
        <Link className="quiet" href="/">Menu</Link>
      </div>
    </div>
  );
}
