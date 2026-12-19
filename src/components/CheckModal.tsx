import { useState } from "react";
import { checkNumbers } from "@/game/engine";
import { Modal } from "./Modal";

const WINS: Record<number, string> = { 5: "une ligne", 10: "deux lignes", 15: "carton plein" };

interface Props {
  drawn: readonly number[];
  /** The winner is then the one with no drawn number at all. */
  lastCard: boolean;
  onClose: () => void;
}

export function CheckModal({ drawn, lastCard, onClose }: Props) {
  const [input, setInput] = useState("");
  const { numbers, invalid, allDrawn } = checkNumbers(input, drawn);
  const missing = numbers.filter((n) => !n.drawn).length;
  const out = numbers.length - missing;
  // Any other count means a number was forgotten or typed twice.
  const complete = lastCard ? numbers.length === 15 : numbers.length in WINS;
  const clean = lastCard ? numbers.length > 0 && out === 0 && invalid.length === 0 : allDrawn;
  const wins = complete && clean;
  const loses = invalid.length > 0 || (lastCard ? out > 0 : missing > 0);

  let verdict = lastCard
    ? "Tapez les 15 numéros du carton : pour gagner, aucun ne doit être sorti."
    : "Une ligne fait 5 numéros, deux lignes 10, un carton plein 15.";
  if (invalid.length > 0) verdict = `À corriger : ${invalid.join(", ")} (les boules vont de 1 à 90).`;
  else if (lastCard && out > 0) verdict = out === 1 ? "Perdu : un numéro est déjà sorti." : `Perdu : ${out} numéros sont déjà sortis.`;
  else if (clean && lastCard) verdict = numbers.length === 15 ? "Aucun numéro n’est sorti : c’est gagné !" : `Aucun de ces ${numbers.length} numéros n’est sorti (un carton en a 15).`;
  else if (missing > 0) verdict = missing === 1 ? "Un numéro n’est pas sorti." : `${missing} numéros ne sont pas sortis.`;
  else if (allDrawn) verdict = complete ? `C’est bon : ${WINS[numbers.length]} !` : `${numbers.length} ${numbers.length === 1 ? "numéro sorti" : "numéros sortis"} : il en faut 5, 10 ou 15.`;

  return (
    <Modal title="Vérifier un carton" onClose={onClose}>
      <label className="field">
        {lastCard ? "Numéros du carton" : "Numéros annoncés"}, séparés par un espace
        <input data-autofocus inputMode="numeric" autoComplete="off" value={input} placeholder="Ex. : 5 17 42 63 88"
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
