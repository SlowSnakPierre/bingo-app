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
export const DEFAULT_PRIZES = JSON.parse(process.env.NEXT_PUBLIC_PRIZES || "{}") as Record<string, string>;

export interface Settings {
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

export function parseSettings(raw: string | null): Settings {
  try {
    const saved = JSON.parse(raw ?? "{}") as Partial<Settings>;
    return { ...DEFAULT_SETTINGS, ...saved, prizes: { ...DEFAULT_PRIZES, ...saved.prizes } };
  } catch {
    return DEFAULT_SETTINGS;
  }
}
