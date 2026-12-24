/** Judges an answer typed in a hurry on a phone: spelling mistakes, and titles written as they are heard, count as right. */
import { CATALOGUE } from "./catalogue";
import type { Song } from "./engine";

export interface Guess { title: string; artist: string }
export interface Verdict { title: boolean; artist: boolean }

/** « Trois » or « 3 », « seven » or « 7 ». */
const NUMBERS = [
  ["un", "une", "one"], ["deux", "two"], ["trois", "three"], ["quatre", "four"], ["cinq", "five"], ["six"], ["sept", "seven"],
  ["huit", "eight"], ["neuf", "nine"], ["dix", "ten"],
].flatMap((names, i) => names.map((name) => [name, i + 1] as const));
/** Every number word, French or English, to write « soixante-dix », « sixty nine » or « deux mille » in figures. */
const COUNTS = new Map<string, number>([...NUMBERS, ...[
  ["onze", "eleven"], ["douze", "twelve"], ["treize", "thirteen"], ["quatorze", "fourteen"], ["quinze", "fifteen"], ["seize", "sixteen"],
  ["seventeen"], ["eighteen"], ["nineteen"],
].flatMap((names, i) => names.map((name) => [name, i + 11] as const)), ...[
  ["vingt", "vingts", "twenty"], ["trente", "thirty"], ["quarante", "forty"], ["cinquante", "fifty"], ["soixante", "sixty"], ["seventy"], ["eighty"], ["ninety"],
].flatMap((names, i) => names.map((name) => [name, (i + 2) * 10] as const)),
["cent", 100], ["cents", 100], ["hundred", 100], ["mille", 1000], ["thousand", 1000]]);

/** The number a word adds to `group`, the part below a thousand read so far, or nothing when it cannot follow: « un deux » stays two numbers. */
function added(group: number, count: number): number | undefined {
  const tens = group % 100;
  if (count === 100) return group < 10 ? (group || 1) * 100 - group : undefined;
  // « Quatre-vingt », the only tens that multiply.
  if (count === 20 && tens === 4) return 76;
  if (count >= 20) return tens === 0 ? count : undefined;
  if (count >= 10) return tens === 0 || tens === 60 || tens === 80 ? count : undefined;
  return tens === 0 || (tens >= 20 && tens % 10 === 0) || (tens === 10 && count >= 7) ? count : undefined;
}

/** Number words in figures, one figure for a number written in several words: « trente et un » is « 31 », « two thousand » « 2000 ». */
function figures(list: readonly string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < list.length;) {
    let thousands = 0, group = 0, read = 0;
    for (;;) {
      const word = list[i + read]!, tens = group % 100;
      // « Vingt et un », « soixante et onze », « hundred and five ».
      const joined = read > 0 && (word === "et" || word === "and") && (tens >= 20 || (tens === 0 && group >= 100)) ? 1 : 0;
      const count = COUNTS.get(list[i + read + joined]!);
      if (count === undefined) break;
      if (count === 1000) {
        if (thousands > 0) break;
        [thousands, group] = [(group || 1) * 1000, 0];
      } else {
        const more = added(group, count);
        if (more === undefined) break;
        group += more;
      }
      read += joined + 1;
    }
    if (read === 0) out.push(list[i++]!);
    else {
      out.push(String(thousands + group));
      i += read;
    }
  }
  return out;
}

/** « 5ème » or « 5e » as « cinquième », in full to forgive its spelling; « Xmas » or « Christmas », « Dr » or « Doctor », « numéro » or « No. ». */
const ORDINALS = ["premier", "deuxieme", "troisieme", "quatrieme", "cinquieme", "sixieme", "septieme", "huitieme", "neuvieme", "dixieme"];
const SAME = new Map<string, string>([["1er", "premier"], ["1ere", "premiere"], ["1re", "premiere"],
  ["you", "u"], ["and", "et"], ["docteur", "doctor"], ["dr", "doctor"], ["xmas", "christmas"], ["number", "no"], ["numero", "no"]]);
const usual = (word: string): string =>
  SAME.get(word) ?? word.replace(/^(\d+)(?:i?eme|e)$/, (ordinal, rank: string) => ORDINALS[Number(rank) - 1] ?? ordinal);

/** Too common to tell anything. */
const EMPTY = new Set("le la les l de du des d au aux the a an et feat ft featuring".split(" "));

