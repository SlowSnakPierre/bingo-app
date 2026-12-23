import { useState } from "react";
import { checkNumbers, type TrackId } from "@/game/engine";
import { TRACK_LABELS } from "@/game/settings";
import { Modal } from "./Modal";

const WINS: Record<number, string> = { 5: "une ligne", 10: "deux lignes", 15: "carton plein" };

interface Props {
  drawn: readonly number[];
  /** The winner is then the one with no drawn number at all. */
  lastCard: boolean;
  /** What each group has won so far. */
  won: Partial<Record<TrackId, number>>;
  tracks: readonly TrackId[];
  onClose: () => void;
}

export function CheckModal({ drawn, lastCard, won, tracks, onClose }: Props) {
  const [input, setInput] = useState("");
  const { numbers, invalid, allDrawn } = checkNumbers(input, drawn);
  const missing = numbers.filter((n) => !n.drawn).length;
  const out = numbers.length - missing;
  // Any other count means a number was forgotten or typed twice.
  const complete = lastCard ? numbers.length === 15 : numbers.length in WINS;
  const clean = lastCard ? numbers.length > 0 && out === 0 && invalid.length === 0 : allDrawn;
  // 5 numbers are of no use any more to a group that already has its line.
  const winners = tracks.filter((track) => lastCard || numbers.length / 5 > (won[track] ?? 0));
  const wins = complete && clean && winners.length > 0;
  const loses = invalid.length > 0 || (lastCard ? out > 0 : missing > 0);

  const announce = (name: string) => {
    if (winners.length === 0) return `Les numéros sont bons, mais ${name} ne suffit plus\u00a0: c’est déjà gagné.`;
    const only = winners.length < tracks.length ? `, pour les ${TRACK_LABELS[winners[0]!].toLowerCase()} seulement` : "";
    return `C’est bon\u00a0: ${name}${only}\u00a0!`;
  };

  let verdict = lastCard
    ? "Tapez les 15\u00a0numéros du carton\u00a0: pour gagner, aucun ne doit être sorti."
    : "Une ligne fait 5\u00a0numéros, deux lignes\u00a010, un carton plein\u00a015.";
  if (invalid.length > 0) verdict = `À corriger\u00a0: ${invalid.join(", ")} (les boules vont de 1 à 90).`;
  else if (lastCard && out > 0) verdict = out === 1 ? "Perdu\u00a0: un numéro est déjà sorti." : `Perdu\u00a0: ${out}\u00a0numéros sont déjà sortis.`;
  else if (clean && lastCard) verdict = numbers.length === 15 ? "Aucun numéro n’est sorti\u00a0: c’est gagné\u00a0!" : numbers.length === 1 ? "Ce numéro n’est pas sorti (un carton en a 15)." : `Aucun de ces ${numbers.length}\u00a0numéros n’est sorti (un carton en a 15).`;
  else if (missing > 0) verdict = missing === 1 ? "Un numéro n’est pas sorti." : `${missing}\u00a0numéros ne sont pas sortis.`;
  else if (allDrawn) verdict = complete ? announce(WINS[numbers.length]!) : `${numbers.length}\u00a0${numbers.length === 1 ? "numéro sorti" : "numéros sortis"}\u00a0: il en faut 5, 10 ou\u00a015.`;

  return (
    <Modal title="Vérifier un carton" onClose={onClose}>
      <label className="field">
        {lastCard ? "Numéros du carton" : "Numéros annoncés"}, séparés par un espace
        <input data-autofocus inputMode="numeric" autoComplete="off" value={input} placeholder={"Ex.\u00a0: 5 17 42 63 88"}
          onChange={(event) => setInput(event.target.value)} />
      </label>
      <ol className="checked">
        {numbers.map(({ value, drawn: ok }) => (
          <li key={value} data-ok={ok !== lastCard}><b>{value}</b>{ok === lastCard && <small>{ok ? "sorti" : "pas sorti"}</small>}</li>
        ))}
      </ol>
      <p className="verdict" role="status" data-state={wins ? "ok" : loses ? "no" : "hint"}>{verdict}</p>
    </Modal>
  );
}
