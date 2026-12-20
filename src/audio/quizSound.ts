import { chime, tick } from "./effects";
import { GameSound } from "./gameSound";

export class QuizSound extends GameSound {
  question(): void { if (this.stage) chime(this.stage); }
  /** Last seconds to answer. */
  tick(last: boolean): void { if (this.stage) tick(this.stage, last); }
}
