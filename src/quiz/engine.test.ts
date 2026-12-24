import { describe, expect, it } from "vitest";
import { hostView, newQuiz, playerView, reduce, type HostAction, type PlayerAction, type Question, type Quiz } from "./engine";

const question = (text: string): Question => ({ genre: "Histoire", source: text, text, choices: ["w", "x", "y", "z"], right: 2, note: `Note ${text}` });
const play = (...actions: (PlayerAction | HostAction)[]): Quiz => actions.reduce(reduce, newQuiz());
const join = (id: string, name = id): PlayerAction => ({ type: "join", id, name });
const answer = (id: string, choice: number, now: number, index = 0): PlayerAction => ({ type: "answer", id, choice, now, index });
const start: HostAction = { type: "start", questions: [question("Un"), question("Deux")], now: 1000 };
const reveal: HostAction = { type: "reveal", index: 0 };

describe("answers", () => {
  it("count once, the first one", () => {
    expect(play(join("a"), start, answer("a", 2, 2000), answer("a", 1, 3000)).answers).toEqual({ a: { choice: 2, after: 1000 } });
  });

  it("are refused when late, from a stranger, or for another question", () => {
    expect(play(join("a"), start, answer("a", 2, 22_000), answer("x", 2, 2000), answer("a", 2, 2000, 1), answer("a", 7, 2000)).answers).toEqual({});
  });

  it("score more when fast, and nothing when wrong", () => {
    const state = play(join("a"), join("b"), join("c"), start, answer("a", 2, 1000), answer("b", 2, 11_000), answer("c", 0, 1000), reveal);
    expect(state.players.map((player) => player.score)).toEqual([150, 125, 0]);
  });

  it("have all their time after the reading of the question", () => {
    const read: HostAction = { type: "start", questions: [{ ...question("Un"), voice: { file: "x", length: 9000 } }, question("Deux")], now: 1000 };
    const state = play(join("a"), join("b"), join("c"), read, answer("a", 2, 5000), answer("a", 2, 10_000), answer("b", 2, 20_000), answer("c", 2, 31_000));
    expect(state.answers.a).toEqual({ choice: 2, after: 0 });
    expect(hostView(state, () => true, 1000).left).toBe(29_000);
    expect(playerView(state, "a", 4000).reading).toBe(6000);
    expect(reduce(state, reveal).players.map((player) => player.score)).toEqual([150, 125, 0]);
  });

  it("open at once when the reading is skipped, with all their time", () => {
    const read: HostAction = { type: "start", questions: [{ ...question("Un"), voice: { file: "x", length: 9000 } }, question("Deux")], now: 1000 };
    const asking = play(join("a"), read), listened = reduce(asking, { type: "listen", index: 0, now: 4000 });
    expect(listened.since).toBe(-5000);
    expect(hostView(listened, () => true, 4000)).toMatchObject({ left: 20_000, since: -5000 });
    expect(playerView(listened, "a", 4000).reading).toBe(0);
    expect(reduce(listened, answer("a", 2, 4000)).answers.a).toEqual({ choice: 2, after: 0 });
    expect(reduce(listened, { type: "listen", index: 0, now: 6000 })).toBe(listened);
    expect(reduce(asking, { type: "listen", index: 1, now: 4000 })).toBe(asking);
    expect(reduce(asking, { type: "listen", index: 0, now: 12_000 })).toBe(asking);
  });

  it("count double on the last question, and tell who was fastest", () => {
    const state = play(join("a", "Mamie"), join("b", "Léo"), start, reveal, { type: "next", now: 5000 }, answer("a", 2, 6400, 1), answer("b", 2, 5800, 1));
    expect(hostView(state, () => true, 5000).last).toBe(true);
    expect(playerView(state, "a", 5000).last).toBe(true);
    const shown = reduce(state, { type: "reveal", index: 1 });
    expect(shown.gains).toEqual({ a: 2 * 147, b: 2 * 148 });
    expect(hostView(shown, () => true, 7000).solution?.fastest).toEqual({ name: "Léo", seconds: 0.8 });
  });

  it("count the reading from when Santa really starts, not later than a few seconds", () => {
    const read: HostAction = { type: "start", questions: [{ ...question("Un"), voice: { file: "x", length: 9000 } }, question("Deux")], now: 1000 };
    const spoken = play(join("a"), read, { type: "speaking", index: 0, now: 1400 });
    expect(hostView(spoken, () => true, 1400).left).toBe(29_000);
    expect(play(join("a"), read, { type: "speaking", index: 0, now: 9000 }).since).toBe(1000);
    expect(play(join("a"), read, { type: "speaking", index: 1, now: 1400 }).since).toBe(1000);
  });

  it("change no score before the answer is shown, nor twice", () => {
    const state = play(join("a"), start, answer("a", 2, 1000));
    expect(state.players[0]!.score).toBe(0);
    expect([reveal, reveal].reduce(reduce, state).players[0]!.score).toBe(150);
  });
});

describe("game", () => {
  it("ignores an order to show the answer that comes after the next question", () => {
    expect(play(join("a"), start, reveal, { type: "next", now: 5000 }, reveal)).toMatchObject({ phase: "question", index: 1 });
  });

  it("ends after the last question, and remembers what was asked", () => {
    const over = play(join("a"), start, reveal, { type: "next", now: 5000 }, { type: "reveal", index: 1 }, { type: "next", now: 9000 });
    expect(over.phase).toBe("over");
    expect(reduce(over, { type: "lobby" })).toMatchObject({ phase: "lobby", asked: ["Un", "Deux"] });
  });

  it("keeps answer and points of a player who comes back from another phone", () => {
    const state = play(join("a", "Léa"), start, answer("a", 2, 1000), { type: "join", id: "b", name: "Léa", away: ["a"] }, reveal);
    expect(state.players).toEqual([{ id: "b", name: "Léa", score: 150 }]);
  });
});

