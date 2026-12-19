import { Bauble } from "./Bauble";
import { ballColor } from "./palette";

interface Props {
  drawn: readonly number[];
  rolling: boolean;
  /** The last ball has just come out, as opposed to one found again after a correction or a reload. */
  fresh: boolean;
  /** Set while the drawn balls are being said again. */
  recall: { ball: number; place: number; count: number } | null;
}

export function CurrentBall({ drawn, rolling, fresh, recall }: Props) {
  const ball = recall?.ball ?? drawn.at(-1);
  // As soon as the drum turns, the ball that was shown joins the previous ones.
  const previous = (rolling ? drawn.slice(-5) : drawn.slice(-6, -1)).reverse();
  return (
    <section className="current" aria-label="Dernière boule">
      <div className="current-stage" aria-live="assertive">
        {rolling ? (
          <p>Ça tourne…</p>
        ) : ball ? (
          <Bauble key={recall ? "recall" : `${drawn.length}-${ball}`} ball={ball} still={recall !== null || !fresh} />
        ) : (
          <p>À vos<br />cartons&nbsp;!</p>
        )}
      </div>
      {recall ? <p className="recall">Rappel <strong>{recall.place}</strong> sur {recall.count}</p> : <ol aria-label="Boules précédentes">
        {previous.map((n) => {
          const { fill, shade, light, ink } = ballColor(n);
          return <li key={n} style={{ "--fill": fill, "--shade": shade, "--light": light, color: ink }}>{n}</li>;
        })}
      </ol>}
    </section>
  );
}
