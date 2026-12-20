import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Question } from "./engine";

/** Santa reading a question and its four choices. */
export interface Voice { file: string; /** Milliseconds. */ length: number }

const FOLDER = join(process.cwd(), "public/questions");
/** An Ogg page counts its samples, always at this rate for Opus. */
const RATE = 48_000;

const hash = (text: string): string => createHash("sha1").update(text).digest("hex");

/** Always the same order for a question, since the voice says « A », « B »… Same rule in tools/quiz_voice.py. */
export const inOrder = (text: string, choices: readonly string[]): string[] =>
  choices.map((choice) => [hash(`${text}|${choice}`), choice] as const).sort(([a], [b]) => (a < b ? -1 : 1)).map(([, choice]) => choice);

/** Changes with the words, so that an old recording is never read over a corrected question. */
export const fileName = (text: string, choices: readonly string[]): string => hash([text, ...choices].join("|")).slice(0, 12);

/** Null when it has not been recorded. */
export function voiceOf({ text, choices }: Pick<Question, "text" | "choices">): Voice | null {
  const file = fileName(text, choices);
  try {
    const sound = readFileSync(join(FOLDER, `${file}.ogg`));
    return { file, length: Math.round((Number(sound.readBigInt64LE(sound.lastIndexOf("OggS") + 6)) / RATE) * 1000) };
  } catch {
    return null;
  }
}
