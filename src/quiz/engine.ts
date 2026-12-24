/** Rules of the quiz, apart from the network and the screens. Everybody answers at the same time. */
import { alreadyPlayed, type Item, type Setup } from "@/room/pick";
import type { Voice } from "./voice";
import { addScore, join, rankOf, ranking, withoutPoints, type Join, type Player } from "@/room/players";
import { nextStreaks, ON_FIRE, renamed, without } from "@/room/records";

export interface Question extends Item {
  text: string;
  /** In the order shown. */
  choices: string[];
  /** Place of the right answer among the choices. */
  right: number;
  note: string;
  /** Santa reads it aloud, when it has been recorded; the time to answer starts after that. */
  voice?: Voice | null;
}

export interface QuizSetup extends Setup { seconds: number }

export interface Quiz extends QuizSetup {
  players: Player[];
  questions: Question[];
  /** Questions already asked in the earlier games of the evening. */
  asked: Item["source"][];
  index: number;
  phase: "lobby" | "question" | "reveal" | "over";
  /** When the question appeared, in milliseconds. */
  since: number;
  /** By player: the first answer counts. */
  answers: Record<string, { choice: number; /** Milliseconds since the end of the reading. */ after: number }>;
  /** Points won on the question, once the answer is shown. */
  gains: Record<string, number>;
  /** Right answers in a row, by player, counted when the answer is shown. */
  streaks: Record<string, number>;
  /** By player, over the game: right answers, and the quickest of them in milliseconds after the reading. */
  results: Record<string, Result>;
  /** Questions whose answer has been shown in this game. */
  shown: number;
}

export interface Result { right: number; fastest: number }

export type PlayerAction = ({ type: "join" } & Join) | { type: "answer"; id: string; index: number; choice: number; now: number };

export type HostAction =
  | { type: "setup"; setup: Partial<QuizSetup> }
  | { type: "start"; questions: Question[]; now: number }
  /** Time is up, or everybody has answered; `index` keeps a late order from closing the next question. */
  | { type: "reveal"; index: number }
  | { type: "next"; now: number }
  /** Santa's reading is skipped or could not play: the answers open now, with all their time. */
  | { type: "listen"; index: number; now: number }
  | { type: "speaking"; index: number; now: number }
  | { type: "finish" }
  | { type: "score"; id: string; by: number }
  | { type: "remove"; id: string }
  | { type: "lobby" };

/** What the host sends: the server adds the time, and the questions to start. */
export type HostOrder = Exclude<HostAction, { now: number }> | { type: "start" } | { type: "next" } | { type: "listen"; index: number } | { type: "speaking"; index: number };

export const SECONDS = [10, 20, 30] as const;
export const POINTS = 100;
/** For an immediate answer; nothing is left of it at the end of the time. */
export const SPEED_BONUS = 50;
/** For an answer sent at the last moment, on a slow Wi-Fi. */
export const GRACE = 600;
/** The longest delay before Santa starts reading that moves the time to answer. */
const LATE_START = 3000;
/** For a phone that opens its answers a little before the server, its clock being late. */
const EARLY = 300;

export const newQuiz = (): Quiz => ({
  players: [], rounds: 15, genres: null, seconds: 20, questions: [], asked: [], index: 0, phase: "lobby", since: 0, answers: {}, gains: {},
  streaks: {}, results: {}, shown: 0,
});

export const alreadyAsked = (state: Quiz): Item["source"][] => alreadyPlayed(state.asked, state.questions, state.index);

/** Milliseconds between the question and the end of its time. */
const timeFor = (state: Quiz): number => readingOf(state) + state.seconds * 1000;
const readingOf = (state: Quiz): number => state.questions[state.index]!.voice?.length ?? 0;

/** The last question counts double: those behind still have a chance. */
export const isLast = (state: Pick<Quiz, "index" | "questions">): boolean => state.index === state.questions.length - 1;

const points = (after: number, seconds: number): number =>
  POINTS + Math.round(SPEED_BONUS * Math.max(0, 1 - after / (seconds * 1000)));

const ask = (index: number, now: number): Pick<Quiz, "phase" | "index" | "since" | "answers" | "gains"> =>
  ({ phase: "question", index, since: now, answers: {}, gains: {} });

/** The results of the game once a question is answered. */
function counted(results: Quiz["results"], answers: Quiz["answers"], right: number): Quiz["results"] {
  const found = Object.entries(answers).filter(([, answer]) => answer.choice === right);
  return {
    ...results,
    ...Object.fromEntries(found.map(([id, { after }]) => {
      const before = results[id];
      return [id, { right: (before?.right ?? 0) + 1, fastest: Math.min(before?.fastest ?? Infinity, after) }];
    })),
  };
}

