import { readFile } from "node:fs/promises";
import { SOUND_TYPE } from "@/audio/fetchSound";
import { extract } from "@/blindtest/deezer";
import { songPath } from "@/blindtest/library";
import { store } from "@/room/store";

/** One song of the game, by its place: its name would give the answer away. */
export async function GET(_request: Request, { params }: { params: Promise<{ index: string }> }): Promise<Response> {
  const song = store.games.blindtest.songs[Number((await params).index)];
  if (!song) return new Response(null, { status: 404 });
  try {
    const sound = typeof song.source === "number" ? await extract(song.source) : new Uint8Array(await readFile(songPath(song.source)));
    return new Response(sound, { headers: { "Content-Type": SOUND_TYPE, "Cache-Control": "no-store" } });
  } catch {
    return new Response(null, { status: 502 });
  }
}
