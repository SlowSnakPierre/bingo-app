import { alreadyHeard, type HostAction } from "@/blindtest/engine";
import { isOnline } from "@/blindtest/deezer";
import { library, readySongs } from "@/blindtest/library";
import { pick } from "@/room/pick";
import { apply, store } from "@/room/store";
import { shuffled } from "@/audio/shuffled";

/** Orders of the host. src/proxy.ts keeps the phones out. */
export async function POST(request: Request): Promise<Response> {
  const action = (await request.json()) as Exclude<HostAction, { type: "start" }> | { type: "start" };
  if (action.type !== "start") {
    apply("blindtest", action);
    return new Response(null, { status: 204 });
  }
  // Without internet, only what is already on this computer can be played.
  const ready = readySongs(), all = library(), game = store.games.blindtest;
  const songs = pick(ready.length < all.length && (await isOnline()) ? all : ready, game, alreadyHeard(game), shuffled);
  if (songs.length === 0) return new Response(null, { status: 503 });
  apply("blindtest", { type: "start", songs });
  return new Response(null, { status: 204 });
}
