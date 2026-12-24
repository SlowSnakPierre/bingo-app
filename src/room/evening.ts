/** The ranking of the whole evening: points by rank from each finished blind test and quiz, added up by name. */
import { rankOf, sameName, type Player } from "./players";

export type GameName = "blindtest" | "quiz";

/** One finished game: the points it gave, by player name. */
export interface Finished { game: GameName; points: Record<string, number> }

/** By rank, from the first; anybody further down who scored still gets the last value. */
export const POINTS_BY_RANK = [10, 8, 6, 5, 4, 3, 2, 1] as const;

/** Those level share the higher rank, so the higher value. A player who scored nothing in the game gets nothing. */
export function pointsByRank(players: readonly Player[]): Record<string, number> {
  return Object.fromEntries(players.filter((player) => player.score > 0)
    .map((player) => [player.name, POINTS_BY_RANK[rankOf(player, players) - 1] ?? POINTS_BY_RANK.at(-1)!]));
}

/**
 * A game is counted once, as it reaches its podium: the phase can only become « over » once per game, so a refreshed
 * screen, a « Terminer » pressed twice or the podium shown again add nothing.
 */
export function recorded(evening: readonly Finished[], game: GameName, before: { phase: string }, after: { phase: string; players: readonly Player[] }): readonly Finished[] {
  return before.phase !== "over" && after.phase === "over" ? [...evening, { game, points: pointsByRank(after.players) }] : evening;
}

/** Best first, added up by name whatever the phone or the case; those level keep the order in which they first scored. */
export function totals(evening: readonly Finished[]): Player[] {
  const players: Player[] = [];
  for (const [name, points] of evening.flatMap((finished) => Object.entries(finished.points))) {
    const known = players.find((player) => sameName(player.name, name));
    if (known) known.score += points;
    else players.push({ id: name, name, score: points });
  }
  return players.toSorted((a, b) => b.score - a.score);
}

/** From the save: absent in a save of an earlier version, so empty. */
export const restored = (saved: unknown): Finished[] => (Array.isArray(saved) ? (saved as Finished[]) : []);
