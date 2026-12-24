import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as blindTest from "@/blindtest/engine";
import * as quiz from "@/quiz/engine";
import { recorded, restored, type Finished } from "./evening";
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
  /** The games finished so far this evening, for its ranking. */
  evening: readonly Finished[];
  listeners: Set<() => void>;
}

const SAVE = join(process.cwd(), ".evening.json");

type Saved = Pick<Store, "active" | "games" | "evening">;

function load(): Saved {
  const fresh = { blindtest: blindTest.newBlindTest(), quiz: quiz.newQuiz() };
  try {
    const saved = JSON.parse(readFileSync(SAVE, "utf8")) as Saved;
    return {
      active: saved.active, games: { blindtest: { ...fresh.blindtest, ...saved.games.blindtest }, quiz: { ...fresh.quiz, ...saved.games.quiz } },
      evening: restored(saved.evening),
    };
  } catch {
    // Unreadable: kept aside rather than written over, so that the points of the evening can still be found.
    if (existsSync(SAVE)) renameSync(SAVE, `${SAVE}.${Date.now()}.broken`);
    return { active: "blindtest", games: fresh, evening: [] };
  }
}

/** Where each player's phone is: its open pages, and when it last gave a sign of life. */
interface Presence { pages: number; seen: number; timer?: ReturnType<typeof setTimeout> }

// Shared by all the routes, which the framework may load separately.
const shared = globalThis as typeof globalThis & { evening?: Store; presence?: Map<string, Presence> };
export const store = (shared.evening ??= { ...load(), listeners: new Set() });
// A server already running when this was added holds a store without it.
(store as Partial<Store>).evening ??= [];
const presence = (shared.presence ??= new Map());

/** Tells every screen; each one stops by itself if it fails. */
function notify(): void {
  for (const listener of store.listeners) listener();
}

function changed(): void {
  // Saved before telling the screens, so that a screen that fails never skips it. The write is synchronous:
  // the answer to a buzzer waits for it whatever the order, and is no fairer for it.
  // Written aside then put in place in one go: a crash in the middle never leaves half a file.
  try {
    writeFileSync(`${SAVE}.new`, JSON.stringify({ active: store.active, games: store.games, evening: store.evening } satisfies Saved));
    renameSync(`${SAVE}.new`, SAVE);
  } catch (error) {
    // The game goes on from memory; the next change tries again.
    console.error("Evening not saved:", error);
  }
  notify();
}

export function apply<Name extends keyof Games>(name: Name, action: Actions[Name]): void {
  const previous = store.games[name], next = REDUCE[name](previous, action);
  if (next === previous) return;
  store.games[name] = next;
  store.evening = recorded(store.evening, name, previous, next);
  changed();
}

/** After the practice run: the games already played stay as they are, they just count no more. */
export function resetEvening(): void {
  if (store.evening.length === 0) return;
  store.evening = [];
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

/** A phone pings every 10 seconds while its page is open: silent longer than this, it is gone. */
const ABSENT_MS = 25_000;

/**
 * Connected: a page open and a recent sign of life. An open page alone is not enough: the server does not
 * notice for minutes that a phone with a dead battery or out of the Wi-Fi has gone.
 */
export function isConnected(id: string): boolean {
  const here = presence.get(id);
  return here !== undefined && here.pages > 0 && Date.now() - here.seen < ABSENT_MS;
}

/** A page of the player opens (1) or closes (-1), or their phone gives a sign of life (0). The screens are told when they come or go. */
function update(id: string, pages: -1 | 0 | 1): void {
  const was = isConnected(id);
  const here: Presence = presence.get(id) ?? { pages: 0, seen: 0 };
  presence.set(id, here);
  here.pages += pages;
  if (pages >= 0) {
    here.seen = Date.now();
    // Told to the screens if nothing comes before then.
    clearTimeout(here.timer);
    // A little after: the timers' clock may lag behind Date.now(), and an early check would change nothing.
    here.timer = setTimeout(notify, ABSENT_MS + 1000);
  }
  if (isConnected(id) !== was) notify();
}

export const seen = (id: string): void => update(id, 0);

const HEARTBEAT = 10_000;

/** Live state for one screen: sends the view again each time it changes. */
export function live(request: Request, player: string | null, view: () => object): Response {
  const encoder = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let last = "";
      // Closed rather than left silent: the page opens it again by itself.
      const fail = () => {
        stop();
        try {
          controller.close();
        } catch {
          // Already closed.
        }
      };
      const write = (text: string) => {
        try {
          controller.enqueue(encoder.encode(text));
        } catch {
          fail();
        }
      };
      const send = () => {
        try {
          const text = JSON.stringify(view());
          if (text === last) return;
          last = text;
          write(`data: ${text}\n\n`);
        } catch (error) {
          console.error("Screen not updated:", error);
          fail();
        }
      };
      // Keeps the connection open while nothing changes, and lets it close once the writes fail.
      const heartbeat = setInterval(() => write(": \n\n"), HEARTBEAT);
      stop = () => {
        stop = () => {};
        clearInterval(heartbeat);
        store.listeners.delete(send);
        if (player !== null) update(player, -1);
      };
      store.listeners.add(send);
      if (player !== null) update(player, 1);
      request.signal.addEventListener("abort", () => stop());
      send();
    },
    cancel: () => stop(),
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
}
