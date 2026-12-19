import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { CATALOGUE } from "./catalogue";
import { downloaded } from "./deezer";
import { newBlindTest, parseSong, reduce, type Song, type BlindTest, type HostAction, type PlayerAction } from "./engine";

/** The game in progress, held by the server of this computer: the phones and the big screen only show it. */
interface Store {
  state: BlindTest;
  listeners: Set<() => void>;
  /** Open pages of each player. */
  pages: Map<string, number>;
}

/** Songs of the host, out of `public`: the phones must not be able to open them. */
const FOLDER = join(process.cwd(), "blindtest");
const SAVE = join(process.cwd(), ".blindtest.json");

function load(): BlindTest {
  try {
    return { ...newBlindTest(), ...(JSON.parse(readFileSync(SAVE, "utf8")) as Partial<BlindTest>) };
  } catch {
    return newBlindTest();
  }
}

// Shared by all the routes, which the framework may load separately.
const shared = globalThis as typeof globalThis & { blindTestGame?: Store };
export const store = (shared.blindTestGame ??= { state: load(), listeners: new Set(), pages: new Map() });

const tellAll = () => { for (const listener of store.listeners) listener(); };

export function apply(action: PlayerAction | HostAction): void {
  const next = reduce(store.state, action);
  if (next === store.state) return;
  store.state = next;
  tellAll();
  // After the answer to the phones: a buzzer never waits for the disk.
  writeFileSync(SAVE, JSON.stringify(next));
}

/** Follows the game until the returned function is called. */
export function follow(player: string | null, listener: () => void): () => void {
  const count = (by: number) => {
    if (player !== null) store.pages.set(player, (store.pages.get(player) ?? 0) + by);
    tellAll();
  };
  store.listeners.add(listener);
  count(1);
  return () => {
    store.listeners.delete(listener);
    count(-1);
  };
}

export const isConnected = (id: string): boolean => (store.pages.get(id) ?? 0) > 0;

/** Songs of the host: those of a subfolder take its name as their genre. */
function ownSongs(): Song[] {
  try {
    return readdirSync(FOLDER, { withFileTypes: true, recursive: true })
      .filter((entry) => entry.isFile() && /\.(mp3|m4a|aac|ogg|opus|flac|wav)$/i.test(entry.name))
      .map((entry) => {
        const path = relative(FOLDER, join(entry.parentPath, entry.name));
        return { ...parseSong(entry.name), genre: path.includes(sep) ? path.split(sep)[0]! : "Mes chansons", source: path };
      });
  } catch {
    return [];
  }
}

const CATALOGUE_SONGS: readonly Song[] = Object.entries(CATALOGUE)
  .flatMap(([genre, songs]) => songs.map(([source, artist, title]) => ({ genre, artist, title, source })));

export const library = (): Song[] => [...CATALOGUE_SONGS, ...ownSongs()];

/** Songs that need no internet. */
export function readySongs(): Song[] {
  const ready = downloaded();
  return library().filter(({ source }) => typeof source === "string" || ready.has(source));
}

export const songPath = (file: string): string => join(FOLDER, file);
