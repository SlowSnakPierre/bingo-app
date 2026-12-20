import { hostView } from "@/quiz/engine";
import { library } from "@/quiz/questions";
import { countGenres } from "@/room/pick";
import { activate, isConnected, live, store } from "@/room/store";

export const dynamic = "force-dynamic";

/** Live state of the quiz, for the big screen. */
export function GET(request: Request): Response {
  activate("quiz");
  const counts = countGenres(library());
  return live(request, null, () => ({ ...hostView(store.games.quiz, isConnected, Date.now()), library: counts }));
}
