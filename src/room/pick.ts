/** Choice of the songs or questions of a game. */

export interface Item { genre: string; source: string | number }

export interface Setup {
  rounds: number;
  /** Genres chosen by the host, or null for all of them. */
  genres: string[] | null;
}

export const ROUNDS = [5, 10, 15, 20, 30, 40] as const;

type Shuffle = <T>(items: readonly T[]) => T[];

/** As many of each chosen genre as possible, those not played yet first. */
export function pick<T extends Item>(library: readonly T[], { rounds, genres }: Setup, played: readonly Item["source"][], shuffle: Shuffle): T[] {
  const known = new Set(played);
  const piles = shuffle([...new Set(library.map((item) => item.genre))].filter((genre) => genres?.includes(genre) ?? true))
    .map((genre) => shuffle(library.filter((item) => item.genre === genre))
      .sort((a, b) => Number(known.has(a.source)) - Number(known.has(b.source))));
  const picked: T[] = [];
  for (let depth = 0; picked.length < rounds && piles.some((pile) => pile.length > depth); depth++) {
    picked.push(...piles.flatMap((pile) => pile.slice(depth, depth + 1)).slice(0, rounds - picked.length));
  }
  return shuffle(picked);
}

/** What not to play again: earlier games, and this one up to `index`. */
export const alreadyPlayed = (played: readonly Item["source"][], current: readonly Item[], index: number): Item["source"][] =>
  [...new Set([...played, ...current.slice(0, index + 1).map((item) => item.source)])];

export function countGenres(library: readonly Item[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { genre } of library) counts[genre] = (counts[genre] ?? 0) + 1;
  return counts;
}