/** Every word, without accents, « & » as « et », numbers in figures and ordinals in full. */
function every(text: string): string[] {
  const list = text.toLowerCase().replaceAll("œ", "oe").replaceAll("æ", "ae").normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/&|\+/g, " et ").replace(/(\p{L})\.(?=\p{L}\b)/gu, "$1").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return figures(list).map(usual);
}

function words(text: string): string[] {
  const all = every(text), telling = all.filter((word) => !EMPTY.has(word));
  return telling.length > 0 ? telling : all;
}

/**
 * Small words, but not numbers (« Shrek 2 »), glued to the next one, as some names write them: « Fréro Delavega », « La Zarra » typed « lazarra », « J'en ai marre ».
 * Never to a filler word, which would hide it: « la reine des peut être » is not « lareine despeut être », nor « la reine des je crois » « lareine desje crois ».
 */
function glued(text: string): string[] {
  const list: string[] = [];
  let small = "";
  for (const word of every(text)) {
    if (FILLER.has(word) && !EMPTY.has(word)) {
      // A short one, « je » or « c », is glued to the next word in turn, a longer one stays alone.
      list.push(...[small, ...word.length > 2 ? [word] : []].filter((one) => one !== ""));
      small = word.length > 2 ? "" : word;
    } else if (EMPTY.has(word) || (word.length <= 2 && !/\d/.test(word))) small += word;
    else {
      list.push(small + word);
      small = "";
    }
  }
  // Left over at the end, they stay a word of their own: « Dragon Ball Z » is not « Dragon Ballz », which sounds like « Dragon Ball ».
  return small === "" ? list : [...list, small];
}

/** One way to cut a text into words: `words` or `glued`. */
type Split = (text: string) => string[];

/** A rough sound, the same for French and English ears: « biliv » and « Believe », « louane » and « Louanne ». */
const SOUNDS: readonly (readonly [RegExp, string])[] = [
  [/ph/g, "f"], [/sch|tch|ch|sh/g, "S"], [/eaux?|aux?|oa|ow\b/g, "o"], [/igh/g, "ai"], [/th/g, "t"], [/oo|ou|w/g, "u"],
  [/ck|qu|q|c(?=[^eiy]|$)/g, "k"], [/gu(?=[eiy])/g, "G"], [/[cçz]/g, "s"], [/g(?=[eiy])/g, "j"], [/x/g, "ks"], [/G/g, "g"],
  [/h/g, ""], [/([nm])\1(?=[iy])/g, "$1"], [/ee|ea|ie|y/g, "i"], [/[ae]i|ey|et\b|er\b|ez\b/g, "e"],
  [/[ea][nm](?=[^aeiou]|$)/g, "A"], [/(?:ai|ei|i|u)[nm](?=[^aeiou]|$)/g, "I"], [/o[nm](?=[^aeiou]|$)/g, "O"],
  [/(?<=.{2})(?:e?nt|es|e|s|t|d|p)\b/g, ""], [/v/g, "f"], [/(.)\1+/g, "$1"],
];
const heard = new Map<string, string>();
const sound = (word: string): string => {
  let rough = heard.get(word);
  if (rough === undefined) heard.set(word, rough = SOUNDS.reduce((text, [from, to]) => text.replace(from, to), word));
  return rough;
};

/** Three rows of the table below, kept from one call to the next: it runs thousands of times for one answer. */
let rows = [new Int32Array(64), new Int32Array(64), new Int32Array(64)];

