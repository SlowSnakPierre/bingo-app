import { alreadyAsked, type HostOrder } from "@/quiz/engine";
import { library, typeset } from "@/quiz/questions";
import { voiceOf } from "@/quiz/voice";
import { pick } from "@/room/pick";
import { apply, store } from "@/room/store";
import { shuffled } from "@/audio/shuffled";

/** Orders of the host: the server adds the time and the questions. src/proxy.ts keeps the phones out. */
export async function POST(request: Request): Promise<Response> {
  const action = (await request.json()) as HostOrder;
  const game = store.games.quiz, now = Date.now();
  if (action.type === "start") {
    // The recording is named after the words as written, before the spaces are made non-breaking.
    const questions = library().map((question) => ({
      ...question, voice: voiceOf(question), text: typeset(question.text), choices: question.choices.map(typeset), note: typeset(question.note),
    }));
    apply("quiz", { type: "start", questions: pick(questions, game, alreadyAsked(game), shuffled, ({ voice }) => voice !== null), now });
  } else if (action.type === "next") apply("quiz", { type: "next", now });
  else if (action.type === "listen") apply("quiz", { type: "listen", index: action.index, now });
  else if (action.type === "speaking") apply("quiz", { type: "speaking", index: action.index, now });
  else apply("quiz", action);
  return new Response(null, { status: 204 });
}
