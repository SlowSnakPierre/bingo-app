import { shuffled } from "@/audio/shuffled";
import type { Question } from "./engine";
import QUESTIONS from "./questions.json";

/** Written as [question, right answer, three wrong ones, note]. The right answer moves at each game. */
export const library = (): Question[] => Object.entries(QUESTIONS).flatMap(([genre, questions]) => questions.map((line) => {
  const [text, answer, ...rest] = line as [string, string, string, string, string, string];
  const note = rest.pop()!, choices = shuffled([answer, ...rest]);
  return { genre, source: text, text, choices, right: choices.indexOf(answer), note };
}));
