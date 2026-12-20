import type { PlayerView } from "@/blindtest/engine";
import { PhoneHeader, waitingStatus } from "./common";

interface Props { view: PlayerView; me: NonNullable<PlayerView["me"]>; online: boolean; onBuzz: () => void }

/** The phone during the blind test: one big buzzer. */
export function Buzzer({ view: { phase, answering }, me, online, onBuzz }: Props) {
  const song = phase === "playing" || phase === "buzzed";
  const queued = song && me.place > 1;
  const status = waitingStatus(phase, me.rank, online)
    ?? (phase === "reveal" ? (me.place === 1 ? "Bravo, bonne réponse !" : "Prochaine chanson bientôt…")
    : me.place === 1 ? "À toi de répondre !"
    : queued ? `C’est noté ! ${answering} répond, tu es ${me.place}e dans la file.`
    : me.out ? "Raté, attends la prochaine chanson."
    : answering ? `${answering} répond. Buzze pour prendre la suite !`
    : "Appuie dès que tu reconnais !");
  return (
    <main className="phone" data-won={me.place === 1 && online} data-queued={queued}>
      <PhoneHeader me={me} />
      <button type="button" className="buzz" disabled={!song || me.out || me.place > 0 || !online} onPointerDown={onBuzz}>
        {me.out && song ? "Raté" : queued ? `${me.place}e` : "Buzz !"}
      </button>
      <p className="phone-status" role="status">{status}</p>
    </main>
  );
}
