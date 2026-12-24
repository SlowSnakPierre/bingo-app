import { rankOf, type Player } from "@/room/players";

const SHOWN = 3;

/** The best of the evening so far, on the menu, once a blind test or a quiz has reached its podium. */
export function EveningCard({ ranking, onChampion, onReset }: { ranking: readonly Player[]; onChampion: () => void; onReset: () => void }) {
  if (ranking.length === 0) return null;
  return (
    <section className="menu-evening">
      <h2>Classement de la soirée</h2>
      <ol>
        {ranking.slice(0, SHOWN).map((player) => (
          <li key={player.id} data-place={rankOf(player, ranking)}><b>{rankOf(player, ranking)}</b><span>{player.name}</span><strong>{player.score}&nbsp;pts</strong></li>
        ))}
      </ol>
      <div>
        <button type="button" className="primary" data-return="champion" onClick={onChampion}>Voir le champion</button>
        <button type="button" className="quiet" onClick={onReset}>Remettre à zéro</button>
      </div>
    </section>
  );
}
