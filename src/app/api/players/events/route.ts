import { isConnected, live, store } from "@/room/store";

export const dynamic = "force-dynamic";

/** The guests signed up so far, for the menu: they scan the code while they arrive, before any game. */
export function GET(request: Request): Response {
  return live(request, null, () => ({
    players: store.games[store.active].players.map(({ id, name }) => ({ id, name, connected: isConnected(id) })),
  }));
}
