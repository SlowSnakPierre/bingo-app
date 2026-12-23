import { chime, tick } from "./effects";
import { fetchSound } from "./fetchSound";
import { GameSound } from "./gameSound";

export class QuizSound extends GameSound {
  private reading: AudioBufferSourceNode | null = null;
  /** Counts the questions: a voice that arrives late must not speak over the next one. */
  private turn = 0;
  /** The voice of this question and of the next one, fetched in advance so that Santa starts on time. */
  private voices = new Map<string, Promise<AudioBuffer | null>>();

  private load(voice: string): Promise<AudioBuffer | null> {
    const context = this.context;
    if (!context) return Promise.resolve(null);
    let buffer = this.voices.get(voice);
    if (!buffer) {
      buffer = fetchSound(`/sound/questions/${voice}`)
        .then(async (file) => (file ? context.decodeAudioData(await file.arrayBuffer()) : null))
        .catch(() => null);
      this.voices.set(voice, buffer);
      // Only the last few are kept.
      for (const old of [...this.voices.keys()].slice(0, -3)) this.voices.delete(old);
    }
    return buffer;
  }

  preload(voice: string | null): void {
    if (voice) void this.load(voice);
  }

  /** A new question, read by Santa when it has been recorded. */
  async question(voice: string | null): Promise<void> {
    this.stopReading();
    const turn = this.turn;
    if (this.stage) chime(this.stage);
    const { context } = this;
    if (!voice || !context) return;
    const buffer = await this.load(voice);
    if (!buffer || turn !== this.turn || context.state !== "running") return;
    this.reading = context.createBufferSource();
    this.reading.buffer = buffer;
    this.reading.connect(this.output!);
    this.reading.start();
    this.music?.duck(buffer.duration);
  }

  stopReading(): void {
    this.turn++;
    // Cut short: the music comes back now, not when the reading would have ended.
    if (this.reading) this.music?.duck(0);
    this.reading?.stop();
    this.reading = null;
  }

  /** Last seconds to answer. */
  tick(last: boolean): void { if (this.stage) tick(this.stage, last); }

  override close(): void {
    this.stopReading();
    super.close();
  }
}
