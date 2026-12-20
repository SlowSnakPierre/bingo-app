/** The sounds travel without their extension nor their type: download managers seize whatever looks like an MP3. */
export const SOUND_TYPE = "application/x-noel";

/** A sound of the game; null when it is missing. The browser finds its format by itself, from a blob without type. */
export async function fetchSound(path: string): Promise<Blob | null> {
  const response = await fetch(path);
  return response.ok ? (await response.blob()).slice() : null;
}
