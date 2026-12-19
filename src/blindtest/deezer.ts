import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** Public API of Deezer: no key, no account, and nothing about the players is sent. */
const API = "https://api.deezer.com";
const PATIENCE = 8000;

/** Extracts fetched before the party by `pnpm songs`. */
export const EXTRACTS = join(process.cwd(), ".extracts");
export const extractPath = (track: number): string => join(EXTRACTS, `${track}.mp3`);

export function downloaded(): Set<number> {
  try {
    return new Set(readdirSync(EXTRACTS).filter((file) => file.endsWith(".mp3")).map((file) => Number.parseInt(file)));
  } catch {
    return new Set();
  }
}

export const isOnline = (): Promise<boolean> =>
  fetch(`${API}/infos`, { signal: AbortSignal.timeout(PATIENCE) }).then((response) => response.ok, () => false);

/** The 30-second extract of a track. Its address changes often, so it is asked each time. */
export async function fetchExtract(track: number): Promise<Uint8Array<ArrayBuffer>> {
  const { preview } = (await (await fetch(`${API}/track/${track}`, { signal: AbortSignal.timeout(PATIENCE) })).json()) as { preview?: string };
  if (!preview) throw new Error(`No extract for track ${track}`);
  const response = await fetch(preview, { signal: AbortSignal.timeout(PATIENCE * 2) });
  if (!response.ok) throw new Error(`Extract of track ${track}: ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

export const extract = (track: number): Promise<Uint8Array<ArrayBuffer>> =>
  readFile(extractPath(track)).then((sound) => new Uint8Array(sound), () => fetchExtract(track));