/** Smallest number of letters to add, remove, change or swap; anything above `most` once it is sure to be. */
function distance(a: string, b: string, most = Infinity): number {
  if (rows[0]!.length <= b.length) rows = rows.map(() => new Int32Array(b.length * 2));
  let [before, last, row] = rows as [Int32Array, Int32Array, Int32Array], lowest = 0;
  for (let j = 0; j <= b.length; j++) last[j] = j;
  for (let i = 1; i <= a.length; i++) {
    row[0] = i;
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      let cost = Math.min(last[j]! + 1, row[j - 1]! + 1, last[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cost = Math.min(cost, before[j - 2]! + 1);
      row[j] = cost;
      low = Math.min(low, cost);
    }
    // Every later row costs at least the smaller of the last two, the one before plus a swap.
    if (low > most && lowest > most) return most + 1;
    [before, last, row, lowest] = [last, row, before, low];
  }
  return last[b.length]!;
}

/** Nothing is forgiven in a very short word, where one letter makes another one. */
const near = (a: string, b: string, short: number, share: number): boolean => {
  const length = Math.max(a.length, b.length), allowed = length <= short ? 0 : Math.max(1, Math.floor(length * share));
  return Math.abs(a.length - b.length) <= allowed && distance(a, b, allowed) <= allowed;
};

/** A name as written and as heard. */
interface Spelled { letters: string; sounds: string }
const spell = (name: readonly string[]): Spelled => ({ letters: name.join(""), sounds: name.map(sound).join("") });

/** By sound only from three typed letters: « y » sounds like « Yeah! » but tells nothing. */
const alike = (a: Spelled, b: Spelled): boolean => near(a.letters, b.letters, 3, 0.25) || (a.letters.length >= 3 && near(a.sounds, b.sounds, 4, 0.2));

/** For a part of the answer or of the name, where chance helps more. */
const same = (a: Spelled, b: Spelled): boolean => near(a.letters, b.letters, 5, 0.15) || (a.sounds.length >= 4 && a.sounds === b.sounds);

/** With the same letters, nothing forgiven. */
const written = (a: Spelled, b: Spelled): boolean => a.letters === b.letters;

const size = (list: readonly string[]): number => list.join("").length;

/** Every run of neighbouring words. */
const runs = <T>(list: readonly T[]): T[][] =>
  list.flatMap((_, from) => list.slice(from).map((_word, i) => list.slice(from, from + i + 1)));

/** Part of the name that is enough: « Envole-moi », « Last Christmas I gave you… ». */
const ENOUGH = 0.6;
/** Found in many titles, so not enough alone: « Christmas » is not « Last Christmas ». */
const COMMON = new Set(["christmas", "noel", "love", "amour", "santa", "claus", "merry", "joyeux", "happy", "baby"]);
/** A common word, also with a letter or two glued to it, or one letter alone: « u santa claus » of « Zat You, Santa Claus? » tells nothing. */
const common = (word: string): boolean => (word.length < 2 && !/\d/.test(word)) || [...COMMON].some((one) => word.includes(one) && word.length - one.length <= 2);
/** Words that may come around the answer without being a guess: « la chanson c’est… », « le générique de… », and initials such as « JJ ». */
const FILLER = new Set("c est cest chanson titre song generique it is its by par avec duo crois pense que peut etre euh heu hum je".split(" "));
/** As many as « euh je pense que c'est … ». */
const FILLERS = 6;

/** Short and filler words, left out on both sides: « la musique est bonne » is « Quand la musique est bonne ». */
const plain = (list: readonly string[]): string[] => list.filter((word) => !FILLER.has(word) && word.length > 2);

/**
 * A name to find in the answer; `exact` when it holds several singers, whose spelling mistakes are forgiven in each one's own name only;
 * `aloud` for the name as it is said, which counts whole and as written only: « mister » alone is not « Mr. Vain ».
 */
interface Name { words: string[]; exact: boolean; aloud?: boolean }
const loose = (words: string[]): Name => ({ words, exact: false });

/** The other half of the answer, which may be typed in the same box: its words, its names and every part of them, and the parts to write exactly. */
interface Half { words: Set<string>; names: Spelled[]; parts: Spelled[]; exact: Set<string> }
function half(names: readonly Name[]): Half {
  const kept = (exact: boolean) => names.filter((name) => name.exact === exact).map((name) => plain(name.words)).filter((name) => name.length > 0);
  return {
    words: new Set(names.flatMap((name) => name.words)), names: kept(false).map(spell), parts: kept(false).flatMap(runs).map(spell),
    exact: new Set(kept(true).flatMap(runs).map((run) => run.join(""))),
  };
}

/** What is typed beside the answer: nothing, a few filler words, or the other half of the answer, one name after another. A list of guesses is not. */
function besides(typed: readonly string[], other: Half): boolean {
  const kept = plain(typed);
  if (typed.filter((word) => !kept.includes(word) && !other.words.has(word)).length > FILLERS) return false;
  const one = (from: number, to: number) => {
    const piece = spell(kept.slice(from, to));
    return other.exact.has(piece.letters) || other.names.some((name) => alike(piece, name)) || other.parts.some((part) => same(piece, part));
  };
  // Where the names typed so far may end: « slimane vitaa » beside « avant toi ».
  const ends = [0];
  for (let to = 1; to <= kept.length; to++) if (ends.some((from) => one(from, to))) ends.push(to);
  return ends.at(-1) === kept.length;
}

/** A name of a person: its first word or words alone are not enough, since many people share them. */
const surnamed = (name: readonly string[]): boolean => name.length > 1 && name.at(-1)!.length >= 4;

/** A piece with the short words around it, which may make it another title: « shrek 2 », « dr house », « pump it ». */
function widened(typed: readonly string[], from: number, to: number): readonly string[] {
  const small = (word: string) => word.length <= 2 || EMPTY.has(word) || FILLER.has(word);
  while (from > 0 && small(typed[from - 1]!)) from--;
  while (to < typed.length && small(typed[to]!)) to++;
  return typed.slice(from, to);
}

/** `foreign` tells a piece that is rather the name of another song, or of the artist. */
function says(typed: readonly string[], { words: wanted, exact, aloud = false }: Name, other: Half, person: boolean,
  foreign: (piece: readonly string[]) => boolean, partly = true): boolean {
  if (typed.length === 0 || wanted.length === 0) return false;
  // A number of a name is no spelling mistake, another one is a wrong guess: « 98 luftballons », « mambo number 6 »; a space moved is a slip, « summer2 015 ».
  const numbers = (list: Iterable<string>): string[] => [...list].join(" ").match(/\d+/g) ?? [], [counted, numbered] = [numbers(wanted), numbers(typed)];
  if (counted.length > 0 && numbered.join("") !== counted.join("")
    && numbered.some((number) => !counted.includes(number) && !numbers(other.words).includes(number))) return false;
  // Several singers: « david guetta et akon » is no spelling mistake of « David Guetta & Sia ».
  const meant = spell(wanted), [close, closePart] = exact || aloud ? [written, written] : [alike, same];
  // A filler the name does not have, at either end, is no letter of it: « c'est the » is not « The Best », nor « robin je crois » « Robin des Bois ».
  // Unless the letters are the name's, « a b c », or it is a slip on the name's own word there with nothing else typed, « tarzan by ».
  const own = new Set(runs(wanted).map((run) => run.join(""))), edges = [wanted[0]!, wanted.at(-1)!];
  const hedged = (piece: readonly string[]) => piece.join("") !== meant.letters && [piece[0]!, piece.at(-1)!]
    .some((word, i) => FILLER.has(word) && !own.has(word) && (piece.length < typed.length || distance(word, edges[i]!, 1) > 1));
  // One word more than the name is not a spelling mistake: « candy rock around the clock ».
  if (typed.length <= wanted.length && !hedged(typed) && close(spell(typed), meant) && !foreign(typed)) return true;
  // A good part of the name is enough, but not only common words, and not only the first name.
  const whole = person && surnamed(wanted);
  const parts = !partly || aloud ? [] : runs(wanted).filter((run) => size(run) >= Math.max(4, size(wanted) * ENOUGH) && run.some((word) => !common(word))
    && !(whole && run.at(-1) !== wanted.at(-1))).map((run) => ({ ...spell(run), count: run.length }));
  // The name as forgiving as alone, a short one word for word, or a part of it; a piece with more words only with the same letters.
  const named = (run: readonly string[]) => {
    const piece = spell(run), fits = (name: Spelled, count: number, test: typeof same) =>
      run.length <= count ? test(piece, name) : piece.letters === name.letters;
    return (meant.letters.length >= 4 ? fits(meant, wanted.length, close) : written(piece, meant))
      || parts.some((part) => fits(part, part.count, closePart));
  };
  const before = new Map<number, boolean>(), after = new Map<number, boolean>();
  const aside = (side: Map<number, boolean>, at: number, words: readonly string[]) => side.get(at) ?? side.set(at, besides(words, other)).get(at)!;
  for (let from = 0; from < typed.length; from++) {
    for (let to = from + 1; to <= typed.length; to++) {
      const piece = typed.slice(from, to);
      if (hedged(piece) || !named(piece) || !aside(before, from, typed.slice(0, from)) || !aside(after, to, typed.slice(to)) || foreign(piece)) continue;
      const wide = widened(typed, from, to);
      if (wide.length === piece.length || !foreign(wide)) return true;
    }
  }
  return false;
}

/** One common word, taken from a longer name, tells nothing: « Love » of Darlene Love. */
const telling = ([name, ...parts]: Name[]): Name[] =>
  [name!, ...parts.filter(({ words }) => words.length > 1 || !COMMON.has(words[0]!))];

/** The words said once, when they are only the same three words or more said again: « Let It Snow! Let It Snow! Let It Snow! ». */
function once(name: string[]): string[][] {
  for (let length = 3; length <= name.length / 2; length++) {
    if (name.length % length === 0 && name.every((word, i) => word === name[i % length])) return [name.slice(0, length)];
  }
  return [];
}

/** A name with what is between brackets, without it, and that alone; then each side of a « / ». */
function forms(name: string, split: Split): string[][] {
  const without = name.replace(/\([^)]*\)/g, " "), within = [...name.matchAll(/\(([^)]*)\)/g)].map((match) => match[1]!);
  return [name, without, ...within, ...name.split(" / ")].map(split).filter((form) => form.length > 0).flatMap((form) => [form, ...once(form)]);
}

