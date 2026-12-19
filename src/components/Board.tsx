import { memo } from "react";
import { BALL_COUNT } from "@/game/engine";

const BALLS = Array.from({ length: BALL_COUNT }, (_, i) => i + 1);

interface Props { drawn: readonly number[]; highlighted: number | null }

/** The drawn balls, as tokens laid on a big printed loto card. */
export const Board = memo(function Board({ drawn, highlighted }: Props) {
  const out = new Set(drawn);
  return (
    <section className="board" aria-label="Boules déjà tirées">
      <header>
        <h2>Boules tirées</h2>
        <p><strong>{drawn.length}</strong> sur {BALL_COUNT}</p>
      </header>
      <ol>
        {BALLS.map((ball) => (
          <li key={ball} data-last={ball === highlighted}>
            {out.has(ball) ? <b>{ball}</b> : ball}
          </li>
        ))}
      </ol>
    </section>
  );
});
