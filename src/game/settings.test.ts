import { describe, expect, it } from "vitest";
import { parseSettings, readPrizes, serializeSettings } from "./settings";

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
