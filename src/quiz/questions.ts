import type { Question } from "./engine";
import QUESTIONS from "./questions.json";
import { inOrder } from "./voice";

/** A question mark or a colon never starts a line alone, nor a word inside « ». */
export const typeset = (text: string): string => text.replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

/** Written as [question, right answer, three wrong ones, note]. */
export const library = (): Question[] => Object.entries(QUESTIONS).flatMap(([genre, questions]) => questions.map((line) => {
  const [text, answer, ...rest] = line as [string, string, string, string, string, string];
  const note = rest.pop()!, choices = inOrder(text, [answer, ...rest]);
  return { genre, source: text, text, choices, right: choices.indexOf(answer), note };
}));
