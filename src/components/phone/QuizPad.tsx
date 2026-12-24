import { useEffect, useState } from "react";
import type { PlayerView } from "@/quiz/engine";
import { duration } from "../room/duration";
import { PhoneHeader, waitingStatus } from "./common";

interface Props { view: PlayerView; me: NonNullable<PlayerView["me"]>; online: boolean; onAnswer: (choice: number) => void }

/** The phone during the quiz: the four answers, in the colours of the big screen. */
export function QuizPad({ view: { phase, genre, last, choices, reading, right }, me, online, onAnswer }: Props) {
  // Shut while Santa reads the question: the page is made afresh for each question.
  const [read, setRead] = useState(false);
  useEffect(() => {
    if (reading === 0) return;
    const timer = setTimeout(() => setRead(true), reading);
    return () => clearTimeout(timer);
  }, [reading]);
  // The server sends 0 once the reading is over, or skipped by the host.
  const open = reading === 0 || read;
  const status = waitingStatus(phase, me.rank, online)
    ?? (right === null ? (!open ? "Écoute bien la question…" : me.choice === null ? "Choisis ta réponse\u00a0!" : "C’est envoyé\u00a0!")
    : me.choice === null ? "Trop tard, dommage\u00a0!"
    : me.choice === right ? `Bravo\u00a0! +${me.gain}\u00a0points`
    : "Raté, tu te rattraperas\u00a0!");
  return (
    <main className="phone" data-won={right !== null && me.choice === right && online}>
      <PhoneHeader me={me} />
      {genre && <p className="phone-theme">{genre}</p>}
      {last && <p className="phone-theme phone-double">Points doublés&nbsp;!</p>}
      {choices.length > 0 && (
        <div className="pad">
          {choices.map((choice, i) => (
            <button key={choice} type="button" data-choice={i} data-mine={me.choice === i} data-right={right === null ? undefined : right === i}
              disabled={!online || !open || right !== null || me.choice !== null} onPointerDown={() => onAnswer(i)}>
              <b>{"ABCD"[i]}</b><span>{choice}</span>
            </button>
          ))}
        </div>
      )}
      {me.summary && <div className="phone-summary">
        <p>{me.summary.right === 0 ? "Aucune bonne réponse" : `${me.summary.right}\u00a0${me.summary.right > 1 ? "bonnes réponses" : "bonne réponse"}`} sur {me.summary.of}</p>
        {me.summary.fastest !== null && <p>Ta réponse la plus rapide&nbsp;: <b>{duration(me.summary.fastest)}</b></p>}
      </div>}
      <p className="phone-status" role="status">{status}</p>
    </main>
  );
}
