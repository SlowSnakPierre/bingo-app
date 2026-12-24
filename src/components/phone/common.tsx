import { Streak } from "../room/Streak";

/** Letters beyond which a name is written smaller, so that it is not cut in the middle of a word. */
const LONG_NAME = 10;

/** Name, right answers in a row and points, at the top of every game. */
export function PhoneHeader({ me }: { me: { name: string; score: number; streak: number } }) {
  return <header><strong data-long={[...me.name].length > LONG_NAME || undefined}>{me.name}</strong><span><Streak count={me.streak} /> {me.score}&nbsp;{me.score > 1 ? "points" : "point"}</span></header>;
}

/** What to say outside the rounds, the same in every game; null during them. */
export function waitingStatus(phase: string, rank: number, online: boolean): string | null {
  if (!online) return "Connexion perdue, ça revient…";
  if (phase === "lobby") return "C’est noté\u00a0! Attends le début.";
  if (phase === "over") return rank === 1 ? "Terminé\u00a0! Tu es sur la plus haute marche\u00a0!" : `Terminé\u00a0! Tu finis à la ${rank}e place.`;
  return null;
}
