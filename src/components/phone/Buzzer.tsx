import type { PlayerView } from "@/blindtest/engine";
import type { Guess } from "@/blindtest/match";
import { PhoneHeader, waitingStatus } from "./common";

interface Props {
  view: PlayerView; me: NonNullable<PlayerView["me"]>; online: boolean;
  onBuzz: () => void; onGuess: (guess: Guess) => void;
}

/** Genres where the song comes from a film or a series, which is what has to be found. */
const ON_SCREEN = ["Films et séries", "Dessins animés"];

/** The phone during the blind test: one big buzzer, then the answer to type. */
export function Buzzer({ view: { phase, answering, genre, index }, me, online, onBuzz, onGuess }: Props) {
  const song = phase === "playing" || phase === "buzzed", typing = phase === "buzzed" && me.place > 0, turn = me.place === 1;
  const status = waitingStatus(phase, me.rank, online)
    ?? (phase === "reveal" ? (me.points > 0 ? `Bravo\u00a0! +${me.points}\u00a0${me.points > 1 ? "points" : "point"}` : "Prochaine chanson bientôt…")
    : typing ? (turn ? "À toi\u00a0! L’orthographe ne compte pas." : `${answering} répond, tu es ${me.place}e. Tu écriras à ton tour.`)
    : me.out ? "Raté, attends la prochaine chanson."
    : answering ? `${answering} répond. Buzze pour prendre la suite\u00a0!`
    : "Appuie dès que tu reconnais\u00a0!");
  const film = ON_SCREEN.includes(genre ?? "");
  return (
    <main className="phone" data-won={((typing && turn) || me.points > 0) && online}>
      <PhoneHeader me={me} />
      {(song || phase === "reveal") && genre && <p className="phone-theme">{genre}</p>}
      {typing ? (
        // Shut until the turn comes: everybody gets the same time to write (asked by Thibault).
        <form key={`${index}-${turn}`} className="guess" onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget), title = String(fields.get("title")), artist = String(fields.get("artist"));
          if (turn && (title.trim() || artist.trim())) onGuess({ title, artist });
        }}>
          <p role="status">{status}</p>
          <label>{film ? "Film, série ou dessin animé" : "Titre"}<input name="title" disabled={!turn} maxLength={80} autoFocus autoComplete="off" autoCapitalize="off" spellCheck={false} /></label>
          <label>{film ? "Chanson ou artiste" : "Artiste"}<input name="artist" disabled={!turn} maxLength={80} autoComplete="off" autoCapitalize="off" spellCheck={false} /></label>
          <button type="submit" className="primary" disabled={!turn || !online}>{turn ? "Valider" : "Attends ton tour"}</button>
          <small>Un seul suffit, les deux rapportent 2&nbsp;points.</small>
        </form>
      ) : <>
        <button type="button" className="buzz" disabled={!song || me.out || !online} onPointerDown={onBuzz}>{me.out && song ? "Raté" : "Buzz\u00a0!"}</button>
        <p className="phone-status" role="status">{status}</p>
      </>}
    </main>
  );
}
