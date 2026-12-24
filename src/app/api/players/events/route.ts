import { totals } from "@/room/evening";
import { isConnected, live, store } from "@/room/store";

export const dynamic = "force-dynamic";

/** For the menu: the guests signed up so far, who scan the code while they arrive, and the ranking of the evening. */
export function GET(request: Request): Response {
  return live(request, null, () => ({
    players: store.games[store.active].players.map(({ id, name }) => ({ id, name, connected: isConnected(id) })),
    evening: totals(store.evening),
  }));
}
