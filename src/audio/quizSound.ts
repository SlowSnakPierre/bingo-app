import { chime, tick } from "./effects";
import { fetchSound } from "./fetchSound";
import { GameSound } from "./gameSound";

export class QuizSound extends GameSound {
  private reading: AudioBufferSourceNode | null = null;
  /** Counts the questions: a voice that arrives late must not speak over the next one. */
  private turn = 0;

  /** A new question, read by Santa when it has been recorded. */
  async question(voice: string | null): Promise<void> {
    this.stopReading();
    const turn = this.turn;
    if (this.stage) chime(this.stage);
    const file = voice && (await fetchSound(`/sound/questions/${voice}`).catch(() => null));
    const { context } = this;
    if (!file || !context) return;
    const buffer = await context.decodeAudioData(await file.arrayBuffer()).catch(() => null);
    if (!buffer || turn !== this.turn || context.state !== "running") return;
    this.reading = context.createBufferSource();
    this.reading.buffer = buffer;
    this.reading.connect(context.destination);
    this.reading.start();
    this.music?.duck(buffer.duration);
  }

  stopReading(): void {
    this.turn++;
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