/**
 * A name as it is said, when it is written otherwise: « Toi + Moi » as « toi plus moi », « Mr. Vain » as « mister vain »,
 * « Monstres et Cie » as « monstres et compagnie », « M. Pokora » as « matt pokora », « Pt. 4 » as « partie 4 » or « part 4 ».
 */
function spoken(name: string, split: Split): string[][] {
  const said = name.replaceAll("+", " plus ").replace(/\bMr\b\.?/g, "Mister").replace(/\bCie\b/g, "Compagnie").replace(/\bM\. /g, "Matt ");
  return [...new Set([said.replace(/\bPt\./g, "Partie"), said.replace(/\bPt\./g, "Part")])].filter((one) => one !== name)
    .map(split).filter((form) => form.length > 0);
}

/** Small words that may stand before a surname: « Maxime Le Forestier », « Zaho de Sagazan », « Gigi D'Agostino ». */
const PARTICLES = new Set(["de", "d", "du", "des", "le", "la", "van", "von", "da", "di", "del"]);

/** The name of a person or a band, not of a song: two to four words, and no small word but « the », « and », an article first or a particle before the last one. */
function person(name: string): boolean {
  const all = every(name).filter((word) => word !== "the" && word !== "et"), article = /^(?:le|la|les)$/.test(all[0] ?? "");
  const named = article ? all.slice(1) : all, before = named.slice(0, -1);
  return named.length >= 2 && named.length <= 4
    && before.every((word, i) => (word.length > 1 && !EMPTY.has(word)) || (!article && i === before.length - 1 && PARTICLES.has(word)));
}

