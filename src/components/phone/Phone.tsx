import { useEffect, useState, type FormEvent } from "react";
import type { PhoneView } from "@/app/api/player/events/route";
import { NAME_LENGTH } from "@/room/players";
import { useLive } from "../room/useLive";
import { Buzzer } from "./Buzzer";
import { QuizPad } from "./QuizPad";

const ID_KEY = "player.id", NAME_KEY = "player.name";

/** Kept by the phone: after a refresh or a nap, the player finds their points again. */
function playerId(): string {
  const saved = localStorage.getItem(ID_KEY);
  if (saved) return saved;
  // crypto.randomUUID() does not exist on a page opened without https.
  const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  localStorage.setItem(ID_KEY, id);
  return id;
}

/** After that long without the server, the phone is probably not on the right Wi-Fi. */
const SLOW_MS = 5000;

function Connecting() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, []);
  return <p className="phone-status">Connexion…{slow && <small>Vérifie que tu es sur le même Wi-Fi que l’ordinateur.</small>}</p>;
}

const post = (body: object) => fetch("/api/player", { method: "POST", body: JSON.stringify(body), keepalive: true });

/** Why the computer refused a name. */
const PROBLEMS = {
  taken: "Ce nom est déjà pris, choisis-en un autre.",
  full: "La partie est complète, désolé\u00a0!",
  empty: "Écris ton prénom pour jouer.",
} as const;

/** Under 25 seconds without it, the computer counts the phone as gone, and its name can be taken back from another one. */
const HERE_MS = 10_000;

/** Page of the guests: their name once, then whatever the game on the big screen needs. */
export function Phone() {
  const [id] = useState(playerId);
  const { view, online } = useLive<PhoneView>(`/api/player/events?id=${id}`);
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? "");
  const [problem, setProblem] = useState<string | null>(null);
  /** Somebody of that name already played from another phone, now asleep. */
  const [namesake, setNamesake] = useState<{ name: string; score: number } | null>(null);

  // Only while the page is seen: a phone in a pocket would wake up once a minute and flicker on the big screen.
  useEffect(() => {
    if (!online) return;
    const here = () => { if (document.visibilityState === "visible") void post({ type: "here", id }).catch(() => undefined); };
    const timer = setInterval(here, HERE_MS);
    document.addEventListener("visibilitychange", here);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", here);
    };
  }, [id, online]);

  const send = (mine: boolean) => {
    const typed = name.trim();
    localStorage.setItem(NAME_KEY, typed);
    setNamesake(null);
    post({ type: "join", id, name: typed, mine }).then(async (response) => {
      if (response.ok) return setProblem(null);
      const answer = (await response.json().catch(() => ({}))) as { problem?: string; name?: string; score?: number };
      if (answer.problem === "away") return setNamesake({ name: answer.name ?? typed, score: answer.score ?? 0 });
      setProblem(answer.problem === "full" || answer.problem === "empty" ? PROBLEMS[answer.problem] : PROBLEMS.taken);
    }, () => setProblem("Pas de réponse\u00a0: vérifie que tu es sur le même Wi-Fi que l’ordinateur."));
  };
  const join = (event: FormEvent) => {
    event.preventDefault();
    send(false);
  };

  if (!view) return <main className="phone"><Connecting /></main>;
  if (!view.me && namesake) return (
    <main className="phone">
      <h1>C’est toi&nbsp;?</h1>
      <div className="phone-ask">
        <p><strong>{namesake.name}</strong> joue déjà, avec {namesake.score}&nbsp;{namesake.score > 1 ? "points" : "point"}.</p>
        <small>Ton ancien téléphone sera déconnecté.</small>
        <button type="button" className="primary" onClick={() => send(true)}>Oui, c’est moi</button>
        <button type="button" onClick={() => { setNamesake(null); setName(""); }}>Non, je choisis un autre nom</button>
      </div>
    </main>
  );
  if (!view.me) return (
    <main className="phone">
      <h1>La soirée de Noël</h1>
      <form onSubmit={join}>
        <label>
          Ton prénom ou celui de ton équipe
          <input value={name} maxLength={NAME_LENGTH} autoComplete="off" required onChange={(event) => setName(event.target.value)} />
        </label>
        {problem && <p role="alert">{problem}</p>}
        <button type="submit" className="primary" disabled={!name.trim()}>Jouer</button>
      </form>
    </main>
  );

  // On the way down, not on release: every instant counts.
  const press = (action: object) => {
    navigator.vibrate?.(60);
    void post({ ...action, id }).catch(() => undefined);
  };
  return view.game === "quiz"
    ? <QuizPad key={`${view.phase}-${view.index}`} view={view} me={view.me} online={online} onAnswer={(choice) => press({ type: "answer", index: view.index, choice })} />
    : <Buzzer view={view} me={view.me} online={online} onBuzz={() => press({ type: "buzz" })} onGuess={(guess) => press({ type: "guess", ...guess })} />;
}
