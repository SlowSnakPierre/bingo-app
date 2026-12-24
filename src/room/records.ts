/** What the games keep by player: answers, streaks, times. */

export const without = <T>(record: Record<string, T>, id: string): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([key]) => key !== id));

/** For a player who comes back from another phone. */
export const renamed = <T>(record: Record<string, T>, from: string, to: string): Record<string, T> =>
  Object.fromEntries(Object.entries(record).map(([key, value]) => [key === from ? to : key, value]));

/** Right answers in a row: those who found it go on, all the others start again from nothing. */
export const nextStreaks = (streaks: Record<string, number>, found: ReadonlySet<string>): Record<string, number> =>
  Object.fromEntries([...found].map((id) => [id, (streaks[id] ?? 0) + 1]));

/** From this many in a row, a player is « en feu » at the reveal of the quiz. */
export const ON_FIRE = 3;
