import { readFile } from "node:fs/promises";
import { songPath, store } from "@/blindtest/store";

/** One song of the game, by its place: its name would give the answer away. */
export async function GET(_request: Request, { params }: { params: Promise<{ index: string }> }): Promise<Response> {
  const file = store.state.songs[Number((await params).index)];
  if (!file) return new Response(null, { status: 404 });
  try {
    return new Response(await readFile(songPath(file)), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
