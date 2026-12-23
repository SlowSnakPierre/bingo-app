import { fetchSound } from "./fetchSound";
import { limiter } from "./gameSound";
import { BALL_COUNT } from "@/game/engine";
import {
  carol, createStage, cup, drumRoll, fanfare, firework, sleighBells, snore, splat, tumble, type Stage,
} from "./effects";
import { Music } from "./music";
import { numberEnd } from "./numberEnd";

/** What Santa says besides the numbers: files of public/voice, see LINES in tools/voice.py. */
const PHRASES = { start: 1, chinese: 1, roll: 12, win: 4 };
export type PhraseKind = keyof typeof PHRASES;

const pad = (ball: number) => String(ball).padStart(2, "0");

interface SayOptions {
  /** Only the number, without its digits. */
  short?: boolean;
  /** Called once it is said; never when it is cut off. */
  onEnd?: () => void;
}

/** Told how loud the voice is, from 0 to 1, at each frame while it speaks, then 0. */
export type VoiceListener = (level: number) => void;

/** Plays the recorded numbers and the small effects. Files are loaded up front: no network later. */
export class Sound {
  private context: AudioContext | null = null;
  private output: GainNode | null = null;
  private voiceMeter: AnalyserNode | null = null;
  private readonly voiceListeners = new Set<VoiceListener>();
  private stage: Stage | null = null;
  private music: Music | null = null;
  private musicVolume = 0;
  private readonly voices = new Map<string, AudioBuffer>();
  /** Last phrase said of each kind, so that all are heard before one comes back. */
  private readonly phraseTurn = new Map<PhraseKind, number>();
  private readonly numberEnds = new Map<string, number>();
  private speaking: AudioBufferSourceNode | null = null;
  private silence: ReturnType<typeof setTimeout> | undefined;
  private utterance: SpeechSynthesisUtterance | null = null;
  private muted = false;

  /**
   * Loads everything. Browsers usually keep the sound locked until a click or a key: `onAwake` is called
   * when it can be heard, at once if the browser allows it.
   */
  async prepare(onAwake: () => void): Promise<void> {
    if (this.context) return;
    const context = new AudioContext();
    this.context = context;
    this.output = context.createGain();
    this.output.gain.value = this.muted ? 0 : 1;
    this.output.connect(limiter(context));
    this.voiceMeter = context.createAnalyser();
    this.voiceMeter.fftSize = 1024;
    this.voiceMeter.connect(this.output);
    this.stage = createStage(context, this.output);
    this.music = new Music(context, this.output);
    this.music.setVolume(this.musicVolume);
    void this.music.load();
    const awake = () => {
      if (context.state !== "running") return;
      this.music?.start();
      onAwake();
    };
    context.addEventListener("statechange", awake);
    this.wake();
    await Promise.all(
      [
        ...Array.from({ length: BALL_COUNT }, (_, i) => pad(i + 1)),
        ...Object.entries(PHRASES).flatMap(([kind, count]) =>
          Array.from({ length: count }, (_, i) => `${kind}-${i + 1}`)),
      ].map(async (name) => {
        try {
          const voice = await fetchSound(`/sound/voice/${name}`);
          if (!voice) return;
          const buffer = await context.decodeAudioData(await voice.arrayBuffer());
          this.voices.set(name, buffer);
          // Up to ten, no digits follow: there is nothing to leave out.
          const end = Number(name) > 10 ? numberEnd(buffer.getChannelData(0), buffer.sampleRate) : null;
          if (end !== null) this.numberEnds.set(name, end);
        } catch {
          // A missing or broken file falls back to the browser's voice in say().
        }
      }),
    );
  }

  /** When the page is left: everything falls silent, and prepare() starts afresh. */
  close(): void {
    this.stopSpeaking();
    this.music?.close();
    void this.context?.close();
    this.context = null;
  }

  /** To be called from a click or a key. */
  wake(): void {
    void this.context?.resume();
    this.music?.start();
  }

