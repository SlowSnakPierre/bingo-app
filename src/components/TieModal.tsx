import { useRef, useState } from "react";
import { pickBall } from "@/game/engine";
import { Modal } from "./Modal";
import { ballColor } from "./palette";

const SIZES = [2, 3, 4, 5, 6];

/** Time to see and hear a ball: a double press never draws two. */
const PAUSE = 1200;

/** Several winners on the same ball: one ball each, the highest takes the prize. The game itself does not change. */
export function TieModal({ onSay, onClose }: { onSay: (ball: number) => void; onClose: () => void }) {
  const [players, setPlayers] = useState(2);
  const [balls, setBalls] = useState<readonly number[]>([]);
  const lastPress = useRef(0);
  const done = balls.length === players;
  // The balls are all different: there is always a single winner.
  const best = Math.max(...balls);

  const press = (time: number) => {
    if (time - lastPress.current < PAUSE) return;
    if (done) return onClose();
    lastPress.current = time;
    const ball = pickBall(balls)!;
    setBalls([...balls, ball]);
    onSay(ball);
  };

  return (
    <Modal title="Départager les gagnants" onClose={onClose}>
      <div className="tie-size" role="group" aria-label="Nombre de gagnants">
        <span>Gagnants à départager</span>
        {SIZES.map((size) => (
          <button key={size} type="button" aria-pressed={size === players} disabled={balls.length > 0}
            onClick={() => setPlayers(size)}>{size}</button>
        ))}
      </div>
      <ol className="tie">
        {Array.from({ length: players }, (_, i) => {
          const ball = balls[i];
          const { fill, shade, light, ink } = ballColor(ball ?? 1);
          return (
            <li key={i} data-best={done && ball === best}>
              {ball === undefined ? <b /> : (
                <b className="tie-ball" style={{ "--fill": fill, "--shade": shade, "--light": light, color: ink }}>{ball}</b>
              )}
              Joueur {i + 1}
            </li>
          );
        })}
      </ol>
      <p className="verdict" role="status" data-state={done ? "ok" : "hint"}>
        {done ? `Le joueur ${balls.indexOf(best) + 1} gagne avec le ${best}\u00a0!`
          : "Chacun reçoit une boule, le plus grand numéro gagne le lot. La partie en cours ne change pas."}
      </p>
      <div className="choices">
        {done && <button type="button" onClick={() => setBalls([])}>Recommencer</button>}
        <button type="button" className="primary" data-autofocus onClick={(event) => press(event.timeStamp)}>
          {done ? "Terminer" : `Tirer pour le joueur ${balls.length + 1}`}
        </button>
      </div>
    </Modal>
  );
}
