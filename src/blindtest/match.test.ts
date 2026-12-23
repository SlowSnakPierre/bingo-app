import { describe, expect, it } from "vitest";
import { CATALOGUE } from "./catalogue";
import { judge } from "./match";

const SONGS = Object.values(CATALOGUE).flat().map(([, artist, title]) => ({ artist, title }));
const title = (typed: string, wanted: string) => judge({ title: typed, artist: "" }, { title: wanted, artist: null }).title;
const artist = (typed: string, wanted: string) => judge({ title: "", artist: typed }, { title: "Xyz", artist: wanted }).artist;

describe("a typed answer is right", () => {
  it.each([
    ["envole moi", "Envole-moi"], ["anvole moa", "Envole-moi"], ["desanchanté", "Désenchantée"], ["dezenchanter", "Désenchantée"],
    ["biliv", "Believe"], ["bilive", "Believe"], ["bili jin", "Billie Jean"], ["billy jean", "Billie Jean"], ["smells like tin spirit", "Smells Like Teen Spirit"],
    ["ouonderwol", "Wonderwall"], ["seven nation army", "Seven Nation Army"], ["7 nation army", "Seven Nation Army"], ["sweet dreams", "Sweet Dreams (Are Made of This)"],
    ["swit drims", "Sweet Dreams (Are Made of This)"], ["satisfaction", "(I Can't Get No) Satisfaction"], ["ces soirées la", "Ces soirées-là"],
    ["alexandri alexandra", "Alexandrie Alexandra"], ["la chanson c'est joyeux noel", "Joyeux Noël"], ["lest go", "Let's Go"],
    ["les lacs du conemara", "Les Lacs du Connemara"], ["lak du konemara", "Les Lacs du Connemara"], ["three nuits par semaine", "3 nuits par semaine"],
  ])("« %s » for « %s »", (typed, wanted) => expect(title(typed, wanted)).toBe(true));

  it.each([
    ["goldman", "Jean-Jacques Goldman"], ["jj goldmann", "Jean-Jacques Goldman"], ["stones", "The Rolling Stones"], ["ac dc", "AC/DC"], ["acdc", "AC/DC"],
    ["selin dion", "Céline Dion"], ["milène farmer", "Mylène Farmer"], ["glenn medeiros", "Elsa et Glenn Medeiros"], ["phil collins", "En chemin, Phil Collins"],
    ["abba", "ABBA"], ["jonny haliday", "Johnny Hallyday"], ["indochine", "Indochine"], ["wam", "Wham!"], ["farel wiliams", "Pharrell Williams"],
  ])("« %s » for « %s »", (typed, wanted) => expect(artist(typed, wanted)).toBe(true));

  it("in the wrong box, or all in one", () => {
    const song = { title: "Envole-moi", artist: "Jean-Jacques Goldman" };
    expect(judge({ title: "goldman", artist: "envole moi" }, song)).toEqual({ title: true, artist: true });
    expect(judge({ title: "envole moi goldman", artist: "" }, song)).toEqual({ title: true, artist: true });
    expect(judge({ title: "bad michael jackson", artist: "" }, { title: "Bad", artist: "Michael Jackson" })).toEqual({ title: true, artist: true });
    expect(judge({ title: "chandelier sia", artist: "" }, { title: "Chandelier", artist: "Sia" })).toEqual({ title: true, artist: true });
  });

  it("when typed exactly, for every song of the catalogue", () => {
    expect(SONGS.filter((song) => { const { title, artist } = judge(song, song); return !title || !artist; })).toEqual([]);
  });
});

describe("a typed answer is wrong", () => {
  it.each([
    ["", "Bad"], ["dad", "Bad"], ["moi", "Envole-moi"], ["je", "Je veux"], ["thriller", "Billie Jean"], ["la", "La vie en rose"], ["noel", "Petit papa Noël"],
    ["christmas", "Last Christmas"], ["christmas", "White Christmas"], ["merry christmas", "The Christmas Song"],
  ])("« %s » for « %s »", (typed, wanted) => expect(title(typed, wanted)).toBe(false));

  it.each([["michael", "Michael Jackson"], ["jean", "Jean-Jacques Goldman"], ["les", "Les Inconnus"], ["patrick bruel", "Jacques Brel"], ["michael jackson", "Eddy Mitchell"]])(
    "« %s » for « %s »", (typed, wanted) => expect(artist(typed, wanted)).toBe(false));

  it("when it is a list of guesses", () => {
    expect(artist("goldman sardou dion cabrel hallyday piaf aznavour brel", "Johnny Hallyday")).toBe(false);
  });

  it("when it is another song, nearly always", () => {
    const tries = SONGS.flatMap((song, i) => [7, 333].map((step) => ({ song, other: SONGS[(i + step) % SONGS.length]! })))
      .filter(({ song, other }) => song.title !== other.title && song.artist !== other.artist);
    const taken = tries.filter(({ song, other }) => judge({ title: other.title, artist: "" }, { title: song.title, artist: null }).title);
    expect(taken.length / tries.length).toBeLessThan(0.002);
  });
});
