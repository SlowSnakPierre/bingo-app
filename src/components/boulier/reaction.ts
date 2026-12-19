/** What Santa does once the ball is out, from how many are out: it never repeats itself too soon. */
export function reaction(drawn: number): "laugh" | "wink" | "amazed" | "wipe" | "snowball" {
  if (drawn % 14 === 8) return "snowball";
  if (drawn % 9 === 5) return "wipe";
  return (["laugh", "wink", "amazed"] as const)[drawn % 3]!;
}

/** The snowball lands once the number is said, in seconds after the ball is out. */
export const SNOWBALL_AT = 3.6;
