/** Repeatable random numbers from 0 to 1: the scenery is the same on every render. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

export const round = (n: number) => Math.round(n * 10) / 10;