export function reduce(state: Quiz, action: PlayerAction | HostAction): Quiz {
  switch (action.type) {
    case "join": {
      const joined = join(state.players, action);
      if (!joined) return state;
      const { players, replaced } = joined;
      return replaced === null ? { ...state, players }
        : {
          ...state, players, answers: renamed(state.answers, replaced, action.id), gains: renamed(state.gains, replaced, action.id),
          streaks: renamed(state.streaks, replaced, action.id), results: renamed(state.results, replaced, action.id),
        };
    }
    case "answer": {
      if (state.phase !== "question" || action.index !== state.index || state.answers[action.id]) return state;
      const left = state.since + timeFor(state) - action.now, after = Math.max(0, state.seconds * 1000 - left);
      // Nobody answers while Santa reads the question (asked by Thibault), nor after the time.
      if (left < -GRACE || left > state.seconds * 1000 + EARLY) return state;
      if (!state.questions[state.index]!.choices[action.choice] || !state.players.some((player) => player.id === action.id)) return state;
      return { ...state, answers: { ...state.answers, [action.id]: { choice: action.choice, after } } };
    }
    case "setup":
      return state.phase === "lobby" ? { ...state, ...action.setup } : state;
    case "start":
      // A second click, or a start sent twice, does not pick other questions.
      if (action.questions.length === 0 || (state.phase !== "lobby" && state.phase !== "over")) return state;
      return {
        ...state, asked: alreadyAsked(state), questions: action.questions, players: withoutPoints(state.players), ...ask(0, action.now),
        streaks: {}, results: {}, shown: 0,
      };
    case "reveal": {
      if (state.phase !== "question" || action.index !== state.index) return state;
      const { right } = state.questions[state.index]!, times = isLast(state) ? 2 : 1;
      const gains = Object.fromEntries(Object.entries(state.answers)
        .filter(([, { choice }]) => choice === right).map(([id, { after }]) => [id, times * points(after, state.seconds)]));
      return {
        ...state, phase: "reveal", gains, players: state.players.map((player) => ({ ...player, score: player.score + (gains[player.id] ?? 0) })),
        streaks: nextStreaks(state.streaks, new Set(Object.keys(gains))), results: counted(state.results, state.answers, right), shown: state.shown + 1,
      };
    }
    case "next":
      if (state.phase !== "reveal") return state;
      return state.index + 1 >= state.questions.length ? { ...state, phase: "over" } : { ...state, ...ask(state.index + 1, action.now) };
    case "listen": {
      if (state.phase !== "question" || action.index !== state.index) return state;
      const reading = readingOf(state);
      return state.since + reading > action.now ? { ...state, since: action.now - reading } : state;
    }
    case "speaking": {
      // Santa starts a little after the question appears (the voice is fetched): the reading counts from then.
      if (state.phase !== "question" || action.index !== state.index || Object.keys(state.answers).length > 0) return state;
      return action.now > state.since && action.now - state.since <= LATE_START && action.now < state.since + readingOf(state)
        ? { ...state, since: action.now } : state;
    }
    case "finish":
      return state.phase === "lobby" ? state : { ...state, phase: "over" };
    case "score":
      return { ...state, players: addScore(state.players, action.id, action.by) };
    case "remove":
      return {
        ...state, players: state.players.filter((player) => player.id !== action.id),
        answers: without(state.answers, action.id), gains: without(state.gains, action.id),
        streaks: without(state.streaks, action.id), results: without(state.results, action.id),
      };
    case "lobby":
      return {
        ...newQuiz(), rounds: state.rounds, genres: state.genres, seconds: state.seconds, asked: alreadyAsked(state),
        players: withoutPoints(state.players),
      };
  }
}

/** What the big screen receives. The right answer is only there once it is shown: the room sees this screen. */
export interface HostView extends QuizSetup {
  phase: Quiz["phase"];
  /** `streak`: right answers in a row. */
  players: (Player & { connected: boolean; answered: boolean; gain: number; streak: number })[];
  index: number;
  count: number;
  question: Pick<Question, "genre" | "text" | "choices"> & { voice: string | null } | null;
  /** To be fetched in advance. */
  nextVoice: string | null;
  /** Its points count double. */
  last: boolean;
  /** Milliseconds left to answer, more than `seconds` while Santa reads the question. */
  left: number;
  /** When the question appeared, moved when its reading is skipped. */
  since: number;
  solution: {
    right: number;
    note: string;
    /** How many players gave each answer. */
    tally: number[];
    /** The quickest of those who found it, in seconds after the reading. */
    fastest: { name: string; seconds: number } | null;
    /** Everybody who answered found it, at least two of them; or nobody found it. */
    verdict: "all" | "none" | null;
    /** The longest streak, from ON_FIRE: two names at most, and how many more share it. */
    onFire: { names: string[]; more: number; streak: number } | null;
  } | null;
}

