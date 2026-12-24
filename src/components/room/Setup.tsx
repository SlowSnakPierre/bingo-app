import type { ReactNode } from "react";
import { ROUNDS, type Setup as SetupValues } from "@/room/pick";

interface Props<Value extends number> {
  title: string;
  name: string;
  values: readonly Value[];
  value: number;
  unit?: string;
  onChange: (value: Value) => void;
}

/** One number to choose among a few. */
export function Choice<Value extends number>({ title, name, values, value, unit = "", onChange }: Props<Value>) {
  return (
    <section>
      <h2 id={name}>{title}</h2>
      <div role="group" aria-labelledby={name}>
        {values.map((one) => <button key={one} type="button" aria-pressed={one === value} onClick={() => onChange(one)}>{one}{unit}</button>)}
      </div>
    </section>
  );
}

interface SetupProps extends SetupValues {
  /** « Genres » or « Thèmes ». */
  title: string;
  /** How many songs or questions there are in each. */
  library: Record<string, number>;
  onChange: (setup: Partial<SetupValues>) => void;
  children?: ReactNode;
}

/** Length of the game and what it is about. */
export function Setup({ title, rounds, genres, library, onChange, children }: SetupProps) {
  const all = Object.keys(library);
  const chosen = all.filter((genre) => genres?.includes(genre) ?? true);
  const toggle = (genre: string) => {
    const next = chosen.includes(genre) ? chosen.filter((one) => one !== genre) : [...chosen, genre];
    onChange({ genres: next.length === all.length ? null : next });
  };
  return (
    <section className="setup">
      <header>
        <Choice title="Nombre de manches" name="rounds" values={ROUNDS} value={rounds} onChange={(value) => onChange({ rounds: value })} />
        {children}
      </header>
      <h2 id="genres">{title}</h2>
      <div role="group" aria-labelledby="genres">
        <button type="button" aria-pressed={chosen.length === all.length} onClick={() => onChange({ genres: null })}>Un peu de tout</button>
        {all.map((genre) => (
          // With everything chosen, a press keeps that genre alone: quicker than removing all the others.
          <button key={genre} type="button" aria-pressed={chosen.length < all.length && chosen.includes(genre)}
            // The last genre stays chosen; not disabled, so that the focus stays on it.
            aria-disabled={chosen.length === 1 && chosen[0] === genre}
            onClick={() => chosen.length === 1 && chosen[0] === genre ? undefined : chosen.length === all.length ? onChange({ genres: [genre] }) : toggle(genre)}>
            {genre}
          </button>
        ))}
      </div>
    </section>
  );
}

/** How many songs or questions the chosen genres hold. */
export const countChosen = (library: Record<string, number>, genres: string[] | null): number =>
  Object.entries(library).reduce((sum, [genre, count]) => sum + (genres?.includes(genre) ?? true ? count : 0), 0);
