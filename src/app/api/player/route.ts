import { cleanName, MAX_PLAYERS, sameName } from "@/room/players";
import { apply, isConnected, seen, store } from "@/room/store";

/** A player joins the game on the big screen, presses the buzzer, answers the question, or says their phone is still there. */
export async function POST(request: Request): Promise<Response> {
  const { type, id, name, index, choice, title, artist, mine } = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof id !== "string" || !/^[0-9a-f]{16,64}$/.test(id)) return new Response(null, { status: 400 });
  seen(id);
  if (type === "here") return new Response(null, { status: 204 });
  if (type === "buzz" && store.active === "blindtest") apply("blindtest", { type, id, now: Date.now() });
  else if (type === "guess" && store.active === "blindtest" && typeof title === "string" && typeof artist === "string") apply("blindtest", { type, id, title, artist });
  else if (type === "answer" && store.active === "quiz" && typeof index === "number" && typeof choice === "number") {
    apply("quiz", { type, id, index, choice, now: Date.now() });
  } else if (type === "join" && typeof name === "string") {
    if (!cleanName(name)) return Response.json({ problem: "empty" }, { status: 422 });
    const players = () => store.games[store.active].players;
    const namesake = players().find((player) => player.id !== id && sameName(player.name, cleanName(name)));
    // Somebody else may have the same name: their points are only given back to the one who says they are theirs.
    if (namesake && isConnected(namesake.id)) return Response.json({ problem: "taken" }, { status: 409 });
    if (namesake && mine !== true) return Response.json({ problem: "away", name: namesake.name, score: namesake.score }, { status: 409 });
    if (!namesake && !players().some((player) => player.id === id) && players().length >= MAX_PLAYERS) return Response.json({ problem: "full" }, { status: 409 });
    apply(store.active, { type, id, name, away: players().filter((player) => !isConnected(player.id)).map((player) => player.id) });
    if (!players().some((player) => player.id === id && player.name === cleanName(name))) return Response.json({ problem: "taken" }, { status: 409 });
  } else return new Response(null, { status: 400 });
  return new Response(null, { status: 204 });
}
