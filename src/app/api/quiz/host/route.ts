import { alreadyAsked, type HostAction } from "@/quiz/engine";
import { library } from "@/quiz/questions";
import { pick } from "@/room/pick";
import { apply, store } from "@/room/store";
import { shuffled } from "@/audio/shuffled";

/** Orders of the host: the server adds the time and the questions. src/proxy.ts keeps the phones out. */
export async function POST(request: Request): Promise<Response> {
  const action = (await request.json()) as Exclude<HostAction, { type: "start" | "next" }> | { type: "start" } | { type: "next" };
  const game = store.games.quiz, now = Date.now();
  if (action.type === "start") apply("quiz", { type: "start", questions: pick(library(), game, alreadyAsked(game), shuffled), now });
  else if (action.type === "next") apply("quiz", { type: "next", now });
  else apply("quiz", action);
  return new Response(null, { status: 204 });
}
