import { CAROLS } from "./carols";

/** Where effects are played: a context, and the node they are sent to. */
export interface Stage { context: BaseAudioContext; output: AudioNode; noise: AudioBuffer }

export function createStage(context: BaseAudioContext, output: AudioNode): Stage {
  const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return { context, output, noise };
}

const hertz = (note: number) => 440 * 2 ** ((note - 69) / 12);

interface Tone { pitch: number; at: number; length: number; volume: number; type?: OscillatorType }

function tone({ context, output }: Stage, { pitch, at, length, volume, type = "sine" }: Tone): void {
  const start = context.currentTime + at;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = pitch;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(gain).connect(output);
  oscillator.start(start);
  oscillator.stop(start + length);
}

/** A small wooden or soft sound, cut out of noise around one pitch. */
function knock({ context, output, noise }: Stage, at: number, pitch: number, length: number, volume: number, ring = 6): void {
  const start = context.currentTime + at;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = noise;
  filter.type = "bandpass";
  filter.frequency.value = pitch;
  filter.Q.value = ring;
  // A narrow or low band keeps little of the noise: make up for it.
  gain.gain.setValueAtTime(volume * 0.6 * Math.sqrt((context.sampleRate * ring) / (2 * pitch)), start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(filter).connect(gain).connect(output);
  source.start(start, Math.random() * 0.5, length);
}

/** Note of a music box: a pure tone with a short bright start. */
function musicBox(stage: Stage, note: number, at: number, volume: number): void {
  tone(stage, { pitch: hertz(note), at, length: 1.1, volume });
  tone(stage, { pitch: hertz(note + 12), at, length: 0.5, volume: volume * 0.3 });
  tone(stage, { pitch: hertz(note + 28), at, length: 0.12, volume: volume * 0.16 });
}

/** Wooden balls tumbling in the cage, then one falls through the funnel and rolls down the ramp. */
export function tumble(stage: Stage, seconds: number): void {
  const turning = seconds * 0.6;
  for (let t = 0.08; t < turning; t += 0.03 + Math.random() * 0.07) {
    const swell = Math.sin((Math.PI * t) / turning) ** 0.6;
    knock(stage, t, 500 + Math.random() * 900, 0.05, 0.22 * swell * (0.4 + Math.random() * 0.6));
  }
  const funnel = seconds * 0.82;
  knock(stage, funnel, 420, 0.12, 0.8);
  for (let t = funnel + 0.06; t < seconds * 0.94; t += 0.035) knock(stage, t, 330 + Math.random() * 90, 0.05, 0.25);
}

/** One carol phrase that ends just before the ball drops. */
export function carol(stage: Stage, index: number, seconds: number): void {
  const phrase = CAROLS[index % CAROLS.length]!;
  const beats = phrase.reduce((sum, [, length]) => sum + length, 0);
  // Never faster than a lively singing pace: the end of a long phrase is left out instead.
  const beat = Math.max(0.19, (seconds * 0.9) / beats);
  let at = 0.05;
  for (const [note, length] of phrase) {
    if (at > seconds * 0.9) break;
    musicBox(stage, note, at, 0.11);
    at += length * beat;
  }
}

/** The ball drops into the brass cup. */
export function cup(stage: Stage, at: number): void {
  knock(stage, at, 700, 0.08, 0.5);
  for (const [pitch, volume] of [[1568, 0.1], [2637, 0.045], [4186, 0.02]] as const) tone(stage, { pitch, at, length: 1, volume });
}

/** Drum roll that grows until the given moment. */
export function drumRoll(stage: Stage, seconds: number, from = 0): void {
  for (let t = from + 0.1; t < seconds - 0.08; t += 0.045) knock(stage, t, 190 + Math.random() * 40, 0.07, 0.1 + 0.4 * ((t - from) / (seconds - from)) ** 2, 1.5);
  knock(stage, seconds, 95, 0.4, 0.8, 1.5);
}

/** A firework far away: a muffled bang, then a crackle. */
export function firework(stage: Stage, at: number): void {
  knock(stage, at, 80, 0.5, 0.32, 1.2);
  for (let t = at + 0.12; t < at + 0.8; t += 0.02 + Math.random() * 0.05) knock(stage, t, 2600 + Math.random() * 2500, 0.02, 0.07 * (1 - (t - at)), 2);
}

/** Sleigh bells that come closer, then go away. */
export function sleighBells(stage: Stage, at: number, seconds: number): void {
  for (let i = 0; i * 0.17 < seconds; i++) {
    const t = i * 0.17, near = Math.sin((Math.PI * t) / seconds);
    knock(stage, at + t, 7600, 0.09, (i % 2 ? 0.05 : 0.1) * near, 5);
    tone(stage, { pitch: i % 2 ? 4186 : 3520, at: at + t, length: 0.12, volume: 0.012 * near + 0.0001 });
  }
}

/** A snowball that bursts on a hat. */
export function splat(stage: Stage): void {
  knock(stage, 0, 260, 0.14, 0.7, 1);
  for (let t = 0.03; t < 0.35; t += 0.025) knock(stage, t, 1500 + Math.random() * 1800, 0.04, 0.16 * (1 - t / 0.35), 1);
}

/** Two quiet snores: in through the nose, then out. */
export function snore(stage: Stage): void {
  for (const start of [0, 3.4]) {
    for (let t = 0; t < 1.1; t += 0.034) knock(stage, start + t, 150 + t * 60, 0.05, 0.3 * Math.sin((Math.PI * t) / 1.1), 2.5);
    for (let t = 0; t < 0.9; t += 0.03) knock(stage, start + 1.5 + t, 900 - t * 300, 0.06, 0.05 * Math.sin((Math.PI * t) / 0.9), 1);
  }
}

/** Brass-like flourish, sleigh bells and applause. */
export function fanfare(stage: Stage, from: number): void {
  const chords: [number, number, number[]][] = [
    [0, 0.22, [60, 64, 67]], [0.2, 0.2, [60, 64, 67]], [0.36, 0.2, [60, 64, 67]], [0.52, 0.5, [65, 69, 72]], [0.98, 0.3, [67, 71, 74]], [1.24, 1.8, [72, 76, 79, 84]],
  ];
  for (const [beat, length, notes] of chords) {
    const at = from + beat;
    for (const note of notes) tone(stage, { pitch: hertz(note), at, length, volume: 0.075, type: "triangle" });
    musicBox(stage, notes.at(-1)! + 12, at, 0.06);
  }
  for (let t = 1.24; t < 3; t += 0.16) knock(stage, from + t, 7200, 0.1, 0.16, 3);
  for (let t = 0.9; t < 4.4; t += 0.006 + Math.random() * 0.016) {
    const swell = Math.min(1, (t - 0.9) / 0.6) * Math.min(1, (4.4 - t) / 1.6);
    knock(stage, from + t, 900 + Math.random() * 1500, 0.035, 0.3 * swell * Math.random(), 1.2);
  }
}

/** A buzzer, with its own pitch for each player. */
export function buzzer(stage: Stage, voice: number): void {
  const note = 50 + ((voice * 5) % 17);
  for (const [at, length] of [[0, 0.16], [0.14, 0.5]] as const) {
    for (const [step, volume] of [[0, 0.16], [7, 0.1], [12, 0.07]] as const) tone(stage, { pitch: hertz(note + step), at, length, volume, type: "sawtooth" });
  }
}

/** Right answer: a few bells going up. */
export function jingle(stage: Stage): void {
  [72, 76, 79, 84, 88].forEach((note, i) => musicBox(stage, note, i * 0.09, 0.16));
}

/** Wrong answer: a sad trombone, three notes going down. */
export function trombone(stage: Stage): void {
  [55, 54, 53].forEach((note, i) => {
    for (const [step, volume] of [[0, 0.16], [12, 0.05]] as const) tone(stage, { pitch: hertz(note + step), at: i * 0.26, length: i === 2 ? 0.9 : 0.3, volume, type: "sawtooth" });
  });
}

/** A new question: two bells. */
export function chime(stage: Stage): void {
  [79, 84].forEach((note, i) => musicBox(stage, note, i * 0.14, 0.16));
}

/** One of the last seconds to answer; the last one is higher. */
export function tick(stage: Stage, last: boolean): void {
  tone(stage, { pitch: hertz(last ? 84 : 72), at: 0, length: 0.12, volume: 0.14, type: "triangle" });
}