function verdictOf(state: Quiz): "all" | "none" | null {
  const answers = Object.keys(state.answers), found = Object.keys(state.gains).length;
  if (found === 0) return state.players.length > 0 ? "none" : null;
  return answers.length >= 2 && found === answers.length ? "all" : null;
}

const SHOWN_ON_FIRE = 2;

function onFireOf(state: Quiz): { names: string[]; more: number; streak: number } | null {
  const streak = Math.max(0, ...Object.values(state.streaks));
  if (streak < ON_FIRE) return null;
  // In the order of the ranking, the best first.
  const names = ranking(state.players).filter((player) => state.streaks[player.id] === streak).map((player) => player.name);
  return names.length === 0 ? null : { names: names.slice(0, SHOWN_ON_FIRE), more: Math.max(0, names.length - SHOWN_ON_FIRE), streak };
}

function fastestOf(state: Quiz, right: number): { name: string; seconds: number } | null {
  const [best] = Object.entries(state.answers).filter(([, answer]) => answer.choice === right).sort(([, a], [, b]) => a.after - b.after);
  const name = best && state.players.find((player) => player.id === best[0])?.name;
  return name ? { name, seconds: best[1].after / 1000 } : null;
}

export function hostView(state: Quiz, connected: (id: string) => boolean, now: number): HostView {
  const question = state.phase === "question" || state.phase === "reveal" ? state.questions[state.index]! : null;
  const answers = Object.values(state.answers);
  return {
    phase: state.phase, rounds: state.rounds, genres: state.genres, seconds: state.seconds,
    players: ranking(state.players).map((player) => ({
      ...player, connected: connected(player.id), answered: player.id in state.answers, gain: state.gains[player.id] ?? 0,
      streak: state.streaks[player.id] ?? 0,
    })),
    index: state.index,
    count: state.questions.length,
    question: question && { genre: question.genre, text: question.text, choices: question.choices, voice: question.voice?.file ?? null },
    nextVoice: question ? state.questions[state.index + 1]?.voice?.file ?? null : null,
    last: question !== null && isLast(state),
    left: state.phase === "question" ? Math.max(0, state.since + timeFor(state) - now) : 0,
    since: state.since,
    solution: question && state.phase === "reveal" ? {
      right: question.right, note: question.note,
      tally: question.choices.map((_, choice) => answers.filter((answer) => answer.choice === choice).length),
      fastest: fastestOf(state, question.right),
      verdict: verdictOf(state),
      onFire: onFireOf(state),
    } : null,
  };
}

/** What a phone receives: the right answer only once the big screen shows it. */
export interface PlayerView {
  phase: Quiz["phase"];
  index: number;
  genre: string | null;
  choices: string[];
  /** Milliseconds before the answers open, while Santa reads the question. */
  reading: number;
  /** Its points count double. */
  last: boolean;
  right: number | null;
  me: {
    name: string; score: number; rank: number; choice: number | null; gain: number;
    /** Right answers in a row. */
    streak: number;
    /** Once the game is over: right answers out of those asked, and the quickest of them in seconds. */
    summary: { right: number; of: number; fastest: number | null } | null;
  } | null;
}

export function playerView(state: Quiz, id: string, now = Date.now()): PlayerView {
  const me = state.players.find((player) => player.id === id);
  const question = state.phase === "question" || state.phase === "reveal" ? state.questions[state.index]! : null;
  return {
    phase: state.phase,
    index: state.index,
    genre: question?.genre ?? null,
    choices: question?.choices ?? [],
    reading: question && state.phase === "question" ? Math.max(0, state.since + readingOf(state) - now) : 0,
    last: question !== null && isLast(state),
    right: question && state.phase === "reveal" ? question.right : null,
    me: me ? {
      name: me.name, score: me.score, rank: rankOf(me, state.players),
      choice: state.answers[id]?.choice ?? null, gain: state.gains[id] ?? 0, streak: state.streaks[id] ?? 0,
      summary: state.phase === "over" ? summaryOf(state, id) : null,
    } : null,
  };
}

function summaryOf(state: Quiz, id: string): NonNullable<PlayerView["me"]>["summary"] {
  const result = state.results[id];
  return { right: result?.right ?? 0, of: state.shown, fastest: result ? result.fastest / 1000 : null };
}
