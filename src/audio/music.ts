/** Files of public/music, already at the same loudness. Credits: README.md. */
const TRACKS = [
  // Kevin MacLeod
  "jingle-bells", "jingle-bells-lively", "we-wish-you", "wish-background", "deck-the-halls", "deck-the-halls-piano",
  "oh-christmas-tree", "up-on-a-housetop", "nouvelle-noel", "sugar-plum-fairies", "silent-night", "oh-holy-night",
  "angels-we-have-heard", "adeste-fideles", "little-town-of-bethlehem", "midnight-clear", "crinoline-dreams",
  "teddy-bear-waltz", "court-of-the-queen", "in-your-arms", "canon-in-d",
  // United States military bands
  "navy-glorious-songs", "navy-joy-to-the-world", "navy-jesu-joy", "navy-we-wish-you", "marine-auld-lang-syne",
  "marine-away-in-a-manger", "marine-jingle-bells", "marine-trepak", "marine-wooden-soldiers",
  "air-force-deck-the-halls", "air-force-winter", "army-what-child-is-this",
];
/** What is left of the music while a number is said. */
const DUCKED = 0.22;

/** Christmas music in the background, in a new order each time, quieter under the voice. */
export class Music {
  private readonly player = new Audio();
  private readonly level: GainNode;
  private readonly queue: string[] = [];
  private volume = 0;

  constructor(private readonly context: AudioContext, output: AudioNode) {
    this.level = context.createGain();
    this.level.gain.value = 0;
    context.createMediaElementSource(this.player).connect(this.level).connect(output);
    this.player.addEventListener("ended", () => this.next());
    // An unreadable file is dropped, so that it cannot stop the music.
    this.player.addEventListener("error", () => {
      this.queue.shift();
      this.player.removeAttribute("src");
      this.start();
    });
  }

  /** Keeps every track in memory, so that nothing is fetched during the game. */
  async load(): Promise<void> {
    for (const name of shuffled(TRACKS)) {
      try {
        const response = await fetch(`/music/${name}.mp3`);
        if (!response.ok) continue;
        this.queue.push(URL.createObjectURL(await response.blob()));
        if (this.queue.length === 1) this.start();
      } catch {
        // A missing track is skipped: the others go on.
      }
    }
  }

  get playing(): boolean {
    return this.volume > 0 && !this.player.paused;
  }

  /** From 0, which pauses, to 1. */
  setVolume(volume: number): void {
    this.volume = volume;
    this.level.gain.cancelScheduledValues(this.context.currentTime);
    this.level.gain.setTargetAtTime(volume, this.context.currentTime, 0.15);
    if (volume === 0) this.player.pause();
    else this.start();
  }

  next(): void {
    const [current, ...others] = this.queue;
    if (!current) return;
    this.queue.splice(0, this.queue.length, ...others, current);
    this.player.removeAttribute("src");
    this.start();
  }

  /** Makes room for a voice or a fanfare, then comes back gently. */
  duck(seconds: number): void {
    const { currentTime } = this.context;
    this.level.gain.cancelScheduledValues(currentTime);
    this.level.gain.setTargetAtTime(this.volume * DUCKED, currentTime, 0.06);
    this.level.gain.setTargetAtTime(this.volume, currentTime + seconds + 0.4, 0.5);
  }

  /** Does nothing when already playing, off, or still locked by the browser. */
  start(): void {
    const track = this.queue[0];
    if (!track || this.volume === 0) return;
    if (!this.player.getAttribute("src")) this.player.src = track;
    // Rejected before the first click, or when another track or a pause comes first.
    this.player.play().catch(() => undefined);
  }
}

function shuffled<T>(items: readonly T[]): T[] {
  return items.map((item) => [Math.random(), item] as const).sort(([a], [b]) => a - b).map(([, item]) => item);
}
