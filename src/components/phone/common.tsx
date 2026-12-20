/** Name and points, at the top of every game. */
export function PhoneHeader({ me }: { me: { name: string; score: number } }) {
  return <header><strong>{me.name}</strong><span>{me.score} {me.score > 1 ? "points" : "point"}</span></header>;
}

/** What to say outside the rounds, the same in every game; null during them. */
export function waitingStatus(phase: string, rank: number, online: boolean): string | null {
  if (!online) return "Connexion perdue, ça revient…";
  if (phase === "lobby") return "C’est bon, tu es inscrit ! Attends le début.";
  if (phase === "over") return `Terminé ! Tu finis ${rank === 1 ? "premier" : `${rank}e`}.`;
  return null;
}
