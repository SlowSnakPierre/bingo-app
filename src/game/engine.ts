export const BALL_COUNT = 90;

export type TrackId = "adults" | "children" | "everyone";
export type TierId = "line" | "twoLines" | "fullCard" | "winner";

export interface GameDefinition {
  id: string;
  title: string;
  /** Groups that play on the same draw, each at its own pace. */
  tracks: readonly TrackId[];
  /** Wins, in the order they are played. */
  tiers: readonly TierId[];
  /** Loto chinois: a card is collected as soon as one of its numbers is drawn, and the last card left wins. */
  lastCard?: boolean;
}

const CLASSIC = {
  tracks: ["adults", "children"],
  tiers: ["line", "twoLines", "fullCard"],
} as const;

export const GAMES: readonly GameDefinition[] = [
  { id: "loto1", title: "Loto 1", ...CLASSIC },
  { id: "loto2", title: "Loto 2", ...CLASSIC },
  { id: "chinese", title: "Loto chinois", tracks: ["everyone"], tiers: ["winner"], lastCard: true },
];

export interface GameState {
  /** Drawn balls, oldest first. Everything else about the balls is derived from it. */
  drawn: number[];
  /** How many tiers each track has won. */
  won: Partial<Record<TrackId, number>>;
}

export interface EveningState {
  gameIndex: number;
  games: GameState[];
}

export type Action =
  | { type: "draw"; ball: number }
  | { type: "undoDraw" }
  | { type: "win"; track: TrackId }
  | { type: "undoWin"; track: TrackId }
  | { type: "restartGame" }
  | { type: "selectGame"; index: number }
  | { type: "newEvening" };

const newGame = (): GameState => ({ drawn: [], won: {} });

export const newEvening = (): EveningState => ({ gameIndex: 0, games: GAMES.map(newGame) });

export const currentGame = (state: EveningState): GameState =>
  state.games[state.gameIndex] ?? newGame();

export const currentDefinition = (state: EveningState): GameDefinition =>
  GAMES[state.gameIndex] ?? GAMES[0]!;

export function remainingBalls(drawn: readonly number[]): number[] {
  const out = new Set(drawn);
  return Array.from({ length: BALL_COUNT }, (_, i) => i + 1).filter((ball) => !out.has(ball));
}

/** Uniform integer in [0, max): values over the last full multiple of max are rejected. */
export function secureRandomInt(max: number): number {
  const limit = Math.floor(2 ** 32 / max) * max;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer);
  while (buffer[0]! >= limit);
  return buffer[0]! % max;
}

export function pickBall(
  drawn: readonly number[],
  randomInt: (max: number) => number = secureRandomInt,
): number | null {
  const remaining = remainingBalls(drawn);
  return remaining.length === 0 ? null : remaining[randomInt(remaining.length)]!;
}

const isBall = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= BALL_COUNT;

export function reduce(state: EveningState, action: Action): EveningState {
  const game = currentGame(state);
  const definition = currentDefinition(state);
  const withGame = (next: GameState): EveningState => ({
    ...state,
    games: state.games.map((g, i) => (i === state.gameIndex ? next : g)),
  });

  switch (action.type) {
    case "draw":
      if (!isBall(action.ball) || game.drawn.includes(action.ball)) return state;
      return withGame({ ...game, drawn: [...game.drawn, action.ball] });
    case "undoDraw":
      return withGame({ ...game, drawn: game.drawn.slice(0, -1) });
    case "win":
    case "undoWin": {
      if (!definition.tracks.includes(action.track)) return state;
      const count = (game.won[action.track] ?? 0) + (action.type === "win" ? 1 : -1);
      if (count < 0 || count > definition.tiers.length) return state;
      return withGame({ ...game, won: { ...game.won, [action.track]: count } });
    }
    case "restartGame":
      return withGame(newGame());
    case "selectGame":
      return GAMES[action.index] ? { ...state, gameIndex: action.index } : state;
    case "newEvening":
      return newEvening();
  }
}

/** The tier a track is playing for, or null once it has won them all. */
export function currentTier(state: EveningState, track: TrackId): TierId | null {
  return currentDefinition(state).tiers[currentGame(state).won[track] ?? 0] ?? null;
}

/** Every prize of the current game is won. */
export const isGameOver = (state: EveningState): boolean =>
  currentDefinition(state).tracks.every((track) => currentTier(state, track) === null);

export interface CardCheck {
  numbers: { value: number; drawn: boolean }[];
  /** Entries that are not balls at all, such as 0, 91 or letters. */
  invalid: string[];
  allDrawn: boolean;
}

export function checkNumbers(input: string, drawn: readonly number[]): CardCheck {
  const entries = [...new Set(input.split(/[\s,;.\-/]+/).filter(Boolean))];
  const invalid = entries.filter((entry) => !/^\d+$/.test(entry) || !isBall(Number(entry)));
  const values = [...new Set(entries.filter((entry) => !invalid.includes(entry)).map(Number))];
  const numbers = values.map((value) => ({ value, drawn: drawn.includes(value) }));
  return {
    numbers,
    invalid,
    allDrawn: numbers.length > 0 && invalid.length === 0 && numbers.every((n) => n.drawn),
  };
}

/** Reads a saved evening; anything unexpected gives null rather than a broken game. */
export function parseEvening(raw: string | null): EveningState | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as EveningState;
    if (!GAMES[data.gameIndex] || data.games.length !== GAMES.length) return null;
    const valid = data.games.every((game, i) => {
      const { tracks, tiers } = GAMES[i]!;
      return (
        game.drawn.every(isBall) &&
        new Set(game.drawn).size === game.drawn.length &&
        Object.entries(game.won).every(
          ([track, count]) =>
            (tracks as readonly string[]).includes(track) &&
            Number.isInteger(count) && count >= 0 && count <= tiers.length,
        )
      );
    });
    return valid ? data : null;
  } catch {
    return null;
  }
}
