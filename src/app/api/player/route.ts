import { cleanName } from "@/room/players";
import { apply, isConnected, store } from "@/room/store";

/** A player joins the game on the big screen, presses the buzzer or answers the question. */
export async function POST(request: Request): Promise<Response> {
  const { type, id, name, index, choice, title, artist } = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof id !== "string" || !/^[0-9a-f]{16,64}$/.test(id)) return new Response(null, { status: 400 });
  if (type === "buzz" && store.active === "blindtest") apply("blindtest", { type, id });
  else if (type === "guess" && store.active === "blindtest" && typeof title === "string" && typeof artist === "string") apply("blindtest", { type, id, title, artist });
  else if (type === "answer" && store.active === "quiz" && typeof index === "number" && typeof choice === "number") {
    apply("quiz", { type, id, index, choice, now: Date.now() });
  } else if (type === "join" && typeof name === "string") {
    const players = () => store.games[store.active].players;
    apply(store.active, { type, id, name, away: players().filter((player) => !isConnected(player.id)).map((player) => player.id) });
    if (!players().some((player) => player.id === id && player.name === cleanName(name))) return new Response(null, { status: 409 });
  } else return new Response(null, { status: 400 });
  return new Response(null, { status: 204 });
}