/** A word that starts with a number written in letters, « OneRepublic », with it in figures, as « one republic » is typed: « 1republic ». */
const NUMBERED = new RegExp(`^(${NUMBERS.map(([word]) => word).filter((word) => word.length >= 3).join("|")})(\\p{L}{4,})$`, "u");
const figured = (name: readonly string[]): string[][] => {
  const changed = name.map((word) => word.replace(NUMBERED, (_, number: string, rest: string) => String(COUNTS.get(number)) + rest));
  return changed.some((word, i) => word !== name[i]) ? [changed] : [];
};

/** What stands between the artists of a name. */
const BETWEEN = /(\s*(?:,|&|\/|\bet\b|\bfeat\.?|\bavec\b)\s*)/i;

/**
 * Artists who sing together, or the song and its singer for a film: one of them is enough, and so is the surname of a person.
 * Neighbours stay together too, since a name may hold a comma or a « & »: « Sea, Sex and Sun », « Huey Lewis & The News ».
 */
function artists(name: string, split: Split): Name[] {
  // The pieces at even places, what was between them at odd ones.
  const cut = name.split(BETWEEN), pieces = cut.filter((_, i) => i % 2 === 0);
  const each = pieces.filter((part) => part.length > 2);
  const joined = runs(pieces.map((_, i) => i)).filter((run) => run.length > 1 && run.length < pieces.length)
    .map((run) => cut.slice(2 * run[0]!, 2 * run.at(-1)! + 1).join(""));
  // Two pieces or more that are names, not initials as in « AC/DC » or « Jr. ».
  const several = (one: string) => one.split(BETWEEN).filter((part, i) => i % 2 === 0 && size(every(part)) > 2).length > 1;
  const surnames = each.filter(person).map(split).filter(surnamed).map((one) => loose(one.slice(-1)));
  const all: Name[] = [...[name, ...each, ...joined].flatMap((one) => [...forms(one, split).map((words) => ({ words, exact: several(one) })),
    ...spoken(one, split).map((words) => ({ words, exact: several(one), aloud: true }))]), ...surnames];
  return telling([...all, ...all.flatMap(({ words, exact, aloud }) => figured(words).map((more) => ({ words: more, exact, aloud })))]);
}

