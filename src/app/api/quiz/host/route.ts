import { alreadyAsked, type HostAction } from "@/quiz/engine";
import { library } from "@/quiz/questions";
import { voiceOf } from "@/quiz/voice";
import { pick } from "@/room/pick";
import { apply, store } from "@/room/store";
import { shuffled } from "@/audio/shuffled";

/** Orders of the host: the server adds the time and the questions. src/proxy.ts keeps the phones out. */
export async function POST(request: Request): Promise<Response> {
  const action = (await request.json()) as Exclude<HostAction, { type: "start" | "next" | "listen" }> | { type: "start" } | { type: "next" } | { type: "listen"; index: number };
  const game = store.games.quiz, now = Date.now();
  if (action.type === "start") {
    const questions = library().map((question) => ({ ...question, voice: voiceOf(question) }));
    apply("quiz", { type: "start", questions: pick(questions, game, alreadyAsked(game), shuffled, ({ voice }) => voice !== null), now });
  } else if (action.type === "next") apply("quiz", { type: "next", now });
  else if (action.type === "listen") apply("quiz", { type: "listen", index: action.index, now });
  else apply("quiz", action);
  return new Response(null, { status: 204 });
}
