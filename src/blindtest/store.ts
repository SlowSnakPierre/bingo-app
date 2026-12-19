import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { newBlindTest, reduce, type BlindTest, type HostAction, type PlayerAction } from "./engine";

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
const shared = globalThis as typeof globalThis & { blindTest?: Store };
export const store = (shared.blindTest ??= { state: load(), listeners: new Set(), pages: new Map() });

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

export function songFiles(): string[] {
  try {
    return readdirSync(FOLDER).filter((file) => /\.(mp3|m4a|aac|ogg|opus|flac|wav)$/i.test(file));
  } catch {
    return [];
  }
}

export const songPath = (file: string): string => join(FOLDER, file);
