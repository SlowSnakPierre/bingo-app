import { describe, expect, it } from "vitest";
import { alreadyHeard, hostView, newBlindTest, parseSong, playerView, reduce, type Song, type BlindTest, type HostAction, type PlayerAction } from "./engine";
import { pick as pickItems } from "@/room/pick";

const play = (...actions: (PlayerAction | HostAction)[]): BlindTest => actions.reduce(reduce, newBlindTest());
const join = (id: string, name = id): PlayerAction => ({ type: "join", id, name });
const guess = (id: string, title: string, artist = ""): PlayerAction => ({ type: "guess", id, title, artist });
const pass = (id: string): HostAction => ({ type: "pass", id });
const buzz = (id: string): PlayerAction => ({ type: "buzz", id });
const song = (genre: string, source: number): Song => ({ genre, artist: "ABBA", title: "Waterloo", source });
const start: HostAction = { type: "start", songs: [song("Rock", 1), song("Disco", 2)] };

describe("buzzers", () => {
  it("queue in order, once each", () => {
    expect(play(join("a"), join("b"), start, buzz("b"), buzz("a"), buzz("b")).queue).toEqual(["b", "a"]);
  });

  it("give the turn to the next in the queue after a wrong answer, then back to the song", () => {
    const second = play(join("a"), join("b"), start, buzz("a"), buzz("b"), guess("a", "Thriller"), buzz("a"));
    expect(second).toMatchObject({ phase: "buzzed", queue: ["b"], out: ["a"] });
    expect(reduce(second, pass("b"))).toMatchObject({ phase: "playing", queue: [], out: ["a", "b"] });
  });

  it("empty the queue after a right answer, and only the first one scores", () => {
    const state = play(join("a"), join("b"), start, buzz("b"), buzz("a"), guess("b", "waterlo"));
    expect(state).toMatchObject({ phase: "reveal", queue: ["b"], players: [{ id: "a", score: 0 }, { id: "b", score: 1 }] });
    expect(reduce(state, { type: "next" }).queue).toEqual([]);
  });

  it("let the host accept a refused answer, once", () => {
    const refused = play(join("a"), join("b"), start, buzz("a"), buzz("b"), guess("a", "Thriller"));
    const accepted = reduce(refused, { type: "accept", id: "a", points: 2 });
    expect(accepted).toMatchObject({ phase: "reveal", queue: ["a"], out: [], players: [{ id: "a", score: 2 }, { id: "b", score: 0 }] });
    expect(accepted.tries.at(-1)?.points).toBe(2);
    expect(reduce(accepted, { type: "accept", id: "a", points: 2 })).toBe(accepted);
  });

  it("let the host accept the answer of the player chosen, even when another one answered since", () => {
    const both = play(join("a"), join("b"), start, buzz("a"), buzz("b"), guess("a", "Thriller"), guess("b", "Imagine"));
    const accepted = reduce(both, { type: "accept", id: "a", points: 1 });
    expect(accepted).toMatchObject({ phase: "reveal", queue: ["a"], players: [{ id: "a", score: 1 }, { id: "b", score: 0 }] });
    expect(accepted.tries.map((one) => one.points)).toEqual([1, 0]);
    expect(reduce(both, { type: "accept", id: "c", points: 1 })).toBe(both);
  });

  it("let the host accept a refused answer once the title is shown, without changing who found it", () => {
    const found = play(join("a"), join("b"), start, buzz("a"), guess("a", "Thriller"), buzz("b"), guess("b", "Waterloo"));
    const accepted = reduce(found, { type: "accept", id: "a", points: 1 });
    expect(accepted).toMatchObject({ phase: "reveal", queue: ["b"], players: [{ id: "a", score: 1 }, { id: "b", score: 1 }] });
    expect(reduce(accepted, { type: "accept", id: "a", points: 1 })).toBe(accepted);
    expect(reduce(accepted, { type: "accept", id: "b", points: 2 })).toBe(accepted);
  });

  it("refuse to accept the answer of a player removed", () => {
    const removed = play(join("a"), join("b"), start, buzz("a"), guess("a", "Thriller"), { type: "remove", id: "a" });
    expect(reduce(removed, { type: "accept", id: "a", points: 1 })).toBe(removed);
  });

  it("tell each phone its place", () => {
    const state = play(join("a"), join("b"), join("c"), start, buzz("b"), buzz("a"));
    expect(["b", "a", "c"].map((id) => playerView(state, id).me!.place)).toEqual([1, 2, 0]);
  });

  it("only let the one whose turn it is answer, and pass only that one", () => {
    const state = play(join("a"), join("b"), start, buzz("a"), buzz("b"));
    expect([guess("b", "Waterloo"), guess("a", " "), pass("b")].reduce(reduce, state)).toBe(state);
    expect([pass("a"), pass("a")].reduce(reduce, state).queue).toEqual(["b"]);
  });

  it("stay silent before the song, and for strangers", () => {
    expect(play(join("a"), buzz("a")).phase).toBe("lobby");
    expect(play(join("a"), start, buzz("x")).phase).toBe("playing");
  });

  it("are lost for the song after a wrong answer, and come back on the next one", () => {
    const wrong = play(join("a"), join("b"), start, buzz("a"), guess("a", "Thriller"), buzz("a"));
    expect(wrong).toMatchObject({ phase: "playing", queue: [] });
    expect(reduce(wrong, buzz("b")).queue).toEqual(["b"]);
    expect([{ type: "reveal" }, { type: "next" }, buzz("a")].reduce((s, a) => reduce(s, a as HostAction), wrong).queue).toEqual(["a"]);
  });
});

