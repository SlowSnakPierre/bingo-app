import { expect, it } from "vitest";
import { evenGain } from "./evenGain";

const sound = (level: number) => new Float32Array(1000).map((_, i) => (i % 2 ? level : -level));

it("brings quiet and loud songs to the same level", () => {
  expect(0.04 * evenGain(sound(0.04))).toBeCloseTo(0.4 * evenGain(sound(0.4)));
});

it("leaves silence alone and never goes too far", () => {
  expect(evenGain(sound(0))).toBe(1);
  expect(evenGain(sound(0.001))).toBe(8);
});
