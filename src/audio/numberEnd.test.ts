import { expect, it } from "vitest";
import { numberEnd } from "./numberEnd";

const RATE = 8000;
/** Alternating sound and silence, lengths in seconds. */
const recording = (...lengths: number[]) => Float32Array.from(
  lengths.flatMap((length, part) => Array.from({ length: Math.round(length * RATE) },
    (_, i) => (part % 2 ? 0 : Math.sin(i)))));

it("finds the pause after the number, not a longer one further on", () => {
  expect(numberEnd(recording(1, 0.2, 0.9, 0.4, 0.3), RATE)).toBeCloseTo(1, 1);
});

it("finds nothing in a number said alone", () => {
  expect(numberEnd(recording(0.9, 0.3), RATE)).toBeNull();
});
