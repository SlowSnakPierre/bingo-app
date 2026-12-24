import type { ReactNode } from "react";
import { losers, rankOf, type Player } from "@/room/players";
import { Fireworks } from "../Fireworks";
import { BURSTS } from "../show";

export const points = (score: number) => `${score}\u00a0${score > 1 ? "points" : "point"}`;

/**
 * The three best, and the three last; those level on points stand on the same step. `highlight`: one more prize, above them;
 * `aside`: shown in place of the three last.
 */
export function Podium({ players, highlight, aside }: { players: readonly Player[]; highlight?: ReactNode; aside?: ReactNode }) {
  const winners = players.slice(0, 3), { last, level } = losers(players);
  return (
    <div className="podium">
      <Fireworks bursts={BURSTS} />
      {highlight && <p className="podium-highlight">{highlight}</p>}
      {[1, 0, 2].flatMap((place) => winners[place] ?? []).map((player) => (
        <section key={player.id} data-place={rankOf(player, winners)}>
          <header><h2>{player.name}</h2><p>{points(player.score)}</p></header>
          <div>{rankOf(player, winners)}</div>
        </section>
      ))}
      {aside ?? (last.length > 0 && (
        <div className="losers">
          <h2>{last.length === 1 ? "Le dernier" : `Les ${last.length} derniers`}</h2>
          <ol>
            {last.map((player) => (
              <li key={player.id}><b>{1 + last.filter((other) => other.score < player.score).length}</b><span>{player.name}</span><strong>{points(player.score)}</strong></li>
            ))}
          </ol>
          {level > 0 && <p>et {level}&nbsp;{level > 1 ? "autres" : "autre"} à égalité</p>}
          <svg viewBox="0 0 200 62" aria-hidden="true">
            <path d="M8 62 22 34 52 26 78 44 84 62Z" fill="#26304a" /><path d="M22 34 52 26 46 44 26 50Z" fill="#465273" />
            <path d="M116 62 124 36 154 28 184 40 194 62Z" fill="#26304a" /><path d="M124 36 154 28 160 46 134 50Z" fill="#465273" />
            <path d="M58 62 66 22 96 4 130 16 142 62Z" fill="#1a2238" /><path d="M66 22 96 4 108 24 80 36Z" fill="#54618a" /><path d="M96 4 130 16 108 24Z" fill="#38436480" />
          </svg>
          <p>Du charbon pour Noël&nbsp;!</p>
        </div>
      ))}
    </div>
  );
}
