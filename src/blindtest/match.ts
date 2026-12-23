/** Judges an answer typed in a hurry on a phone: spelling mistakes, and titles written as they are heard, count as right. */
import type { Song } from "./engine";

export interface Guess { title: string; artist: string }
export interface Verdict { title: boolean; artist: boolean }

/** « Trois » or « 3 », « seven » or « 7 ». */
const NUMBERS = [
  ["un", "une", "one"], ["deux", "two"], ["trois", "three"], ["quatre", "four"], ["cinq", "five"], ["six"], ["sept", "seven"],
  ["huit", "eight"], ["neuf", "nine"], ["dix", "ten"],
].flatMap((names, i) => names.map((name) => [name, String(i + 1)] as const));
const SAME = new Map<string, string>([...NUMBERS, ["cent", "100"], ["hundred", "100"], ["mille", "1000"], ["thousand", "1000"], ["you", "u"], ["and", "et"]]);

/** Too common to tell anything. */
const EMPTY = new Set("le la les l de du des d the a an et feat ft featuring".split(" "));

function words(text: string): string[] {
  const all = text.toLowerCase().replaceAll("œ", "oe").replaceAll("æ", "ae").normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/&|\+/g, " et ").replace(/(\p{L})\.(?=\p{L}\b)/gu, "$1").split(/[^\p{L}\p{N}]+/u).filter(Boolean)
    .map((word) => SAME.get(word) ?? word);
  const telling = all.filter((word) => !EMPTY.has(word));
  return telling.length > 0 ? telling : all;
}

/** A rough sound, the same for French and English ears: « biliv » and « Believe », « louane » and « Louanne ». */
const SOUNDS: readonly (readonly [RegExp, string])[] = [
  [/ph/g, "f"], [/sch|tch|ch|sh/g, "S"], [/eaux?|aux?|oa|ow\b/g, "o"], [/igh/g, "ai"], [/th/g, "t"], [/oo|ou|w/g, "u"],
  [/ck|qu|q|c(?=[^eiy]|$)/g, "k"], [/gu(?=[eiy])/g, "G"], [/[cçz]/g, "s"], [/g(?=[eiy])/g, "j"], [/x/g, "ks"], [/G/g, "g"],
  [/h/g, ""], [/ee|ea|ie|y/g, "i"], [/[ae]i|ey|et\b|er\b|ez\b/g, "e"],
  [/[ea][nm](?=[^aeiou]|$)/g, "A"], [/(?:ai|ei|i|u)[nm](?=[^aeiou]|$)/g, "I"], [/o[nm](?=[^aeiou]|$)/g, "O"],
  [/(?<=.{2})(?:e?nt|es|e|s|t|d|p)\b/g, ""], [/v/g, "f"], [/(.)\1+/g, "$1"],
];
const sound = (word: string): string => SOUNDS.reduce((text, [from, to]) => text.replace(from, to), word);

/** Smallest number of letters to add, remove, change or swap. */
function distance(a: string, b: string): number {
  let before: number[] = [], last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      let cost = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cost = Math.min(cost, before[j - 2]! + 1);
      row.push(cost);
    }
    [before, last] = [last, row];
  }
  return last[b.length]!;
}

/** Nothing is forgiven in a very short word, where one letter makes another one. */
const near = (a: string, b: string, short: number, share: number): boolean => {
  const length = Math.max(a.length, b.length);
  return distance(a, b) <= (length <= short ? 0 : Math.max(1, Math.floor(length * share)));
};

const alike = (a: readonly string[], b: readonly string[]): boolean =>
  near(a.join(""), b.join(""), 3, 0.25) || near(a.map(sound).join(""), b.map(sound).join(""), 4, 0.2);

/** For a part of the answer or of the name, where chance helps more. */
const same = (a: readonly string[], b: readonly string[]): boolean => {
  const heard = a.map(sound).join("");
  return near(a.join(""), b.join(""), 5, 0.15) || (heard.length >= 4 && heard === b.map(sound).join(""));
};

const size = (list: readonly string[]): number => list.join("").length;

/** Every run of neighbouring words. */
const runs = (list: readonly string[]): string[][] =>
  list.flatMap((_, from) => list.slice(from).map((_word, i) => list.slice(from, from + i + 1)));

/** Part of the name that is enough: « Envole-moi », « Last Christmas I gave you… ». */
const ENOUGH = 0.6;
/** Found in many titles, so not enough alone: « Christmas » is not « Last Christmas ». */
const COMMON = new Set(["christmas", "xmas", "noel", "love", "amour", "santa", "claus", "merry", "joyeux", "happy", "baby"]);
/** Words that may come with the answer: the other box typed in this one. More is a list of guesses. */
const AROUND = 6;

function says(typed: readonly string[], wanted: readonly string[]): boolean {
  if (typed.length === 0 || wanted.length === 0) return false;
  if (alike(typed, wanted)) return true;
  // More than the name was typed: it has to be in there, a short one word for word.
  if (typed.length - wanted.length <= AROUND && runs(typed).some((run) => size(wanted) >= 4 ? same(run, wanted) : run.join("") === wanted.join(""))) return true;
  return runs(wanted).some((run) => size(run) >= Math.max(4, size(wanted) * ENOUGH) && run.some((word) => !COMMON.has(word)) && same(typed, run));
}

/** A name with what is between brackets, without it, and that alone; then each side of a « / ». */
function forms(name: string): string[][] {
  const without = name.replace(/\([^)]*\)/g, " "), within = [...name.matchAll(/\(([^)]*)\)/g)].map((match) => match[1]!);
  return [name, without, ...within, ...name.split(" / ")].map(words).filter((form) => form.length > 0);
}

/** Artists who sing together, or the song and its singer for a film: one of them is enough, and so is a surname. */
function artists(name: string): string[][] {
  const each = name.split(/\s*(?:,|&|\/|\bet\b|\bfeat\.?|\bavec\b)\s*/i).filter((part) => part.length > 2);
  const surnames = each.map(words).filter((one) => one.length > 1 && one.at(-1)!.length >= 4).map((one) => one.slice(-1));
  return [...forms(name), ...each.flatMap(forms), ...surnames];
}

/** The two boxes may be mixed up, or everything typed in one. */
export function judge(guess: Guess, song: Pick<Song, "title" | "artist">): Verdict {
  const typed = [words(guess.title), words(guess.artist)];
  const found = (names: string[][]) => names.some((name) => typed.some((one) => says(one, name)));
  return { title: found(forms(song.title)), artist: song.artist !== null && found(artists(song.artist)) };
}
