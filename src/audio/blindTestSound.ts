import { buzzer, createStage, fanfare, jingle, trombone, type Stage } from "./effects";
import { evenGain } from "./evenGain";
import { Music } from "./music";

/** Decoded at a low rate, which is enough to know its level. */
async function measure(blob: Blob): Promise<number> {
  try {
    const sound = await new OfflineAudioContext(1, 1, 8000).decodeAudioData(await blob.arrayBuffer());
    return evenGain(sound.getChannelData(0));
  } catch {
    return 1;
  }
}

/** Songs of the blind test, cut as soon as somebody buzzes, and the noises around them. */
interface Ready { url: string; gain: number }

/** Songs fetched ahead, for a weak connection. */
const AHEAD = 3;
/** Low enough to talk over, while the players sign up. */
const BACKGROUND = 0.45;

export class BlindTestSound {
  private context: AudioContext | null = null;
  private stage: Stage | null = null;
  private player: HTMLAudioElement | null = null;
  private music: Music | null = null;
  private gain: GainNode | null = null;
  /** Songs already fetched, by place: the next one is always ready. */
  private readonly songs = new Map<number, Promise<Ready | null>>();
  private current: number | null = null;
  private wanted = false;

  prepare(onAwake: () => void): void {
    const context = new AudioContext();
    this.context = context;
    // Files from everywhere: the loud ones are held back.
    const even = context.createDynamicsCompressor();
    even.connect(context.destination);
    this.stage = createStage(context, context.destination);
    this.player = new Audio();
    this.player.loop = true;
    this.gain = context.createGain();
    context.createMediaElementSource(this.player).connect(this.gain).connect(even);
    this.music = new Music(context, context.destination);
    void this.music.load();
    const awake = () => {
      if (context.state !== "running") return;
      onAwake();
      this.music?.start();
      if (this.wanted) void this.player?.play().catch(() => undefined);
    };
    context.addEventListener("statechange", awake);
    this.wake();
  }

  wake(): void {
    void this.context?.resume();
  }

  /** Christmas music while waiting, never during the songs to guess. */
  background(on: boolean): void {
    this.music?.setVolume(on ? BACKGROUND : 0);
  }

  private song(index: number): Promise<Ready | null> {
    let song = this.songs.get(index);
    if (!song) {
      song = fetch(`/api/blindtest/songs/${index}`)
        .then(async (response) => {
          if (!response.ok) return null;
          const blob = await response.blob();
          return { url: URL.createObjectURL(blob), gain: await measure(blob) };
        }).catch(() => null);
      this.songs.set(index, song);
    }
    return song;
  }

  /** Starts the song, or goes on where it was cut. Tells whether the song could be fetched. */
  async play(index: number, count: number): Promise<boolean> {
    this.wanted = true;
    if (this.current !== index) {
      this.current = index;
      this.player?.pause();
      const song = await this.song(index);
      // Meanwhile, the host may have moved on.
      if (this.current !== index || !this.player) return true;
      if (!song) {
        // Nothing is kept, so that it can be asked again.
        this.songs.delete(index);
        this.current = null;
        return false;
      }
      this.player.src = song.url;
      if (this.gain) this.gain.gain.value = song.gain;
      void this.fetchAhead(index, count);
    }
    if (this.wanted) await this.player?.play().catch(() => undefined);
    return true;
  }

  /** One after the other, so that the next song has all the connection. */
  private async fetchAhead(index: number, count: number): Promise<void> {
    for (let next = index + 1; next <= index + AHEAD && next < count && this.current === index; next++) {
      if (!(await this.song(next))) this.songs.delete(next);
    }
  }

  pause(): void {
    this.wanted = false;
    this.player?.pause();
  }

  /** Between two games: the order of the songs changes. */
  reset(): void {
    this.pause();
    this.current = null;
    for (const song of this.songs.values()) void song.then((ready) => ready && URL.revokeObjectURL(ready.url));
    this.songs.clear();
  }

  buzz(voice: number): void { if (this.stage) buzzer(this.stage, voice); }
  right(): void { if (this.stage) jingle(this.stage); }
  wrong(): void { if (this.stage) trombone(this.stage); }
  podium(): void { if (this.stage) fanfare(this.stage, 0.3); this.music?.duck(5); }

  close(): void {
    this.reset();
    this.music?.close();
    void this.context?.close();
    this.context = this.stage = this.player = this.gain = this.music = null;
  }
}