const titles = new Map<Split, Spelled[]>();
/** A title without its first small words: « Foule » is « La Foule » too. */
const bare = (name: string[]): string[] => { let i = 0; while (i < name.length - 1 && EMPTY.has(name[i]!)) i++; return name.slice(i); };
/** Every title of the catalogue, also without its article, to know « Jingle Bells » from « Jingle Bell Rock ». */
const known = (split: Split): Spelled[] => titles.get(split) ?? titles.set(split, [...new Set(Object.values(CATALOGUE).flat()
  .flatMap(([, , title]) => [...forms(title, split), ...spoken(title, split), ...forms(bare(every(title.replace(/\([^)]*\)/g, " "))).join(" "), split)]).map((name) => name.join(" ")))].map((name) => spell(name.split(" ")))).get(split)!;

/** How far a piece is from a name, by its letters or by its sound; at most `limit`, the distance to beat. */
function gap(piece: Spelled, name: Spelled, limit: number): number {
  const letters = Math.abs(piece.letters.length - name.letters.length) < limit ? distance(piece.letters, name.letters, limit) : limit;
  const sounds = Math.abs(piece.sounds.length - name.sounds.length) < limit ? distance(piece.sounds, name.sounds, limit) : limit;
  return Math.min(letters, sounds, limit);
}

/** The letters of a run of words said at least twice in a name: « et moi et moi » of « Et moi, et moi, et moi ». */
const again = (letters: string, name: readonly string[]): boolean => runs(name).filter((run) => run.join("") === letters).length > 1;

/**
 * Close to another name and closer to it than to this one; or only heard like this one, but written like the other: « believer » is not « Believe ».
 * Words of its own title said again stay its own.
 */
function elsewhere(piece: readonly string[], own: readonly (readonly string[])[], names: readonly Spelled[]): boolean {
  const typed = spell(piece), mine = own.map(spell);
  if (mine.some((name) => name.letters === typed.letters)) return false;
  const nearest = Math.min(...mine.map((name) => gap(typed, name, Infinity)));
  return names.some((name) => name.letters === typed.letters || (nearest > 0 && alike(typed, name) && gap(typed, name, nearest) < nearest))
    && !own.some((name) => again(typed.letters, name));
}

/** The two boxes may be mixed up, or everything typed in one. */
function verdict(guess: Guess, song: Pick<Song, "title" | "artist">, split: Split, partly = true): Verdict {
  const typed = [split(guess.title), split(guess.artist)];
  const title = telling([...forms(song.title, split).map(loose), ...spoken(song.title, split).map((words) => ({ words, exact: false, aloud: true }))]), artist = song.artist === null ? [] : artists(song.artist, split);
  const [byArtist, byBoth] = [half(artist), half([...title, ...artist])], titled = title.map(({ words }) => words);
  const sung = artist.map(({ words }) => spell(words)), named = titled.map(spell);
  // Nearer another title or the artist's name than this title: « chipmunks » for « The Chipmunk Song » by Alvin and the Chipmunks.
  // Its own title without the article is one of its names too, as in known().
  const mine = [...titled, ...forms(bare(every(song.title.replace(/\([^)]*\)/g, " "))).join(" "), split)];
  const foreign = (piece: readonly string[]) => elsewhere(piece, mine, known(split)) || elsewhere(piece, titled, sung);
  // The title, written or heard, unless it is a name of the artist too: « peppa pig » is the film, not its song « C'est Peppa Pig ».
  const film = (piece: readonly string[]) => {
    const typed = spell(piece);
    return named.some((name) => gap(typed, name, 1) === 0) && !sung.some((name) => name.letters === typed.letters);
  };
  return {
    title: title.some((name) => typed.some((one) => says(one, name, byArtist, false, foreign, partly))),
    // Beside one singer, the others are no list of guesses: « slimane et vitaa ».
    artist: artist.some((name) => typed.some((one) => says(one, name, byBoth, true, film))),
  };
}

/**
 * The answer and the names cut the same way: word by word, with their small words glued, or keeping every word,
 * so that a slip on a small one (« casa del papel », « la belle est la bête ») is forgiven like any typo.
 * The last cut is for the whole title only: it would let a film title pass for a name, and a title cut before its key word.
 */
export function judge(guess: Guess, song: Pick<Song, "title" | "artist">): Verdict {
  const [apart, joined] = [words, glued].map((split) => verdict(guess, song, split)) as [Verdict, Verdict];
  // Every word kept, only the whole title counts: its small words would make « la reine des » a good part of it.
  const whole = verdict(guess, song, every, false);
  return { title: apart.title || joined.title || whole.title, artist: apart.artist || joined.artist };
}
