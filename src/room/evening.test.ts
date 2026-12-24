import { expect, it } from "vitest";
import * as blindTest from "@/blindtest/engine";
import * as quiz from "@/quiz/engine";
import { pointsByRank, recorded, restored, totals, type Finished } from "./evening";

const player = (name: string, score: number) => ({ id: name.toLowerCase(), name, score });
const over = (...players: ReturnType<typeof player>[]) => ({ phase: "over", players });

it("gives points by rank, the same to those level, and nothing to those who scored nothing", () => {
  const scores = [9, 7, 7, 5, 4, 3, 3, 2, 1, 1, 1, 0];
  const players = scores.map((score, i) => player(`P${i}`, score));
  expect(Object.values(pointsByRank(players))).toEqual([10, 8, 8, 5, 4, 3, 3, 1, 1, 1, 1]);
  expect(pointsByRank(players)).not.toHaveProperty("P11");
});

it("counts a game once, as it reaches its podium", () => {
  const players = [player("Léa", 3), player("Max", 1)];
  const once = recorded([], "blindtest", { phase: "reveal" }, over(...players));
  expect(once).toEqual([{ game: "blindtest", points: { Léa: 10, Max: 8 } }]);
  // « Terminer » again, the screen refreshed, a phone joining on the podium.
  expect(recorded(once, "blindtest", { phase: "over" }, over(...players))).toBe(once);
  expect(recorded(once, "blindtest", { phase: "reveal" }, { phase: "playing", players })).toBe(once);
});

it("counts a game ended early once it reaches its podium, through the engines", () => {
  let state = quiz.newQuiz(), evening: readonly Finished[] = [];
  const order = (action: quiz.HostAction | quiz.PlayerAction) => {
    const next = quiz.reduce(state, action);
    evening = recorded(evening, "quiz", state, next);
    state = next;
  };
  order({ type: "join", id: "a", name: "Léa" });
  order({ type: "finish" });
  expect(evening).toEqual([]);
  const question = { source: "q1", genre: "Noël", text: "?", choices: ["a", "b", "c", "d"], right: 0, note: "" };
  order({ type: "start", questions: [question, { ...question, source: "q2" }], now: 0 });
  order({ type: "answer", id: "a", index: 0, choice: 0, now: 1000 });
  order({ type: "reveal", index: 0 });
  order({ type: "finish" });
  order({ type: "finish" });
  expect(evening).toEqual([{ game: "quiz", points: { Léa: 10 } }]);
});

it("adds up the blind tests and the quizzes by name, whatever the phone or the case", () => {
  let evening = recorded([], "blindtest", blindTest.newBlindTest(), over(player("Léa", 5), player("Max", 2)));
  evening = recorded(evening, "quiz", quiz.newQuiz(), over({ id: "new phone", name: "max", score: 900 }, player("Léa", 300), player("Zoé", 300)));
  expect(totals(evening)).toEqual([{ id: "Léa", name: "Léa", score: 18 }, { id: "Max", name: "Max", score: 18 }, { id: "Zoé", name: "Zoé", score: 8 }]);
});

it("starts again from nothing, and loads a save made before the ranking", () => {
  expect(totals([])).toEqual([]);
  expect(restored(undefined)).toEqual([]);
  const saved: Finished[] = [{ game: "quiz", points: { Léa: 10 } }];
  expect(restored(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
});
