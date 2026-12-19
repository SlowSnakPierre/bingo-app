import type { HostAction } from "@/blindtest/engine";
import { apply, songFiles } from "@/blindtest/store";
import { shuffled } from "@/audio/shuffled";

/** Orders of the host. src/proxy.ts keeps the phones out. */
export async function POST(request: Request): Promise<Response> {
  const action = (await request.json()) as HostAction;
  apply(action.type === "start" ? { type: "start", songs: shuffled(songFiles()) } : action);
  return new Response(null, { status: 204 });
}