describe("views", () => {
  it("never give the answer away before it is shown", () => {
    const asking = play(join("a"), start, answer("a", 2, 1000)), shown = reduce(asking, reveal);
    const host = hostView(asking, () => true, 6000);
    expect(host).toMatchObject({ solution: null, left: 15_000 });
    expect(JSON.stringify(host)).not.toContain("Note");
    expect(playerView(asking, "a").right).toBeNull();
    expect(hostView(shown, () => true, 6000).solution).toEqual({ right: 2, note: "Note Un", tally: [0, 0, 1, 0], fastest: { name: "a", seconds: 0 }, verdict: null, onFire: null });
    expect(playerView(shown, "a")).toMatchObject({ right: 2, me: { choice: 2, gain: 150 } });
  });
});

describe("streaks", () => {
  const long: HostAction = { type: "start", questions: [question("Un"), question("Deux"), question("Trois"), question("Quatre")], now: 1000 };
  const round = (index: number, ...answers: [string, number][]): (PlayerAction | HostAction)[] => [
    ...(index > 0 ? [{ type: "next", now: 1000 } as HostAction] : []),
    ...answers.map(([id, choice]) => answer(id, choice, 1500, index)), { type: "reveal", index },
  ];

  it("count the right answers in a row, and start again after a wrong one or none", () => {
    const state = play(join("a"), join("b"), join("c"), long, ...round(0, ["a", 2], ["b", 2], ["c", 2]), ...round(1, ["a", 2], ["b", 0]));
    expect(state.streaks).toEqual({ a: 2 });
    expect(hostView(state, () => true, 0).players.map((player) => [player.id, player.streak])).toEqual([["a", 2], ["b", 0], ["c", 0]]);
    expect(playerView(state, "a").me!.streak).toBe(2);
  });

  it("set a player on fire from 3 in a row, the longest only, two names at most", () => {
    const two = play(join("a", "Léa"), join("b", "Tom"), join("c", "Max"), long, ...round(0, ["a", 2], ["b", 2], ["c", 2]), ...round(1, ["a", 2], ["b", 2], ["c", 2]));
    expect(hostView(two, () => true, 0).solution!.onFire).toBeNull();
    const third = play(join("a", "Léa"), join("b", "Tom"), join("c", "Max"), long,
      ...round(0, ["a", 2], ["b", 2], ["c", 2]), ...round(1, ["a", 2], ["b", 2], ["c", 2]), ...round(2, ["a", 2], ["b", 2], ["c", 2]));
    expect(hostView(third, () => true, 0).solution!.onFire).toEqual({ names: ["Léa", "Tom"], more: 1, streak: 3 });
    const fourth = reduce(reduce(reduce(third, { type: "next", now: 1000 }), answer("b", 2, 1500, 3)), { type: "reveal", index: 3 });
    expect(hostView(fourth, () => true, 0).solution!.onFire).toEqual({ names: ["Tom"], more: 0, streak: 4 });
  });

  it("start again at a new game, and follow a player who changes phone", () => {
    const state = play(join("a", "Léa"), long, ...round(0, ["a", 2]), { type: "join", id: "b", name: "Léa", away: ["a"] });
    expect(state.streaks).toEqual({ b: 1 });
    expect(reduce(reduce(state, { type: "finish" }), long).streaks).toEqual({});
    expect(reduce(state, { type: "remove", id: "b" }).streaks).toEqual({});
  });
});

describe("verdict", () => {
  const verdict = (...actions: (PlayerAction | HostAction)[]) => hostView(play(join("a"), join("b"), join("c"), start, ...actions, reveal), () => true, 0).solution!.verdict;

  it("says when everybody who answered found it, at least two of them", () => {
    expect(verdict(answer("a", 2, 1500), answer("b", 2, 1500))).toBe("all");
    expect(verdict(answer("a", 2, 1500))).toBeNull();
    expect(verdict(answer("a", 2, 1500), answer("b", 1, 1500))).toBeNull();
  });

  it("says when nobody found it", () => {
    expect(verdict(answer("a", 1, 1500), answer("b", 0, 1500))).toBe("none");
    expect(verdict()).toBe("none");
  });

  it("is never there before the answer", () => {
    expect(hostView(play(join("a"), start, answer("a", 2, 1500)), () => true, 0).solution).toBeNull();
  });
});

describe("summary", () => {
  it("tells each phone its right answers and quickest one, once the game is over only", () => {
    const state = play(join("a"), join("b"), start, answer("a", 2, 2400), answer("b", 1, 1500), reveal,
      { type: "next", now: 5000 }, answer("a", 2, 5800, 1), { type: "reveal", index: 1 });
    expect(playerView(state, "a").me!.summary).toBeNull();
    const over = reduce(state, { type: "next", now: 9000 });
    expect(playerView(over, "a").me!.summary).toEqual({ right: 2, of: 2, fastest: 0.8 });
    expect(playerView(over, "b").me!.summary).toEqual({ right: 0, of: 2, fastest: null });
    expect(JSON.stringify(playerView(over, "b"))).not.toContain("0.8");
  });

  it("counts only the questions whose answer was shown, when the game is ended early", () => {
    const over = play(join("a"), start, answer("a", 2, 2000), reveal, { type: "next", now: 5000 }, { type: "finish" });
    expect(playerView(over, "a").me!.summary).toEqual({ right: 1, of: 1, fastest: 1 });
  });
});
