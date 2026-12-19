/**
 * Where the number itself ends in « Le quarante-cinq, un quatre et un cinq ! », in seconds:
 * the longest quiet moment that starts between 0.5 and 1.4 s. Null when there is no clear one.
 */
export function numberEnd(samples: Float32Array, rate: number): number | null {
  const size = Math.round(rate / 100);
  const levels: number[] = [];
  for (let start = 0; start + size <= samples.length; start += size) {
    let sum = 0;
    for (let i = start; i < start + size; i++) sum += samples[i]! ** 2;
    levels.push(Math.sqrt(sum / size));
  }
  const quiet = levels.reduce((max, level) => Math.max(max, level), 0) * 0.04;
  let longest = 0, end: number | null = null;
  for (let i = 50; i <= 140; i++) {
    if (levels[i - 1]! < quiet) continue;
    let length = 0;
    while (i + length < levels.length && levels[i + length]! < quiet) length++;
    // A run up to the last sample is the end of the file, not a pause.
    if (length > longest && length >= 10 && i + length < levels.length) {
      longest = length;
      end = i / 100;
    }
  }
  return end;
}
