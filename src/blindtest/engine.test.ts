import { describe, expect, it } from "vitest";
import { hostView, newBlindTest, parseSong, playerView, reduce, type BlindTest, type HostAction, type PlayerAction } from "./engine";

const play = (...actions: (PlayerAction | HostAction)[]): BlindTest => actions.reduce(reduce, newBlindTest());
const join = (id: string, name = id): PlayerAction => ({ type: "join", id, name });
const buzz = (id: string): PlayerAction => ({ type: "buzz", id });
const start: HostAction = { type: "start", songs: ["A - Un.mp3", "B - Deux.mp3"] };

describe("buzzers", () => {
  it("keep only the first press", () => {
    expect(play(join("a"), join("b"), start, buzz("b"), buzz("a")).buzzed).toBe("b");
  });

  it("stay silent before the song, and for strangers", () => {
    expect(play(join("a"), buzz("a")).phase).toBe("lobby");
    expect(play(join("a"), start, buzz("x")).phase).toBe("playing");
  });

  it("are lost for the song after a wrong answer, and come back on the next one", () => {
    const wrong = play(join("a"), join("b"), start, buzz("a"), { type: "wrong" }, buzz("a"));
    expect(wrong).toMatchObject({ phase: "playing", buzzed: null });
    expect(reduce(wrong, buzz("b")).buzzed).toBe("b");
    expect([{ type: "reveal" }, { type: "next" }, buzz("a")].reduce((s, a) => reduce(s, a as HostAction), wrong).buzzed).toBe("a");
  });
});

describe("game", () => {
  it("counts the points and ends after the last song", () => {
    const state = play(join("a"), start, buzz("a"), { type: "right", points: 2 }, { type: "next" }, { type: "reveal" }, { type: "next" });
    expect(state.players[0]!.score).toBe(2);
    expect(state.phase).toBe("over");
  });

  it("goes on when the player who was to answer is removed", () => {
    expect(play(join("a"), start, buzz("a"), { type: "remove", id: "a" })).toMatchObject({ phase: "playing", players: [] });
  });

  it("refuses a name already taken, but lets a player change theirs", () => {
    expect(play(join("a", "Léa"), join("b", " lea ")).players).toHaveLength(1);
    expect(play(join("a", "Léa"), join("a", "Zoé")).players).toEqual([{ id: "a", name: "Zoé", score: 0 }]);
  });

  it("gives name and points back to a player who comes from another phone", () => {
    const state = play(join("a", "Léa"), start, buzz("a"), { type: "right", points: 1 }, { type: "join", id: "b", name: "Léa", away: ["a"] });
    expect(state.players).toEqual([{ id: "b", name: "Léa", score: 1 }]);
    expect(state.buzzed).toBe("b");
  });
});

describe("views", () => {
  it("keep the answer until it is revealed, and never send it to the phones", () => {
    const playing = play(join("a"), start), revealed = reduce(playing, { type: "reveal" });
    expect(hostView(playing, () => true).answer).toBeNull();
    expect(hostView(revealed, () => true).answer).toEqual({ artist: "A", title: "Un" });
    expect(JSON.stringify(playerView(revealed, "a"))).not.toContain("Un");
  });
});

describe("song names", () => {
  it.each([
    ["Céline Dion - Pour que tu m'aimes encore.mp3", "Céline Dion", "Pour que tu m'aimes encore"],
    ["07 - ABBA - Dancing Queen (Official Video).mp3", "ABBA", "Dancing Queen"],
    ["50 Cent - In da Club.m4a", "50 Cent", "In da Club"],
    ["99 Luftballons.mp3", null, "99 Luftballons"],
  ])("%s", (file, artist, title) => expect(parseSong(file)).toEqual({ artist, title }));
});
