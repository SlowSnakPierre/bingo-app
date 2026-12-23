import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as blindTest from "@/blindtest/engine";
import * as quiz from "@/quiz/engine";
import { arrivals } from "./players";

interface Games { blindtest: blindTest.BlindTest; quiz: quiz.Quiz }
interface Actions { blindtest: blindTest.PlayerAction | blindTest.HostAction; quiz: quiz.PlayerAction | quiz.HostAction }

const REDUCE: { [Name in keyof Games]: (state: Games[Name], action: Actions[Name]) => Games[Name] } = {
  blindtest: blindTest.reduce, quiz: quiz.reduce,
};

/** The games played on the phones, held by the server of this computer: the screens only show them. */
interface Store {
  /** The one on the big screen, which the phones follow. */
  active: keyof Games;
  games: Games;
  listeners: Set<() => void>;
  /** Open pages of each player. */
  pages: Map<string, number>;
}

const SAVE = join(process.cwd(), ".evening.json");

function load(): Pick<Store, "active" | "games"> {
  const fresh = { blindtest: blindTest.newBlindTest(), quiz: quiz.newQuiz() };
  try {
    const saved = JSON.parse(readFileSync(SAVE, "utf8")) as Pick<Store, "active" | "games">;
    return { active: saved.active, games: { blindtest: { ...fresh.blindtest, ...saved.games.blindtest }, quiz: { ...fresh.quiz, ...saved.games.quiz } } };
  } catch {
    // Unreadable: kept aside rather than written over, so that the points of the evening can still be found.
    if (existsSync(SAVE)) renameSync(SAVE, `${SAVE}.${Date.now()}.broken`);
    return { active: "blindtest", games: fresh };
  }
}

// Shared by all the routes, which the framework may load separately.
const shared = globalThis as typeof globalThis & { evening?: Store };
export const store = (shared.evening ??= { ...load(), listeners: new Set(), pages: new Map() });

function changed(): void {
  for (const listener of store.listeners) listener();
  // After the answer to the phones: a buzzer never waits for the disk.
  // Written aside then put in place in one go: a crash in the middle never leaves half a file.
  writeFileSync(`${SAVE}.new`, JSON.stringify({ active: store.active, games: store.games }));
  renameSync(`${SAVE}.new`, SAVE);
}

export function apply<Name extends keyof Games>(name: Name, action: Actions[Name]): void {
  const next = REDUCE[name](store.games[name], action);
  if (next === store.games[name]) return;
  store.games[name] = next;
  changed();
}

/** The big screen opens a game: the players of the previous one follow, without scanning again. */
export function activate(name: keyof Games): void {
  if (store.active === name) return;
  const { players } = store.games[store.active], game = store.games[name];
  store.active = name;
  Object.assign(store.games, { [name]: { ...game, players: arrivals(game.players, players) } });
  changed();
}

export const isConnected = (id: string): boolean => (store.pages.get(id) ?? 0) > 0;

const HEARTBEAT = 10_000;

/** Live state for one screen: sends the view again each time it changes. */
export function live(request: Request, player: string | null, view: () => object): Response {
  const encoder = new TextEncoder();
  let stop = () => {};
  const count = (by: number) => {
    if (player === null) return;
    store.pages.set(player, (store.pages.get(player) ?? 0) + by);
    for (const listener of store.listeners) listener();
  };
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let last = "";
      const write = (text: string) => {
        try {
          controller.enqueue(encoder.encode(text));
        } catch {
          stop();
        }
      };
      const send = () => {
        const text = JSON.stringify(view());
        if (text === last) return;
        last = text;
        write(`data: ${text}\n\n`);
      };
      // Without it, a phone that left the Wi-Fi would stay counted as present.
      const heartbeat = setInterval(() => write(": \n\n"), HEARTBEAT);
      store.listeners.add(send);
      count(1);
      stop = () => {
        stop = () => {};
        clearInterval(heartbeat);
        store.listeners.delete(send);
        count(-1);
      };
      request.signal.addEventListener("abort", () => stop());
      send();
    },
    cancel: () => stop(),
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
}
