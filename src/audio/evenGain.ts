/** Mean level wanted for every song, and how far a quiet or a loud one may be corrected. */
const LEVEL = 0.16, LOWEST = 0.3, HIGHEST = 8;

/** How much to turn up a sound so that all of them are about as loud. */
export function evenGain(samples: Float32Array): number {
  let sum = 0;
  for (const sample of samples) sum += sample * sample;
  const level = Math.sqrt(sum / samples.length);
  return level > 0 ? Math.min(HIGHEST, Math.max(LOWEST, LEVEL / level)) : 1;
}
