/** Rules of the blind test, apart from the network and the screens. */
import { alreadyPlayed, type Item, type Setup } from "@/room/pick";
import { addScore, join, rankOf, ranking, withoutPoints, type Join, type Player } from "@/room/players";

/** `source` is where its sound is: a file of the host, or a Deezer track number. */
export interface Song extends Item {
  artist: string | null;
  title: string;
}

export interface BlindTest extends Setup {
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
}

export type PlayerAction = ({ type: "join" } & Join) | { type: "buzz"; id: string };

export type HostAction =
  | { type: "setup"; setup: Partial<Setup> }
  | { type: "start"; songs: Song[] }
  | { type: "right"; points: number }
  | { type: "wrong" }
  | { type: "reveal" }
  | { type: "next" }
  | { type: "finish" }
  | { type: "score"; id: string; by: number }
  | { type: "remove"; id: string }
  | { type: "lobby" };

export const newBlindTest = (): BlindTest => ({
  players: [], rounds: 15, genres: null, songs: [], heard: [], index: 0, phase: "lobby", queue: [], out: [],
});

export const alreadyHeard = (state: BlindTest): Song["source"][] => alreadyPlayed(state.heard, state.songs, state.index);

/** The next one in the queue answers; when nobody is left, the song goes on. */
const answerNext = (queue: string[]): Pick<BlindTest, "phase" | "queue"> => ({ phase: queue.length > 0 ? "buzzed" : "playing", queue });

export function reduce(state: BlindTest, action: PlayerAction | HostAction): BlindTest {
  switch (action.type) {
    case "join": {
      const joined = join(state.players, action);
      if (!joined) return state;
      const { players, replaced } = joined, change = (id: string) => (id === replaced ? action.id : id);
      return { ...state, players, queue: state.queue.map(change), out: state.out.map(change) };
    }
    case "buzz":
      if ((state.phase !== "playing" && state.phase !== "buzzed") || state.out.includes(action.id) || state.queue.includes(action.id)) return state;
      if (!state.players.some((player) => player.id === action.id)) return state;
      return { ...state, phase: "buzzed", queue: [...state.queue, action.id] };
    case "setup":
      return state.phase === "lobby" ? { ...state, ...action.setup } : state;
    case "start":
      if (action.songs.length === 0) return state;
      return {
        ...state, songs: action.songs, heard: alreadyHeard(state), index: 0, phase: "playing", queue: [], out: [],
        players: withoutPoints(state.players),
      };
    case "right":
      if (state.phase !== "buzzed") return state;
      return { ...state, phase: "reveal", queue: state.queue.slice(0, 1), players: addScore(state.players, state.queue[0]!, action.points) };
    case "wrong":
      if (state.phase !== "buzzed") return state;
      return { ...state, ...answerNext(state.queue.slice(1)), out: [...state.out, state.queue[0]!] };
    case "reveal":
      return state.phase === "playing" ? { ...state, phase: "reveal", queue: [] } : state;
    case "next":
      if (state.phase !== "reveal") return state;
      if (state.index + 1 >= state.songs.length) return { ...state, phase: "over", queue: [], out: [] };
      return { ...state, phase: "playing", index: state.index + 1, queue: [], out: [] };
    case "finish":
      return state.phase === "lobby" ? state : { ...state, phase: "over", queue: [], out: [] };
    case "score":
      return { ...state, players: addScore(state.players, action.id, action.by) };
    case "remove": {
      const players = state.players.filter((player) => player.id !== action.id);
      const queue = state.queue.filter((id) => id !== action.id);
      return state.phase === "buzzed" ? { ...state, players, ...answerNext(queue) } : { ...state, players, queue };
    }
    case "lobby":
      return {
        ...newBlindTest(), rounds: state.rounds, genres: state.genres, heard: alreadyHeard(state),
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
export interface HostView extends Setup {
  phase: BlindTest["phase"];
  players: (Player & { connected: boolean; out: boolean })[];
  queue: string[];
  index: number;
  count: number;
  genre: string | null;
  answer: Pick<Song, "artist" | "title"> | null;
}

/** What a phone receives: never an identifier, nor the answer. */
export interface PlayerView {
  phase: BlindTest["phase"];
  me: {
    name: string; score: number; rank: number; out: boolean;
    /** Place in the queue: 1 answers now, 0 has not pressed. */
    place: number;
  } | null;
  answering: string | null;
}

export const hostView = (state: BlindTest, connected: (id: string) => boolean): HostView => ({
  phase: state.phase,
  rounds: state.rounds,
  genres: state.genres,
  players: ranking(state.players).map((player) => ({ ...player, connected: connected(player.id), out: state.out.includes(player.id) })),
  queue: state.queue,
  index: state.index,
  count: state.songs.length,
  genre: state.songs[state.index]?.genre ?? null,
  answer: state.phase === "reveal" ? { artist: state.songs[state.index]!.artist, title: state.songs[state.index]!.title } : null,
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
    } : null,
    answering: state.players.find((player) => player.id === state.queue[0])?.name ?? null,
  };
}
