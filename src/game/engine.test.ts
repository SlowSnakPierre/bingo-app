import { describe, expect, it } from "vitest";
import {
  BALL_COUNT, checkNumbers, currentGame, currentTier, isGameOver, newEvening, parseEvening, pickBall,
  reduce, remainingBalls, secureRandomInt, type Action, type EveningState,
} from "./engine";

const play = (...actions: Action[]): EveningState => actions.reduce(reduce, newEvening());
const draw = (ball: number): Action => ({ type: "draw", ball });

describe("draw", () => {
  it("brings out the 90 balls, each once, then nothing", () => {
    let state = newEvening();
    for (let i = 0; i < BALL_COUNT; i++) {
      state = reduce(state, draw(pickBall(currentGame(state).drawn)!));
    }
    const { drawn } = currentGame(state);
    expect([...drawn].sort((a, b) => a - b)).toEqual(remainingBalls([]));
    expect(pickBall(drawn)).toBeNull();
  });

  it("can reach the first and the last remaining ball", () => {
    expect(pickBall([1], () => 0)).toBe(2);
    expect(pickBall([90], (max) => max - 1)).toBe(89);
  });

  it("refuses a ball already drawn or out of range", () => {
    expect(currentGame(play(draw(5), draw(5), draw(0), draw(91))).drawn).toEqual([5]);
  });

  it("is uniform", () => {
    const counts = Array<number>(90).fill(0);
    for (let i = 0; i < 90_000; i++) counts[secureRandomInt(90)]!++;
    // 1000 expected, standard deviation about 31: 250 is eight of them.
    for (const count of counts) expect(Math.abs(count - 1000)).toBeLessThan(250);
  });

  it("cancels the last draw only", () => {
    expect(currentGame(play(draw(5), draw(8), { type: "undoDraw" })).drawn).toEqual([5]);
    expect(currentGame(play({ type: "undoDraw" })).drawn).toEqual([]);
  });
});

describe("wins", () => {
  it("moves each track forward on its own", () => {
    const state = play({ type: "win", track: "adults" });
    expect(currentTier(state, "adults")).toBe("twoLines");
    expect(currentTier(state, "children")).toBe("line");
  });

  it("stops after the full card and can be undone", () => {
    const win: Action = { type: "win", track: "adults" };
    const state = play(win, win, win, win);
    expect(currentTier(state, "adults")).toBeNull();
    expect(currentTier(reduce(state, { type: "undoWin", track: "adults" }), "adults")).toBe("fullCard");
  });

  it("ignores a track that does not play this game", () => {
    expect(play({ type: "win", track: "everyone" })).toEqual(newEvening());
  });
});

describe("games", () => {
  it("is over once every group has its full card", () => {
    const wins = (track: "adults" | "children"): Action[] => Array.from({ length: 3 }, () => ({ type: "win", track }));
    expect(isGameOver(play(...wins("adults")))).toBe(false);
    expect(isGameOver(play(...wins("adults"), ...wins("children")))).toBe(true);
  });

  it("keeps the games apart", () => {
    const state = play(draw(5), { type: "selectGame", index: 1 }, draw(7), { type: "restartGame" });
    expect(currentGame(state).drawn).toEqual([]);
    expect(currentGame(reduce(state, { type: "selectGame", index: 0 })).drawn).toEqual([5]);
    expect(reduce(state, { type: "selectGame", index: 9 })).toBe(state);
  });
});

describe("checkNumbers", () => {
  it("accepts numbers that were all drawn, whatever the separators", () => {
    const check = checkNumbers("5, 12  33;05", [12, 33, 5, 80]);
    expect(check.allDrawn).toBe(true);
    expect(check.numbers.map((n) => n.value)).toEqual([5, 12, 33]);
  });

  it("points out the missing number", () => {
    const check = checkNumbers("5 6", [5]);
    expect(check.allDrawn).toBe(false);
    expect(check.numbers).toEqual([{ value: 5, drawn: true }, { value: 6, drawn: false }]);
  });

  it("refuses an empty entry and what is not a ball", () => {
    expect(checkNumbers(" ", [5]).allDrawn).toBe(false);
    expect(checkNumbers("5 91 x", [5])).toMatchObject({ allDrawn: false, invalid: ["91", "x"] });
  });
});

describe("parseEvening", () => {
  it("resumes a saved evening", () => {
    const state = play(draw(5), { type: "win", track: "children" }, { type: "selectGame", index: 2 });
    expect(parseEvening(JSON.stringify(state))).toEqual(state);
  });

  it.each([
    null, "", "{", "{}", "null",
    JSON.stringify({ ...newEvening(), gameIndex: 7 }),
    JSON.stringify({ gameIndex: 0, games: [{ drawn: [5, 5], won: {} }, ...newEvening().games.slice(1)] }),
    JSON.stringify({ gameIndex: 0, games: [{ drawn: [91], won: {} }, ...newEvening().games.slice(1)] }),
    JSON.stringify({ gameIndex: 0, games: [{ drawn: [], won: { adults: 4 } }, ...newEvening().games.slice(1)] }),
  ])("refuses %s", (raw) => expect(parseEvening(raw)).toBeNull());
});
