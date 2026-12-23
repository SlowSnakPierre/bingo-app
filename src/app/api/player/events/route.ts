import * as blindTest from "@/blindtest/engine";
import * as quiz from "@/quiz/engine";
import { live, store } from "@/room/store";

export const dynamic = "force-dynamic";

/** What a phone shows: the game on the big screen, seen by one player. */
export type PhoneView = ({ game: "blindtest" } & blindTest.PlayerView) | ({ game: "quiz" } & quiz.PlayerView);

export function GET(request: Request): Response {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  return live(request, id || null, (): PhoneView => (store.active === "quiz"
    ? { game: "quiz", ...quiz.playerView(store.games.quiz, id) }
    : { game: "blindtest", ...blindTest.playerView(store.games.blindtest, id) }));
}
