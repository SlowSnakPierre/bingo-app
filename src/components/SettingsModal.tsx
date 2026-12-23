import Link from "next/link";
import { useState } from "react";
import { BALL_COUNT, GAMES } from "@/game/engine";
import { AUTO_SECONDS, prizeKey, TIER_LABELS, TRACK_LABELS, type Settings } from "@/game/settings";
import { Modal } from "./Modal";

/** The drum turns for about 4 s, on top of the wait. */
const TURN_SECONDS = 4;

interface Props {
  settings: Settings;
  /** Background music, shared with the other games of the evening. */
  music: boolean;
  recordedCount: number;
  onChange: (change: Partial<Settings>) => void;
  /** Also turns the music on. */
  onMusicVolume: (volume: number) => void;
  onSay: (ball: number) => void;
  onNextTrack: () => void;
  onNewEvening: () => void;
  onClose: () => void;
}

export function SettingsModal({ settings, music, recordedCount, onChange, onMusicVolume, onSay, onNextTrack, onNewEvening, onClose }: Props) {
  const [ball, setBall] = useState(1);
  return (
    <Modal title="Réglages" onClose={onClose}>
      <label className="slider">
        Tirage automatique&nbsp;: une boule toutes les {settings.autoSeconds + TURN_SECONDS}&nbsp;secondes
        <input type="range" {...AUTO_SECONDS} value={settings.autoSeconds}
          onChange={(event) => onChange({ autoSeconds: Number(event.target.value) })} />
      </label>
      <label className="slider">
        Volume de la musique
        <input type="range" min={5} max={100} step={5} value={settings.musicVolume}
          onChange={(event) => onMusicVolume(Number(event.target.value))} />
      </label>
      <div className="field-row">
        <button type="button" disabled={!music} onClick={onNextTrack}>Morceau suivant</button>
        <label className="check-field">
        <input type="checkbox" checked={settings.effects} onChange={(event) => onChange({ effects: event.target.checked })} />
        Bruitages pendant que le boulier tourne
        </label>
      </div>
      <div className="field-row">
        <label>
          Essayer la voix{" "}
          <input type="number" min={1} max={BALL_COUNT} value={ball}
            onChange={(event) => setBall(Number(event.target.value))} />
        </label>
        <button type="button" onClick={() => onSay(ball)}>Écouter</button>
        <span>{recordedCount}&nbsp;{recordedCount > 1 ? "numéros enregistrés" : "numéro enregistré"} sur&nbsp;{BALL_COUNT}</span>
      </div>
      <details>
        <summary>Modifier les lots (attention, toute la salle verra la liste)</summary>
        <div className="prizes">
        {GAMES.flatMap((game) => game.tracks.map((track) => (
          <fieldset key={game.id + track}>
            <legend>{game.title}, {TRACK_LABELS[track].toLowerCase()}</legend>
            {game.tiers.map((tier) => {
              const key = prizeKey(game.id, track, tier);
              return (
                <label key={key}>
                  {TIER_LABELS[tier]}
                  <input value={settings.prizes[key] ?? ""}
                    onChange={(event) => onChange({ prizes: { ...settings.prizes, [key]: event.target.value } })} />
                </label>
              );
            })}
          </fieldset>
        )))}
        </div>
      </details>
      <p className="credits">Musiques&nbsp;: Kevin MacLeod (incompetech.com), licence Creative Commons BY 4.0, et orchestres militaires des États-Unis.</p>
      <div className="choices">
        <Link className="quiet" href="/" prefetch={false}>Retour au menu</Link>
        <button type="button" className="danger" onClick={onNewEvening}>Tout remettre à zéro</button>
      </div>
    </Modal>
  );
}
