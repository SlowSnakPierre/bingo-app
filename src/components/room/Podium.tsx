import { rankOf, type Player } from "@/room/players";
import { Fireworks } from "../Fireworks";
import { BURSTS } from "../show";

/** The three best; those level on points stand on the same step. */
export function Podium({ players }: { players: readonly Player[] }) {
  const winners = players.slice(0, 3);
  return (
    <div className="podium">
      <Fireworks bursts={BURSTS} />
      {[1, 0, 2].flatMap((place) => winners[place] ?? []).map((player) => (
        <section key={player.id} data-place={rankOf(player, winners)}>
          <header><h2>{player.name}</h2><p>{player.score} {player.score > 1 ? "points" : "point"}</p></header>
          <div>{rankOf(player, winners)}</div>
        </section>
      ))}
    </div>
  );
}
