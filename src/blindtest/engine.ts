/** Rules of the blind test, apart from the network and the screens. */
import { judge, type Guess } from "./match";
import type { SECONDS } from "./seconds";
import { alreadyPlayed, type Item, type Setup } from "@/room/pick";
import { addScore, join, rankOf, ranking, withoutPoints, type Join, type Player } from "@/room/players";

/** `source` is where its sound is: a file of the host, or a Deezer track number. */
export interface Song extends Item {
  artist: string | null;
  title: string;
}

export interface BlindTestSetup extends Setup { seconds: (typeof SECONDS)[number] }

export interface BlindTest extends BlindTestSetup {
  players: Player[];
  /** In the order they are played. */
  songs: Song[];
  /** Sources already heard in the earlier games of the evening. */
  heard: Song["source"][];
  index: number;
  phase: "lobby" | "playing" | "buzzed" | "reveal" | "over";
  /** Who pressed, in order: the first one answers, the others wait for their turn. */
  queue: string[];
  /** Who has already answered wrong on this song. */
  out: string[];
  /** What was typed for this song, in order. */
  tries: Try[];
}

export interface Try { id: string; text: string; points: number }

const LONGEST = 80;

export type PlayerAction = ({ type: "join" } & Join) | { type: "buzz"; id: string } | ({ type: "guess"; id: string } & Guess);

export type HostAction =
  | { type: "setup"; setup: Partial<BlindTestSetup> }
  | { type: "start"; songs: Song[] }
  /** Out of time, or the host passes. With the name, so that an order that comes late makes nobody else lose their turn. */
  | { type: "pass"; id: string }
  | { type: "reveal" }
  /** An answer of this player was refused, but the host judges it right after all, even once the title is shown. */
  | { type: "accept"; id: string; points: number }
  | { type: "next" }
  | { type: "finish" }
  | { type: "score"; id: string; by: number }
  | { type: "remove"; id: string }
  | { type: "lobby" };

export const newBlindTest = (): BlindTest => ({
  players: [], rounds: 15, genres: null, seconds: 30, songs: [], heard: [], index: 0, phase: "lobby", queue: [], out: [], tries: [],
});

export const alreadyHeard = (state: BlindTest): Song["source"][] => alreadyPlayed(state.heard, state.songs, state.index);

const NEW_SONG = { queue: [], out: [], tries: [] };

/** The next one in the queue answers; when nobody is left, the song goes on. */
const answerNext = (queue: string[]): Pick<BlindTest, "phase" | "queue"> => ({ phase: queue.length > 0 ? "buzzed" : "playing", queue });

export function reduce(state: BlindTest, action: PlayerAction | HostAction): BlindTest {
  switch (action.type) {
    case "join": {
      const joined = join(state.players, action);
      if (!joined) return state;
      const { players, replaced } = joined, change = (id: string) => (id === replaced ? action.id : id);
      return { ...state, players, queue: state.queue.map(change), out: state.out.map(change), tries: state.tries.map((one) => ({ ...one, id: change(one.id) })) };
    }
    case "buzz":
      if ((state.phase !== "playing" && state.phase !== "buzzed") || state.out.includes(action.id) || state.queue.includes(action.id)) return state;
      if (!state.players.some((player) => player.id === action.id)) return state;
      return { ...state, phase: "buzzed", queue: [...state.queue, action.id] };
    case "setup":
      return state.phase === "lobby" ? { ...state, ...action.setup } : state;
    case "start":
      if (action.songs.length === 0 || (state.phase !== "lobby" && state.phase !== "over")) return state;
      return {
        ...state, songs: action.songs, heard: alreadyHeard(state), index: 0, phase: "playing", ...NEW_SONG,
        players: withoutPoints(state.players),
      };
    case "guess": {
      const { id } = action, title = action.title.trim().slice(0, LONGEST), artist = action.artist.trim().slice(0, LONGEST);
      if (state.phase !== "buzzed" || state.queue[0] !== id || !(title || artist)) return state;
      const right = judge({ title, artist }, state.songs[state.index]!), points = Number(right.title) + Number(right.artist);
      const tries = [...state.tries, { id, text: [title, artist].filter(Boolean).join(", "), points }];
      if (points === 0) return { ...state, ...answerNext(state.queue.slice(1)), out: [...state.out, id], tries };
      return { ...state, phase: "reveal", queue: [id], tries, players: addScore(state.players, id, points) };
    }
    case "pass":
      if (state.phase !== "buzzed" || state.queue[0] !== action.id) return state;
      return { ...state, ...answerNext(state.queue.slice(1)), out: [...state.out, action.id] };
    case "reveal":
      return state.phase === "playing" ? { ...state, phase: "reveal", queue: [] } : state;
    case "accept": {
      // One try per player and song: once wrong, they cannot buzz again.
      const { id } = action, points = Math.min(2, Math.max(1, Math.round(action.points)));
      const refused = state.tries.findIndex((one) => one.id === id && one.points === 0);
      if (!["playing", "buzzed", "reveal"].includes(state.phase) || refused < 0 || !state.players.some((player) => player.id === id)) return state;
      const tries = state.tries.with(refused, { ...state.tries[refused]!, points }), players = addScore(state.players, id, points);
      if (state.phase === "reveal") return { ...state, tries, players };
      return { ...state, phase: "reveal", queue: [id], out: state.out.filter((one) => one !== id), tries, players };
    }
    case "next":
      if (state.phase !== "reveal") return state;
      if (state.index + 1 >= state.songs.length) return { ...state, phase: "over", ...NEW_SONG };
      return { ...state, phase: "playing", index: state.index + 1, ...NEW_SONG };
    case "finish":
      return state.phase === "lobby" ? state : { ...state, phase: "over", ...NEW_SONG };
    case "score":
      return { ...state, players: addScore(state.players, action.id, action.by) };
    case "remove": {
      const players = state.players.filter((player) => player.id !== action.id);
      const queue = state.queue.filter((id) => id !== action.id);
      return state.phase === "buzzed" ? { ...state, players, ...answerNext(queue) } : { ...state, players, queue };
    }
    case "lobby":
      return {
        ...newBlindTest(), rounds: state.rounds, genres: state.genres, seconds: state.seconds, heard: alreadyHeard(state),
        players: withoutPoints(state.players),
      };
  }
}