  get recordedCount(): number {
    return [...this.voices.keys()].filter((name) => /^\d+$/.test(name)).length;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.output) this.output.gain.value = muted ? 0 : 1;
    if (muted) window.speechSynthesis?.cancel();
  }

  /** From 0 (off) to 1. */
  setMusicVolume(volume: number): void {
    this.musicVolume = volume;
    this.music?.setVolume(volume);
  }

  nextTrack(): void {
    this.music?.next();
  }

  say(ball: number, { short = false, onEnd }: SayOptions = {}): void {
    this.stopSpeaking();
    if (this.muted || !this.context || !this.voiceMeter) {
      // Silent, but at the pace of the voice: a recall can still be followed on screen.
      if (onEnd) this.silence = setTimeout(onEnd, 1200);
      return;
    }
    const buffer = this.voices.get(pad(ball));
    if (buffer) {
      const end = short ? this.numberEnds.get(pad(ball)) : undefined;
      this.play(buffer, end === undefined ? buffer.duration : end + 0.06, onEnd);
    } else if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(`Le ${ball}`);
      utterance.lang = "fr-FR";
      utterance.onend = utterance.onerror = () => onEnd?.();
      this.utterance = utterance;
      window.speechSynthesis.speak(utterance);
      this.music?.duck(2);
    } else if (onEnd) {
      this.silence = setTimeout(onEnd, 1200);
    }
  }

  /** One of Santa's phrases, each in its turn; nothing when the recording is missing. */
  sayPhrase(kind: PhraseKind): void {
    this.stopSpeaking();
    const turn = this.phraseTurn.get(kind) ?? Math.floor(Math.random() * PHRASES[kind]);
    this.phraseTurn.set(kind, turn + 1);
    const buffer = this.voices.get(`${kind}-${(turn % PHRASES[kind]) + 1}`);
    if (buffer && !this.muted) this.play(buffer, buffer.duration);
  }

  private play(buffer: AudioBuffer, seconds: number, onEnd?: () => void): void {
    const { context, voiceMeter } = this;
    if (!context || !voiceMeter) return;
    const source = context.createBufferSource();
    this.speaking = source;
    source.buffer = buffer;
    source.connect(voiceMeter);
    source.onended = onEnd ?? null;
    source.start(0, 0, seconds);
    this.music?.duck(seconds);
    this.followVoice(source, context.currentTime + seconds);
  }

  /** Returns how to stop listening. */
  onVoice = (listener: VoiceListener): (() => void) => {
    this.voiceListeners.add(listener);
    return () => {
      this.voiceListeners.delete(listener);
    };
  };

  private followVoice(source: AudioBufferSourceNode, until: number): void {
    const samples = new Float32Array(1024);
    let level = 0;
    const frame = () => {
      const talking = this.speaking === source && this.context!.currentTime < until;
      if (talking) {
        this.voiceMeter!.getFloatTimeDomainData(samples);
        const loudness = Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length);
        level += (Math.min(1, loudness * 5) - level) * 0.45;
        requestAnimationFrame(frame);
      }
      // Another number may already be speaking: it then has its own loop.
      if (talking || this.speaking === source || !this.speaking) {
        for (const listener of this.voiceListeners) listener(talking ? level : 0);
      }
    };
    requestAnimationFrame(frame);
  }

  stopSpeaking(): void {
    clearTimeout(this.silence);
    if (this.speaking) {
      this.speaking.onended = null;
      this.speaking.stop();
      this.speaking = null;
    }
    if (this.utterance) {
      this.utterance.onend = this.utterance.onerror = null;
      this.utterance = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  /** While the drum turns: wooden balls, a carol phrase when no music is playing, then the ball drops into the cup. */
  roll(seconds: number, turn: number, effects: boolean, suspense: boolean): void {
    if (!this.stage) return;
    if (effects && seconds > 1) {
      tumble(this.stage, seconds);
      if (suspense) drumRoll(this.stage, seconds * 0.95, seconds * 0.5);
      if (!this.music?.playing && !suspense) carol(this.stage, turn, seconds);
    }
    cup(this.stage, seconds * 0.95);
  }

  sleigh(seconds: number): void {
    if (this.stage) sleighBells(this.stage, 0, seconds);
  }

  fireworks(bursts: readonly number[]): void {
    if (this.stage) for (const at of bursts) firework(this.stage, at);
  }

  snowball(): void {
    if (this.stage) splat(this.stage);
  }

  snore(): void {
    if (this.stage) snore(this.stage);
  }

  /** Sounds of the win screen: a roll until `opening`, the fanfare, then Santa. Returns how to stop everything. */
  celebrate(opening: number, bursts: readonly number[]): () => void {
    if (!this.context || !this.stage) return () => undefined;
    const output = this.context.createGain();
    output.connect(this.stage.output);
    const stage = { ...this.stage, output };
    drumRoll(stage, opening);
    fanfare(stage, opening);
    for (const at of bursts) firework(stage, at);
    if (bursts.length > 0) sleighBells(stage, opening + 2.8, 6.5);
    this.music?.duck(opening + 4);
    const praise = setTimeout(() => this.sayPhrase("win"), (opening + 2.6) * 1000);
    return () => {
      clearTimeout(praise);
      output.gain.setTargetAtTime(0, this.context!.currentTime, 0.15);
      // What is still planned stays silent; the node then goes away.
      setTimeout(() => output.disconnect(), 1000);
    };
  }
}
