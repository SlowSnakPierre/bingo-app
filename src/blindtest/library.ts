import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { CATALOGUE } from "./catalogue";
import { downloaded } from "./deezer";
import { parseSong, type Song } from "./engine";

/** Songs of the host, out of `public`: the phones must not be able to open them. */
const FOLDER = join(process.cwd(), "blindtest");

/** Songs of the host: those of a subfolder take its name as their genre. */
function ownSongs(): Song[] {
  try {
    return readdirSync(FOLDER, { withFileTypes: true, recursive: true })
      .filter((entry) => entry.isFile() && /\.(mp3|m4a|aac|ogg|opus|flac|wav)$/i.test(entry.name))
      .map((entry) => {
        const path = relative(FOLDER, join(entry.parentPath, entry.name));
        return { ...parseSong(entry.name), genre: path.includes(sep) ? path.split(sep)[0]! : "Mes chansons", source: path };
      });
  } catch {
    return [];
  }
}

const CATALOGUE_SONGS: readonly Song[] = Object.entries(CATALOGUE)
  .flatMap(([genre, songs]) => songs.map(([source, artist, title]) => ({ genre, artist, title, source })));

export const library = (): Song[] => [...CATALOGUE_SONGS, ...ownSongs()];

/** Songs that need no internet. */
export function readySongs(): Song[] {
  const ready = downloaded();
  return library().filter(({ source }) => typeof source === "string" || ready.has(source));
}

export const songPath = (file: string): string => join(FOLDER, file);
