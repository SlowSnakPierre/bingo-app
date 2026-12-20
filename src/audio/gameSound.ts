import { createStage, fanfare, jingle, trombone, type Stage } from "./effects";
import { Music } from "./music";

/** Volume of the Christmas music while nothing is played: low enough to talk over. */
export const WAITING_VOLUME = 0.45;

/** Christmas music and noises of the games played on the phones. */
export class GameSound {
  protected context: AudioContext | null = null;
  protected stage: Stage | null = null;
  protected music: Music | null = null;

  prepare(onAwake: () => void): void {
    const context = new AudioContext();
    this.context = context;
    this.stage = createStage(context, context.destination);
    this.music = new Music(context, context.destination);
    void this.music.load();
    context.addEventListener("statechange", () => {
      if (context.state !== "running") return;
      onAwake();
      this.music?.start();
      this.awake();
    });
    this.wake();
  }

  /** The browser has just allowed the sound. */
  protected awake(): void {}

  wake(): void {
    void this.context?.resume();
  }

  /** Volume of the Christmas music, from 0 to 1. */
  background(volume: number): void {
    this.music?.setVolume(volume);
  }

  right(): void { if (this.stage) jingle(this.stage); }
  wrong(): void { if (this.stage) trombone(this.stage); }
  podium(): void { if (this.stage) fanfare(this.stage, 0.3); this.music?.duck(5); }

  close(): void {
    this.music?.close();
    void this.context?.close();
    this.context = this.stage = this.music = null;
  }
}
