/** Rules of the blind test, apart from the network and the screens. */

export interface Player { id: string; name: string; score: number }

export interface Song {
  genre: string;
  artist: string | null;
  title: string;
  /** Where its sound is: a file of the host, or a Deezer track number. */
  source: string | number;
}

export interface Setup {
  rounds: number;
  /** Genres chosen by the host, or null for all of them. */
  genres: string[] | null;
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

export type PlayerAction =
  /** `away`: players whose phone is gone, whose name and points can be taken back from another one. */
  | { type: "join"; id: string; name: string; away?: readonly string[] }
  | { type: "buzz"; id: string };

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

export const NAME_LENGTH = 22;
export const ROUNDS = [5, 10, 15, 20, 30, 40] as const;
const MAX_PLAYERS = 80;

export const newBlindTest = (): BlindTest => ({
  players: [], rounds: 15, genres: null, songs: [], heard: [], index: 0, phase: "lobby", queue: [], out: [],
});

/** Songs not to play again, the current game included. */
export const alreadyHeard = (state: BlindTest): Song["source"][] =>
  [...new Set([...state.heard, ...state.songs.slice(0, state.index + 1).map((song) => song.source)])];

export const cleanName = (name: string): string => name.replace(/\s+/g, " ").trim().slice(0, NAME_LENGTH);

const sameName = (a: string, b: string) => a.localeCompare(b, "fr", { sensitivity: "base" }) === 0;

/** The next one in the queue answers; when nobody is left, the song goes on. */
const answerNext = (queue: string[]): Pick<BlindTest, "phase" | "queue"> => ({ phase: queue.length > 0 ? "buzzed" : "playing", queue });

export function reduce(state: BlindTest, action: PlayerAction | HostAction): BlindTest {
  const addScore = (id: string, by: number) =>
    state.players.map((player) => (player.id === id ? { ...player, score: Math.max(0, player.score + by) } : player));

  switch (action.type) {
    case "join": {
      const name = cleanName(action.name);
      const namesake = state.players.find((player) => player.id !== action.id && sameName(player.name, name));
      if (!name || (namesake && !action.away?.includes(namesake.id))) return state;
      if (namesake) {
        const change = (id: string) => (id === namesake.id ? action.id : id);
        return {
          ...state,
          players: state.players.filter((player) => player.id !== action.id).map((player) => (player === namesake ? { ...player, id: action.id, name } : player)),
          queue: state.queue.map(change),
          out: state.out.map(change),
        };
      }
      if (state.players.some((player) => player.id === action.id)) {
        return { ...state, players: state.players.map((player) => (player.id === action.id ? { ...player, name } : player)) };
      }
      if (state.players.length >= MAX_PLAYERS) return state;
      return { ...state, players: [...state.players, { id: action.id, name, score: 0 }] };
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
        players: state.players.map((player) => ({ ...player, score: 0 })),
      };
    case "right":
      if (state.phase !== "buzzed") return state;
      return { ...state, phase: "reveal", queue: state.queue.slice(0, 1), players: addScore(state.queue[0]!, action.points) };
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
      return { ...state, players: addScore(action.id, action.by) };
    case "remove": {
      const players = state.players.filter((player) => player.id !== action.id);
      const queue = state.queue.filter((id) => id !== action.id);
      return state.phase === "buzzed" ? { ...state, players, ...answerNext(queue) } : { ...state, players, queue };
    }
    case "lobby":
      return {
        ...newBlindTest(), rounds: state.rounds, genres: state.genres, heard: alreadyHeard(state),
        players: state.players.map((player) => ({ ...player, score: 0 })),
      };
  }
}

/** Songs of a game: as many of each chosen genre as possible, those not heard yet first. */
export function pickSongs(library: readonly Song[], { rounds, genres }: Setup, heard: readonly Song["source"][], shuffle: <T>(items: readonly T[]) => T[]): Song[] {
  const piles = shuffle([...new Set(library.map((song) => song.genre))].filter((genre) => genres?.includes(genre) ?? true))
    .map((genre) => shuffle(library.filter((song) => song.genre === genre))
      .sort((a, b) => Number(heard.includes(a.source)) - Number(heard.includes(b.source))));
  const picked: Song[] = [];
  for (let depth = 0; picked.length < rounds && piles.some((pile) => pile.length > depth); depth++) {
    picked.push(...piles.flatMap((pile) => pile.slice(depth, depth + 1)).slice(0, rounds - picked.length));
  }
  return shuffle(picked);
}

/** « Artiste - Titre.mp3 », the usual way of naming songs; a track number and notes such as « (Official Video) » are left out. */
export function parseSong(file: string): { artist: string | null; title: string } {
  const name = file.replace(/\.[^.]+$/, "").replaceAll("_", " ")
    .replace(/[([][^)\]]*(official|officiel|lyrics|paroles|clip|audio|video|vidéo|remaster)[^)\]]*[)\]]/gi, "")
    .replace(/^\d{1,3}(\.| -)\s+/, "").replace(/\s+/g, " ").trim();
  const [artist, ...title] = name.split(" - ");
  return title.length === 0 ? { artist: null, title: name } : { artist: artist!.trim(), title: title.join(" - ").trim() };
}

/** Best first; those level keep the order in which they came. */
export const ranking = (players: readonly Player[]): Player[] => players.toSorted((a, b) => b.score - a.score);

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
      rank: 1 + state.players.filter((player) => player.score > me.score).length,
      out: state.out.includes(id),
      place: state.queue.indexOf(id) + 1,
    } : null,
    answering: state.players.find((player) => player.id === state.queue[0])?.name ?? null,
  };
}
