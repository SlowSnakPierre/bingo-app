import { ROUNDS, type HostAction } from "@/blindtest/engine";

interface Props {
  rounds: number;
  genres: string[] | null;
  /** Number of songs of each genre. */
  library: Record<string, number>;
  onOrder: (action: HostAction) => void;
}

/** Length of the game and genres of the songs. */
export function Setup({ rounds, genres, library, onOrder }: Props) {
  const all = Object.keys(library);
  const chosen = all.filter((genre) => genres?.includes(genre) ?? true);
  const toggle = (genre: string) => {
    const next = chosen.includes(genre) ? chosen.filter((one) => one !== genre) : [...chosen, genre];
    onOrder({ type: "setup", setup: { genres: next.length === all.length ? null : next } });
  };
  return (
    <section className="setup">
      <h2 id="rounds">Nombre de manches</h2>
      <div role="group" aria-labelledby="rounds">
        {ROUNDS.map((count) => (
          <button key={count} type="button" aria-pressed={count === rounds} onClick={() => onOrder({ type: "setup", setup: { rounds: count } })}>{count}</button>
        ))}
      </div>
      <h2 id="genres">Genres</h2>
      <div role="group" aria-labelledby="genres">
        <button type="button" aria-pressed={chosen.length === all.length} onClick={() => onOrder({ type: "setup", setup: { genres: null } })}>Un peu de tout</button>
        {all.map((genre) => (
          // With everything chosen, a press keeps that genre alone: quicker than removing all the others.
          <button key={genre} type="button" aria-pressed={chosen.length < all.length && chosen.includes(genre)}
            disabled={chosen.length === 1 && chosen[0] === genre}
            onClick={() => (chosen.length === all.length ? onOrder({ type: "setup", setup: { genres: [genre] } }) : toggle(genre))}>
            {genre}
          </button>
        ))}
      </div>
    </section>
  );
}
