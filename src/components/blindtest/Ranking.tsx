import type { HostAction, HostView } from "@/blindtest/engine";

/** As many as the panel can show without scrolling. */
const SHOWN = 11;

interface Props { players: HostView["players"]; editing: boolean; onOrder: (action: HostAction) => void }

export function Ranking({ players, editing, onOrder }: Props) {
  const hidden = players.length - SHOWN;
  return (
    <section className="ranking" data-editing={editing} aria-label="Classement">
      <h2>Classement</h2>
      <ol>
        {(editing ? players : players.slice(0, SHOWN)).map((player) => (
          <li key={player.id} data-out={player.out} data-away={!player.connected}>
            <b>{1 + players.filter((other) => other.score > player.score).length}</b>
            <span>{player.name}{!player.connected && <small> (déconnecté)</small>}</span>
            {editing && <button type="button" aria-label={`Retirer un point à ${player.name}`} onClick={() => onOrder({ type: "score", id: player.id, by: -1 })}>−</button>}
            <strong>{player.score}</strong>
            {editing && <>
              <button type="button" aria-label={`Ajouter un point à ${player.name}`} onClick={() => onOrder({ type: "score", id: player.id, by: 1 })}>+</button>
              <button type="button" aria-label={`Retirer ${player.name} du jeu`} onClick={() => onOrder({ type: "remove", id: player.id })}>×</button>
            </>}
          </li>
        ))}
      </ol>
      {!editing && hidden > 0 && <p>et {hidden} {hidden === 1 ? "autre" : "autres"}</p>}
    </section>
  );
}
