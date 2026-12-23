/** The players of the evening, common to the games played on the phones. */

export interface Player { id: string; name: string; score: number }

export interface Join {
  id: string;
  name: string;
  /** Players whose phone is gone, whose name and points can be taken back from another one. */
  away?: readonly string[];
}

export const NAME_LENGTH = 22;
export const MAX_PLAYERS = 80;

export const cleanName = (name: string): string => name.replace(/\s+/g, " ").trim().slice(0, NAME_LENGTH);

export const sameName = (a: string, b: string) => a.localeCompare(b, "fr", { sensitivity: "base" }) === 0;

/** The players once somebody has joined, and the identifier their new one replaces; null when the name is refused. */
export function join(players: readonly Player[], { id, name: typed, away }: Join): { players: Player[]; replaced: string | null } | null {
  const name = cleanName(typed);
  const namesake = players.find((player) => player.id !== id && sameName(player.name, name));
  if (!name || (namesake && !away?.includes(namesake.id))) return null;
  if (namesake) {
    return {
      players: players.filter((player) => player.id !== id).map((player) => (player === namesake ? { ...player, id, name } : player)),
      replaced: namesake.id,
    };
  }
  if (players.some((player) => player.id === id)) {
    return { players: players.map((player) => (player.id === id ? { ...player, name } : player)), replaced: null };
  }
  return players.length >= MAX_PLAYERS ? null : { players: [...players, { id, name, score: 0 }], replaced: null };
}

export const addScore = (players: readonly Player[], id: string, by: number): Player[] =>
  players.map((player) => (player.id === id ? { ...player, score: Math.max(0, player.score + by) } : player));

export const withoutPoints = (players: readonly Player[]): Player[] => players.map((player) => ({ ...player, score: 0 }));

/** Best first; those level keep the order in which they came. */
export const ranking = (players: readonly Player[]): Player[] => players.toSorted((a, b) => b.score - a.score);

/** Those level on points share the same rank. */
export const rankOf = (player: Player, players: readonly Player[]): number =>
  1 + players.filter((other) => other.score > player.score).length;

/** The players of another game, with the points they already have in this one: by name too, for one who changed phone meanwhile. */
export function arrivals(players: readonly Player[], from: readonly Player[]): Player[] {
  // By name only among those not coming by their own phone: one's points never go to two players.
  const ids = new Set(from.map((player) => player.id));
  return from.map((player) => ({
    ...player,
    score: (players.find((one) => one.id === player.id)
      ?? players.find((one) => !ids.has(one.id) && sameName(one.name, player.name)))?.score ?? 0,
  }));
}

const ON_PODIUM = 3;

/** The podium upside down, the last one first. Nobody is in both: those level with the podium are no losers. */
export function losers(players: readonly Player[]): { last: Player[]; level: number } {
  const ranked = ranking(players), bar = ranked[ON_PODIUM - 1]?.score ?? 0;
  const below = ranked.slice(ON_PODIUM).filter((player) => player.score < bar).reverse();
  const last = below.slice(0, ON_PODIUM);
  // Left out although they have no more points than those shown.
  const level = below.slice(ON_PODIUM).filter((player) => player.score === last.at(-1)!.score).length;
  return { last, level };
}
