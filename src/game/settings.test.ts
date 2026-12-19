import { describe, expect, it, vi } from "vitest";

const load = async (prizes: string) => {
  vi.stubEnv("NEXT_PUBLIC_PRIZES", prizes);
  vi.resetModules();
  return import("./settings");
};

describe("prizes", () => {
  it("follow the file again, except the ones changed by the host", async () => {
    const before = await load('{"a":"Old","b":"Old"}');
    const settings = before.parseSettings(null);
    const saved = before.serializeSettings({ ...settings, prizes: { ...settings.prizes, b: "Typed" } });
    const after = await load('{"a":"New","b":"New"}');
    expect(after.parseSettings(saved).prizes).toEqual({ a: "New", b: "Typed" });
  });

  it("do not stop the page when the file is badly written", async () => {
    expect((await load("{a:")).parseSettings(null).prizes).toEqual({});
  });
});
