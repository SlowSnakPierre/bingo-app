import { hostView } from "@/blindtest/engine";
import { library, readySongs } from "@/blindtest/library";
import { countGenres } from "@/room/pick";
import { activate, isConnected, live, store } from "@/room/store";

export const dynamic = "force-dynamic";

/** Live state of the blind test, for the big screen. */
export function GET(request: Request): Response {
  activate("blindtest");
  const songs = library();
  const extra = { library: countGenres(songs), offline: readySongs().length === songs.length };
  return live(request, null, () => ({ ...hostView(store.games.blindtest, isConnected), ...extra }));
}
