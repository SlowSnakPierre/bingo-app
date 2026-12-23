import { createStage, fanfare, jingle, trombone, type Stage } from "./effects";
import { Music } from "./music";

/** Holds back the loudest moments, when everything plays at once, so that cheap speakers never crackle. */
export function limiter(context: AudioContext): DynamicsCompressorNode {
  const node = context.createDynamicsCompressor();
  node.threshold.value = -6;
  node.knee.value = 4;
  node.ratio.value = 12;
  node.attack.value = 0.003;
  node.release.value = 0.2;
  node.connect(context.destination);
  return node;
}

/** Volume of the Christmas music while nothing is played: low enough to talk over. */
export const WAITING_VOLUME = 0.45;

/** Christmas music and noises of the games played on the phones. */
export class GameSound {
  protected context: AudioContext | null = null;
  protected stage: Stage | null = null;
  protected music: Music | null = null;
  /** Everything heard goes through it, to be muted at once. */
  protected output: GainNode | null = null;
  private muted = false;

  prepare(onAwake: () => void): void {
    const context = new AudioContext();
    this.context = context;
    this.output = context.createGain();
    this.output.gain.value = this.muted ? 0 : 1;
    this.output.connect(limiter(context));
    this.stage = createStage(context, this.output);
    this.music = new Music(context, this.output);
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

  /** Every sound of the page, music, songs and voice. */
  mute(muted: boolean): void {
    this.muted = muted;
    if (this.output && this.context) this.output.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, 0.05);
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
    this.context = this.stage = this.music = this.output = null;
  }
}
