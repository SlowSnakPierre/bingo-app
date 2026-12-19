import { alreadyHeard, pickSongs, type HostAction } from "@/blindtest/engine";
import { isOnline } from "@/blindtest/deezer";
import { apply, library, readySongs, store } from "@/blindtest/store";
import { shuffled } from "@/audio/shuffled";

/** Orders of the host. src/proxy.ts keeps the phones out. */
export async function POST(request: Request): Promise<Response> {
  const action = (await request.json()) as Exclude<HostAction, { type: "start" }> | { type: "start" };
  if (action.type !== "start") {
    apply(action);
    return new Response(null, { status: 204 });
  }
  // Without internet, only what is already on this computer can be played.
  const ready = readySongs(), all = library();
  const songs = pickSongs(ready.length < all.length && (await isOnline()) ? all : ready, store.state, alreadyHeard(store.state), shuffled);
  if (songs.length === 0) return new Response(null, { status: 503 });
  apply({ type: "start", songs });
  return new Response(null, { status: 204 });
}
