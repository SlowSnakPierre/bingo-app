import { describe, expect, it } from "vitest";
import { arrivals, join, losers } from "./players";

it("brings the players from one game to the next, with the points they have there", () => {
  const quiz = [{ id: "a", name: "Léa", score: 150 }, { id: "gone", name: "Max", score: 10 }];
  const blindTest = [{ id: "a", name: "Léa B.", score: 3 }, { id: "b", name: "Zoé", score: 2 }];
  expect(arrivals(quiz, blindTest)).toEqual([{ id: "a", name: "Léa B.", score: 150 }, { id: "b", name: "Zoé", score: 0 }]);
});

it("gives their points back to a player who changed phone in another game", () => {
  const quiz = [{ id: "old", name: "Marie", score: 600 }];
  expect(arrivals(quiz, [{ id: "new", name: "marie", score: 2 }])).toEqual([{ id: "new", name: "marie", score: 600 }]);
  // Back under another name: the points stay theirs, and a namesake gets none.
  expect(arrivals([{ id: "a", name: "Marie", score: 600 }], [{ id: "a", name: "Marie D.", score: 0 }, { id: "b", name: "Marie", score: 0 }]))
    .toEqual([{ id: "a", name: "Marie D.", score: 600 }, { id: "b", name: "Marie", score: 0 }]);
});

it("refuses a name made of spaces only", () => {
  expect(join([], { id: "a", name: "   " })).toBeNull();
  expect(join([], { id: "a", name: "  Léa   B. " })?.players).toEqual([{ id: "a", name: "Léa B.", score: 0 }]);
});

describe("losers", () => {
  const players = (...scores: number[]) => scores.map((score, i) => ({ id: String(i), name: String(i), score }));
  const names = (...scores: number[]) => losers(players(...scores)).last.map((player) => player.name);

  it("are the last three, the very last first", () => expect(names(9, 1, 8, 2, 7, 3)).toEqual(["1", "3", "5"]));
  it("never stand on the podium too, nor level with it", () => {
    expect(names(9, 8, 7, 1)).toEqual(["3"]);
    expect(names(9, 8, 7)).toEqual([]);
    expect(names(9, 0, 0, 0, 0)).toEqual([]);
  });
  it("count those level with them who are not shown", () => expect(losers(players(9, 8, 7, 0, 0, 0, 0, 0)).level).toBe(2));
});
