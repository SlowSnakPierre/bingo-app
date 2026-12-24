import { useRef } from "react";
import { rankOf, type Player } from "@/room/players";
import { Streak } from "./Streak";
import { useFocusAfterRemoval } from "./useHost";

/** As many as the panel can show without scrolling. */
const SHOWN = 11;

interface Props {
  /** `gain`: points just won; `streak`: right answers in a row. */
  players: readonly (Player & { connected: boolean; out?: boolean; gain?: number; streak: number })[];
  editing: boolean;
  /** Points added or removed by one press. */
  step: number;
  onScore: (id: string, by: number) => void;
  onRemove: (id: string) => void;
}

export function Ranking({ players, editing, step, onScore, onRemove }: Props) {
  const hidden = players.length - SHOWN, list = useRef<HTMLElement>(null);
  useFocusAfterRemoval(list, players);
  return (
    <section ref={list} className="ranking" data-editing={editing} aria-label="Classement">
      <h2>Classement</h2>
      <ol>
        {(editing ? players : players.slice(0, SHOWN)).map((player) => (
          <li key={player.id} data-out={player.out} data-away={!player.connected}>
            <b>{rankOf(player, players)}</b>
            <span>{player.name}{!player.connected && <small> (hors ligne)</small>}</span>
            <Streak count={player.streak} />
            {!editing && Boolean(player.gain) && <em>+{player.gain}</em>}
            {editing && <button type="button" aria-label={`Retirer des points à ${player.name}`} onClick={() => onScore(player.id, -step)}>−</button>}
            <strong>{player.score}</strong>
            {editing && <>
              <button type="button" aria-label={`Ajouter des points à ${player.name}`} onClick={() => onScore(player.id, step)}>+</button>
              <button type="button" data-remove aria-label={`Retirer ${player.name} du jeu`} onClick={() => onRemove(player.id)}>×</button>
            </>}
          </li>
        ))}
      </ol>
      {!editing && hidden > 0 && <p>et {hidden}&nbsp;{hidden > 1 ? "autres" : "autre"}</p>}
    </section>
  );
}
