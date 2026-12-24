import { Flame } from "../room/Streak";

/** « Léa est en feu : 4 d’affilée ! », for the longest streak of right answers. */
export function OnFire({ names, more, streak }: { names: string[]; more: number; streak: number }) {
  const count = names.length + more;
  return (
    <p className="fastest on-fire">
      <Flame />
      {names.map((name, i) => <span key={name}>{i > 0 && (i < names.length - 1 || more > 0 ? ", " : " et ")}<b>{name}</b></span>)}
      {more > 0 && ` et ${more}\u00a0${more > 1 ? "autres" : "autre"}`}
      {count > 1 ? " sont" : " est"} en feu&nbsp;: {streak}&nbsp;d’affilée&nbsp;!
    </p>
  );
}
