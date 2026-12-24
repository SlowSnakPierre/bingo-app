import { describe, expect, it } from "vitest";
import { readWifi, wifiCode } from "./wifi";

describe("wifi", () => {
  it("needs both the name and the password", () => {
    expect(readWifi("Noel", "JoyeuxNoel")).toEqual({ name: "Noel", password: "JoyeuxNoel" });
    expect(readWifi("Noel", undefined)).toBeNull();
    expect(readWifi(undefined, "JoyeuxNoel")).toBeNull();
    expect(readWifi("", "")).toBeNull();
  });

  it("writes the code a phone camera reads", () => {
    expect(wifiCode({ name: "Noel", password: "JoyeuxNoel" })).toBe("WIFI:T:WPA;S:Noel;P:JoyeuxNoel;;");
  });

  it("escapes the signs of the format", () => {
    expect(wifiCode({ name: "A;B", password: 'x:y,z"\\' })).toBe('WIFI:T:WPA;S:A\\;B;P:x\\:y\\,z\\"\\\\;;');
  });
});