describe("game", () => {
  it("counts the points and ends after the last song", () => {
    const state = play(join("a"), start, buzz("a"), guess("a", "waterloo", "aba"), { type: "next" }, { type: "reveal" }, { type: "next" });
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
    const state = play(join("a", "Léa"), start, buzz("a"), guess("a", "", "Abba"), { type: "join", id: "b", name: "Léa", away: ["a"] });
    expect(state.players).toEqual([{ id: "b", name: "Léa", score: 1 }]);
    expect(state.queue).toEqual(["b"]);
  });
});

describe("views", () => {
  it("keep the answer until it is revealed, and never send it to the phones", () => {
    const playing = play(join("a"), start), revealed = reduce(playing, { type: "reveal" });
    expect(hostView(playing, () => true).answer).toBeNull();
    expect(hostView(revealed, () => true).answer).toEqual({ artist: "ABBA", title: "Waterloo" });
    expect(JSON.stringify(playerView(revealed, "a"))).not.toContain("Waterloo");
  });
});

it("shows the room what was typed, until the next song", () => {
  const wrong = play(join("a"), start, buzz("a"), guess("a", "Thriller", "Queen"));
  expect(hostView(wrong, () => true).tries).toEqual([{ id: "a", name: "a", text: "Thriller, Queen", points: 0 }]);
  expect(([{ type: "reveal" }, { type: "next" }] as HostAction[]).reduce(reduce, wrong).tries).toEqual([]);
});

it("keeps the settings from one game to the next", () => {
  const state = play({ type: "setup", setup: { rounds: 5, seconds: 45 } }, join("a"), start, { type: "finish" }, { type: "lobby" });
  expect(state).toMatchObject({ phase: "lobby", rounds: 5, seconds: 45 });
});

describe("choice of songs", () => {
  const library = [...Array(10)].map((_, i) => song("Rock", i)).concat([...Array(3)].map((_, i) => song("Disco", 100 + i)), song("Noël", 200));
  const pick = (rounds: number, genres: string[] | null, heard: number[] = []) => pickItems(library, { rounds, genres }, heard, (items) => [...items]);

  it("shares the rounds between the genres, and completes with those that have more", () => {
    const count = (songs: Song[], genre: string) => songs.filter((one) => one.genre === genre).length;
    const songs = pick(10, null);
    expect([count(songs, "Rock"), count(songs, "Disco"), count(songs, "Noël")]).toEqual([6, 3, 1]);
    expect(new Set(songs.map((one) => one.source)).size).toBe(10);
  });

  it("keeps to the chosen genres, even if there are fewer songs than rounds", () => {
    expect(pick(10, ["Disco"]).map((one) => one.genre)).toEqual(["Disco", "Disco", "Disco"]);
  });

  it("keeps the songs already heard for last", () => {
    expect(pick(2, ["Disco"], [100]).map((one) => one.source)).toEqual([101, 102]);
    expect(pick(3, ["Disco"], [100]).map((one) => one.source)).toContain(100);
  });

  it("remembers the settings and the songs heard from one game to the next", () => {
    const over = play({ type: "setup", setup: { rounds: 5, genres: ["Rock"] } }, start, { type: "finish" }, { type: "lobby" });
    expect(over).toMatchObject({ phase: "lobby", rounds: 5, genres: ["Rock"], heard: [1] });
    expect(alreadyHeard(reduce(over, start))).toEqual([1]);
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
