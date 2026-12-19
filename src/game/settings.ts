import type { TierId, TrackId } from "./engine";

export const TRACK_LABELS: Record<TrackId, string> = {
  adults: "Adultes",
  children: "Enfants",
  everyone: "Tout le monde",
};

export const TIER_LABELS: Record<TierId, string> = {
  line: "1 ligne",
  twoLines: "2 lignes",
  fullCard: "Carton plein",
  winner: "Dernier carton",
};

export const prizeKey = (gameId: string, track: TrackId, tier: TierId) =>
  `${gameId}.${track}.${tier}`;

/** From .env.local, never in the repository: a guest could read them there. Editable in the settings. */
const DEFAULT_PRIZES = readPrizes(process.env.NEXT_PUBLIC_PRIZES);

function readPrizes(raw: string | undefined): Record<string, string> {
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
  muted: boolean;
  /** Noises of the drum. The voice and the cup are always heard. */
  effects: boolean;
  /** Background music. */
  music: boolean;
  /** In percent. */
  musicVolume: number;
  prizes: Record<string, string>;
}

export const AUTO_SECONDS = { min: 4, max: 20 };

export const DEFAULT_SETTINGS: Settings = {
  autoSeconds: 8,
  muted: false,
  effects: true,
  music: true,
  musicVolume: 35,
  prizes: DEFAULT_PRIZES,
};

/** Keeps only the prizes changed by the host: the others go on following .env.local. */
export const serializeSettings = (settings: Settings): string => JSON.stringify({
  ...settings,
  prizes: Object.fromEntries(Object.entries(settings.prizes).filter(([key, prize]) => prize !== (DEFAULT_PRIZES[key] ?? ""))),
});

export function parseSettings(raw: string | null): Settings {
  try {
    const saved = JSON.parse(raw ?? "{}") as Partial<Settings>;
    return { ...DEFAULT_SETTINGS, ...saved, prizes: { ...DEFAULT_PRIZES, ...saved.prizes } };
  } catch {
    return DEFAULT_SETTINGS;
  }
}
