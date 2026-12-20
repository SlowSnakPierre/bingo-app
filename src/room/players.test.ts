import { expect, it } from "vitest";
import { arrivals } from "./players";

it("brings the players from one game to the next, with the points they have there", () => {
  const quiz = [{ id: "a", name: "Léa", score: 150 }, { id: "gone", name: "Max", score: 10 }];
  const blindTest = [{ id: "a", name: "Léa B.", score: 3 }, { id: "b", name: "Zoé", score: 2 }];
  expect(arrivals(quiz, blindTest)).toEqual([{ id: "a", name: "Léa B.", score: 150 }, { id: "b", name: "Zoé", score: 0 }]);
});
