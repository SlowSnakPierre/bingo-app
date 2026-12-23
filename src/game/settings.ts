import type { TierId, TrackId } from "./engine";

export const TRACK_LABELS: Record<TrackId, string> = {
  adults: "Adultes",
  children: "Enfants",
  everyone: "Tout le monde",
};

export const TIER_LABELS: Record<TierId, string> = {
  line: "1\u00a0ligne",
  twoLines: "2\u00a0lignes",
  fullCard: "Carton plein",
  winner: "Dernier carton",
};

export const prizeKey = (gameId: string, track: TrackId, tier: TierId) =>
  `${gameId}.${track}.${tier}`;

export type Prizes = Record<string, string>;

/** From .env.local, never in the repository, and read by the server only: a guest's phone could read the page scripts. */
export function readPrizes(raw: string | undefined): Prizes {
  try {
    return JSON.parse(raw || "{}") as Record<string, string>;
  } catch {
    // Badly written: the prizes can still be typed in the settings.
    return {};
  }
}

export interface Settings {
  /** Wait between a ball and the next turn of the drum. */
  autoSeconds: number;
  /** Noises of the drum. The voice and the cup are always heard. */
  effects: boolean;
  /** Of the background music, in percent. Whether it plays is shared with the other games (useSharedSoundChoices). */
  musicVolume: number;
  prizes: Record<string, string>;
}

export const AUTO_SECONDS = { min: 4, max: 20 };

export const DEFAULT_SETTINGS: Settings = {
  autoSeconds: 8,
  effects: true,
  musicVolume: 35,
  prizes: {},
};

/** Keeps only the prizes changed by the host: the others go on following .env.local. */
export const serializeSettings = (settings: Settings, prizes: Prizes): string => JSON.stringify({
  ...settings,
  prizes: Object.fromEntries(Object.entries(settings.prizes).filter(([key, prize]) => prize !== (prizes[key] ?? ""))),
});

export function parseSettings(raw: string | null, prizes: Prizes): Settings {
  try {
    const saved = JSON.parse(raw ?? "{}") as Partial<Settings> & { muted?: unknown; music?: unknown };
    // Older saves also held these two, now shared with the other games.
    delete saved.muted;
    delete saved.music;
    return { ...DEFAULT_SETTINGS, ...saved, prizes: { ...prizes, ...saved.prizes } };
  } catch {
    return { ...DEFAULT_SETTINGS, prizes };
  }
}
