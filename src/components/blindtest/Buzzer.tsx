import { useState, type FormEvent } from "react";
import { NAME_LENGTH, type PlayerView } from "@/blindtest/engine";
import { useLive } from "./useLive";

const ID_KEY = "blindtest.id", NAME_KEY = "blindtest.name";

/** Kept by the phone: after a refresh or a nap, the player finds their points again. */
function playerId(): string {
  const saved = localStorage.getItem(ID_KEY);
  if (saved) return saved;
  // crypto.randomUUID() does not exist on a page opened without https.
  const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  localStorage.setItem(ID_KEY, id);
  return id;
}

const send = (body: object) => fetch("/api/blindtest/player", { method: "POST", body: JSON.stringify(body), keepalive: true });

export function Buzzer() {
  const [id] = useState(playerId);
  const { view, online } = useLive<PlayerView>(`/api/blindtest/events?player=${id}`);
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? "");
  const [problem, setProblem] = useState<string | null>(null);

  const join = (event: FormEvent) => {
    event.preventDefault();
    localStorage.setItem(NAME_KEY, name);
    send({ type: "join", id, name }).then(
      (response) => setProblem(response.ok ? null : "Ce nom est déjà pris, choisis-en un autre."),
      () => setProblem("Pas de réponse : vérifie que tu es sur le bon Wi-Fi."),
    );
  };

  if (!view) return <main className="buzzer"><p className="buzzer-status">Connexion…</p></main>;

  const { me, phase } = view;
  if (!me) return (
    <main className="buzzer">
      <h1>Le blind test de Noël</h1>
      <form onSubmit={join}>
        <label>
          Ton prénom ou celui de ton équipe
          <input value={name} maxLength={NAME_LENGTH} autoComplete="off" required onChange={(event) => setName(event.target.value)} />
        </label>
        {problem && <p role="alert">{problem}</p>}
        <button type="submit" className="primary">Jouer</button>
      </form>
    </main>
  );

  const song = phase === "playing" || phase === "buzzed";
  const ready = song && !me.out && me.place === 0 && online;
  const mine = me.place === 1 && online;
  const queued = song && me.place > 1;
  const status = !online ? "Connexion perdue, ça revient…"
    : phase === "lobby" ? "C’est bon, tu es inscrit ! Attends le début."
    : phase === "over" ? `Terminé ! Tu finis ${me.rank === 1 ? "premier" : `${me.rank}e`}.`
    : phase === "reveal" ? (me.place === 1 ? "Bravo, bonne réponse !" : "Prochaine chanson bientôt…")
    : me.place === 1 ? "À toi de répondre !"
    : queued ? `C’est noté ! ${view.answering} répond, tu es ${me.place}e dans la file.`
    : me.out ? "Raté, attends la prochaine chanson."
    : view.answering ? `${view.answering} répond. Buzze pour prendre la suite !`
    : "Appuie dès que tu reconnais !";

  return (
    <main className="buzzer" data-mine={mine} data-queued={queued}>
      <header><strong>{me.name}</strong><span>{me.score} {me.score > 1 ? "points" : "point"}</span></header>
      <button type="button" className="buzz" disabled={!ready}
        // On the way down, not on release: every instant counts.
        onPointerDown={() => {
          navigator.vibrate?.(60);
          void send({ type: "buzz", id }).catch(() => undefined);
        }}>
        {me.out && song ? "Raté" : queued ? `${me.place}e` : "Buzz !"}
      </button>
      <p className="buzzer-status" role="status">{status}</p>
    </main>
  );
}