/** « Artiste - Titre.mp3 », the usual way of naming songs; a track number and notes such as « (Official Video) » are left out. */
export function parseSong(file: string): { artist: string | null; title: string } {
  const name = file.replace(/\.[^.]+$/, "").replaceAll("_", " ")
    .replace(/[([][^)\]]*(official|officiel|lyrics|paroles|clip|audio|video|vidéo|remaster)[^)\]]*[)\]]/gi, "")
    .replace(/^\d{1,3}(\.| -)\s+/, "").replace(/\s+/g, " ").trim();
  const [artist, ...title] = name.split(" - ");
  return title.length === 0 ? { artist: null, title: name } : { artist: artist!.trim(), title: title.join(" - ").trim() };
}

/** What the big screen receives. The answer is only there once it is revealed: the room sees this screen. */
export interface HostView extends BlindTestSetup {
  phase: BlindTest["phase"];
  players: (Player & { connected: boolean; out: boolean })[];
  queue: string[];
  index: number;
  count: number;
  genre: string | null;
  answer: Pick<Song, "artist" | "title"> | null;
  tries: { id: string; name: string; text: string; points: number }[];
}

/** What a phone receives: never an identifier, nor the answer. */
export interface PlayerView {
  phase: BlindTest["phase"];
  me: {
    name: string; score: number; rank: number; out: boolean;
    /** Place in the queue: 1 answers now, 0 has not pressed. */
    place: number;
    /** Won on this song. */
    points: number;
  } | null;
  answering: string | null;
  /** For a film, the title is that of the film. */
  genre: string | null;
  index: number;
}

export const hostView = (state: BlindTest, connected: (id: string) => boolean): HostView => ({
  phase: state.phase,
  rounds: state.rounds,
  genres: state.genres,
  seconds: state.seconds,
  players: ranking(state.players).map((player) => ({ ...player, connected: connected(player.id), out: state.out.includes(player.id) })),
  queue: state.queue,
  index: state.index,
  count: state.songs.length,
  genre: state.songs[state.index]?.genre ?? null,
  answer: state.phase === "reveal" ? { artist: state.songs[state.index]!.artist, title: state.songs[state.index]!.title } : null,
  tries: state.tries.flatMap(({ id, text, points }) => {
    const name = state.players.find((player) => player.id === id)?.name;
    return name ? [{ id, name, text, points }] : [];
  }),
});

export function playerView(state: BlindTest, id: string): PlayerView {
  const me = state.players.find((player) => player.id === id);
  return {
    phase: state.phase,
    me: me ? {
      name: me.name,
      score: me.score,
      rank: rankOf(me, state.players),
      out: state.out.includes(id),
      place: state.queue.indexOf(id) + 1,
      points: state.tries.find((one) => one.id === id)?.points ?? 0,
    } : null,
    answering: state.players.find((player) => player.id === state.queue[0])?.name ?? null,
    genre: state.songs[state.index]?.genre ?? null,
    index: state.index,
  };
}
