import { hostView, playerView, type Song } from "@/blindtest/engine";
import { follow, isConnected, library, readySongs, store } from "@/blindtest/store";

export const dynamic = "force-dynamic";

const HEARTBEAT = 10_000;

function genreCounts(songs: Song[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const { genre } of songs) counts[genre] = (counts[genre] ?? 0) + 1;
  return counts;
}

/** Live state of the game: for one player with `?player=`, otherwise for the big screen. */
export function GET(request: Request): Response {
  const player = new URL(request.url).searchParams.get("player");
  const encoder = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let last = "";
      const write = (text: string) => {
        try {
          controller.enqueue(encoder.encode(text));
        } catch {
          stop();
        }
      };
      const send = () => {
        const view = JSON.stringify(player === null
          ? { ...hostView(store.state, isConnected), library: genreCounts(library()), offline: readySongs().length === library().length }
          : playerView(store.state, player));
        if (view === last) return;
        last = view;
        write(`data: ${view}\n\n`);
      };
      // Without it, a phone that left the Wi-Fi would stay counted as present.
      const heartbeat = setInterval(() => { write(": \n\n"); if (player === null) send(); }, HEARTBEAT);
      const unfollow = follow(player, send);
      stop = () => {
        stop = () => {};
        clearInterval(heartbeat);
        unfollow();
      };
      request.signal.addEventListener("abort", () => stop());
      send();
    },
    cancel: () => stop(),
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
}
