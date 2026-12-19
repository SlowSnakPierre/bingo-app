/** Public API of Deezer: no key, no account, and nothing about the players is sent. */
const API = "https://api.deezer.com";
const PATIENCE = 8000;

export const isOnline = (): Promise<boolean> =>
  fetch(`${API}/infos`, { signal: AbortSignal.timeout(PATIENCE) }).then((response) => response.ok, () => false);

/** The 30-second extract of a track. Its address changes often, so it is asked each time. */
export async function extract(track: number): Promise<ArrayBuffer> {
  const { preview } = (await (await fetch(`${API}/track/${track}`, { signal: AbortSignal.timeout(PATIENCE) })).json()) as { preview?: string };
  if (!preview) throw new Error(`No extract for track ${track}`);
  const response = await fetch(preview, { signal: AbortSignal.timeout(PATIENCE * 2) });
  if (!response.ok) throw new Error(`Extract of track ${track}: ${response.status}`);
  return response.arrayBuffer();
}
