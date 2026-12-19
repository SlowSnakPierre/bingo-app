import { cleanName } from "@/blindtest/engine";
import { apply, isConnected, store } from "@/blindtest/store";

/** A player joins or presses the buzzer. */
export async function POST(request: Request): Promise<Response> {
  const { type, id, name } = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof id !== "string" || !/^[0-9a-f]{16,64}$/.test(id)) return new Response(null, { status: 400 });
  if (type === "buzz") {
    apply({ type, id });
    return new Response(null, { status: 204 });
  }
  if (type !== "join" || typeof name !== "string") return new Response(null, { status: 400 });
  apply({ type, id, name, away: store.state.players.filter((player) => !isConnected(player.id)).map((player) => player.id) });
  const joined = store.state.players.some((player) => player.id === id && player.name === cleanName(name));
  return new Response(null, { status: joined ? 204 : 409 });
}
