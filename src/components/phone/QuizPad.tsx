import { useEffect, useState } from "react";
import type { PlayerView } from "@/quiz/engine";
import { PhoneHeader, waitingStatus } from "./common";

interface Props { view: PlayerView; me: NonNullable<PlayerView["me"]>; online: boolean; onAnswer: (choice: number) => void }

/** The phone during the quiz: the four answers, in the colours of the big screen. */
export function QuizPad({ view: { phase, genre, choices, reading, right }, me, online, onAnswer }: Props) {
  // Shut while Santa reads the question: the page is made afresh for each question.
  const [open, setOpen] = useState(reading === 0);
  useEffect(() => {
    if (reading === 0) return;
    const timer = setTimeout(() => setOpen(true), reading);
    return () => clearTimeout(timer);
  }, [reading]);
  const status = waitingStatus(phase, me.rank, online)
    ?? (right === null ? (!open ? "Écoute bien la question…" : me.choice === null ? "Choisis ta réponse !" : "C’est envoyé !")
    : me.choice === null ? "Trop tard, dommage !"
    : me.choice === right ? `Bravo ! + ${me.gain} points`
    : "Raté, tu te rattraperas !");
  return (
    <main className="phone" data-won={right !== null && me.choice === right && online}>
      <PhoneHeader me={me} />
      {genre && <p className="phone-theme">{genre}</p>}
      {choices.length > 0 && (
        <div className="pad">
          {choices.map((choice, i) => (
            <button key={choice} type="button" data-choice={i} data-mine={me.choice === i} data-right={right === null ? undefined : right === i}
              disabled={!online || !open || right !== null || me.choice !== null} onPointerDown={() => onAnswer(i)}>
              <b>{"ABCD"[i]}</b>{choice}
            </button>
          ))}
        </div>
      )}
      <p className="phone-status" role="status">{status}</p>
    </main>
  );
}
