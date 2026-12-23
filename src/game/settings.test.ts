import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, parseSettings, readPrizes, serializeSettings } from "./settings";

describe("settings", () => {
  it("still read a save that held the mute and the music, now shared with the other games", () => {
    const saved = JSON.stringify({ autoSeconds: 12, muted: true, music: false, musicVolume: 60, effects: false });
    expect(parseSettings(saved, {})).toEqual({ ...DEFAULT_SETTINGS, autoSeconds: 12, musicVolume: 60, effects: false });
  });
});

describe("prizes", () => {
  it("follow the file again, except the ones changed by the host", () => {
    const before = readPrizes('{"a":"Old","b":"Old"}');
    const settings = parseSettings(null, before);
    const saved = serializeSettings({ ...settings, prizes: { ...settings.prizes, b: "Typed" } }, before);
    expect(parseSettings(saved, readPrizes('{"a":"New","b":"New"}')).prizes).toEqual({ a: "New", b: "Typed" });
  });

  it("do not stop the page when the file is badly written", () => {
    expect(parseSettings(null, readPrizes("{a:")).prizes).toEqual({});
  });
});
