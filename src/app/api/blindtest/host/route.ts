import { alreadyHeard, type HostOrder } from "@/blindtest/engine";
import { isOnline } from "@/blindtest/deezer";
import { library, readySongs } from "@/blindtest/library";
import { pick } from "@/room/pick";
import { apply, store } from "@/room/store";
import { shuffled } from "@/audio/shuffled";

/** Orders of the host: the server adds the time and the songs. src/proxy.ts keeps the phones out. */
export async function POST(request: Request): Promise<Response> {
  const action = (await request.json()) as HostOrder;
  if (action.type !== "start") {
    apply("blindtest", action.type === "playing" ? { ...action, now: Date.now() } : action);
    return new Response(null, { status: 204 });
  }
  // Without internet, only what is already on this computer can be played.
  const ready = readySongs(), all = library(), game = store.games.blindtest;
  const songs = pick(ready.length < all.length && (await isOnline()) ? all : ready, game, alreadyHeard(game), shuffled);
  if (songs.length === 0) return new Response(null, { status: 503 });
  apply("blindtest", { type: "start", songs });
  return new Response(null, { status: 204 });
}
