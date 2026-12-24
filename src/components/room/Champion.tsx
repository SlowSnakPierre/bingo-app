import { rankOf, type Player } from "@/room/players";
import { Podium, points } from "./Podium";

/** As many as fit beside the podium. */
const SHOWN = 10;

/** Closes the night: the ranking of the evening, the three best on the podium and the next ones beside it. */
export function Champion({ ranking, onClose }: { ranking: readonly Player[]; onClose: () => void }) {
  const next = ranking.slice(3), hidden = next.length - SHOWN;
  return (
    <main className="game champion">
      <header><h1>Champion de la soirée</h1></header>
      <Podium players={ranking} aside={next.length > 0 && (
        <div className="losers">
          <h2>Et ensuite</h2>
          <ol>
            {next.slice(0, SHOWN).map((player) => (
              <li key={player.id}><b>{rankOf(player, ranking)}</b><span>{player.name}</span><strong>{points(player.score)}</strong></li>
            ))}
          </ol>
          {hidden > 0 && <p>et {hidden}&nbsp;{hidden > 1 ? "autres" : "autre"}</p>}
        </div>
      )} />
      <footer className="controls">
        {/* No key: Escape would also leave full screen. */}
        <button type="button" onClick={onClose}>Retour au menu</button>
      </footer>
    </main>
  );
}
