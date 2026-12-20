import { expect, it } from "vitest";
import { library } from "./questions";
import questions from "./questions.json";

const all = Object.values(questions).flat();

it("has at least 1600 questions, each asked once", () => {
  expect(all.length).toBeGreaterThanOrEqual(1600);
  expect(new Set(all.map(([text]) => text)).size).toBe(all.length);
});

it("gives each question four different answers and a note", () => {
  const broken = all.filter((line) => line.length !== 6 || line.some((part) => !part.trim()) || new Set(line.slice(1, 5)).size !== 4);
  expect(broken).toEqual([]);
});

it("puts the right answer everywhere as often", () => {
  const places = [0, 0, 0, 0];
  for (const { right } of library()) places[right]!++;
  for (const count of places) expect(count / all.length).toBeCloseTo(0.25, 1);
});
