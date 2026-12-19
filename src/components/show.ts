/** Timing of the big moments, in seconds, shared by the pictures and the sounds. */

/** The present shakes until then, and opens. */
export const OPENING = 1.6;

export interface Burst { at: number; x: number; y: number; color: string }

/** Fireworks for a full card: when they burst, and where, from 0 to 1 across the screen. */
export const BURSTS: readonly Burst[] = Array.from({ length: 16 }, (_, i) => ({
  at: OPENING + 0.7 + i * 0.52 + (i % 3) * 0.12,
  x: [0.13, 0.86, 0.3, 0.7, 0.06, 0.94, 0.5, 0.2][i % 8]!,
  y: 0.14 + ((i * 7) % 5) * 0.055,
  color: ["#ffd45e", "#f2747c", "#8fe0b0", "#bcd3f5"][i % 4]!,
}));

/** Short fireworks for the number 90, once it is said: where the sky is free. */
export const NINETY_BURSTS: readonly Burst[] = Array.from({ length: 7 }, (_, i) => ({
  at: 3.4 + i * 0.45,
  x: [0.28, 0.56, 0.08, 0.36, 0.22, 0.52, 0.32][i]!,
  y: 0.16 + (i % 3) * 0.06,
  color: ["#ffd45e", "#f2747c", "#8fe0b0", "#bcd3f5"][i % 4]!,
}));
