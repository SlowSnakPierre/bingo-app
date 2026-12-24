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
    expect(judge({ title: "michael jackson bad", artist: "" }, { title: "Bad", artist: "Michael Jackson" })).toEqual({ title: true, artist: true });
    expect(judge({ title: "billie jean de michael", artist: "" }, { title: "Billie Jean", artist: "Michael Jackson" }).title).toBe(true);
  });

  it.each([
    ["connemara sardou", "Les lacs du Connemara", "Michel Sardou"], ["je ne regrette rien piaf", "Non, je ne regrette rien", "Édith Piaf"],
    ["harder better faster daft punk", "Harder, Better, Faster, Stronger", "Daft Punk"],
    ["sex machine james brown", "Get Up (I Feel Like Being a) Sex Machine", "James Brown"],
    ["c est comme une cigarette sylvie vartan", "L'amour c'est comme une cigarette", "Sylvie Vartan"],
  ])("with a part of the title and the artist: « %s »", (typed, wanted, by) =>
    expect(judge({ title: typed, artist: "" }, { title: wanted, artist: by })).toEqual({ title: true, artist: true }));

  it.each([
    ["la musique est bonne goldman", "Quand la musique est bonne", "Jean-Jacques Goldman"],
    ["noel est une ordure guy marchand", "Le Père Noël est une ordure", "Destinée, Guy Marchand"],
  ])("with short words in the title and the artist: « %s »", (typed, wanted, by) =>
    expect(judge({ title: typed, artist: "" }, { title: wanted, artist: by })).toEqual({ title: true, artist: true }));

  it.each([
    ["hapy pharrell williams", "Happy", "Pharrell Williams"], ["clwn soprano", "Clown", "Soprano"], ["fatih george michael", "Faith", "George Michael"],
    ["vneus shocking blue", "Venus", "Shocking Blue"], ["sugr maroon 5", "Sugar", "Maroon 5"], ["buge de la mc solaar", "Bouge de là", "MC Solaar"],
  ])("with a short title misspelled before the artist: « %s »", (typed, wanted, by) =>
    expect(judge({ title: typed, artist: "" }, { title: wanted, artist: by })).toEqual({ title: true, artist: true }));

  it.each([
    ["highway to hell acdc", "Highway to Hell", "AC/DC"], ["acdc highway to hell", "Highway to Hell", "AC/DC"], ["thunderstruck acdc", "Thunderstruck", "AC/DC"],
  ])("with an artist of short words glued: « %s »", (typed, wanted, by) =>
    expect(judge({ title: typed, artist: "" }, { title: wanted, artist: by })).toEqual({ title: true, artist: true }));

  it("with small words glued or apart, unlike the name", () => {
    expect([artist("frero de la vega", "Fréro Delavega"), artist("de la vega", "Fréro Delavega"), artist("lazarra", "La Zarra"), artist("dela soul", "De La Soul")])
      .toEqual([true, true, true, true]);
    const tries = [["le chant des sirenes frero de la vega", "Le chant des sirènes", "Fréro Delavega"], ["jen ai marre alizee", "J'en ai marre !", "Alizée"],
      ["jen ai marre alize", "J'en ai marre !", "Alizée"]] as const;
    for (const [typed, wanted, by] of tries) expect(judge({ title: typed, artist: "" }, { title: wanted, artist: by })).toEqual({ title: true, artist: true });
  });

  it("with a word written in full or in figures", () => {
    expect(judge({ title: "docteur house", artist: "" }, { title: "Dr House", artist: "Teardrop, Massive Attack" }).title).toBe(true);
    expect(judge({ title: "troisième sexe indochine", artist: "" }, { title: "3e sexe", artist: "Indochine" })).toEqual({ title: true, artist: true });
  });

  it.each([
    ["le 5eme element", "Le Cinquième Élément"], ["5ème élément", "Le Cinquième Élément"], ["le 5e element", "Le Cinquième Élément"],
    ["le 5ieme element", "Le Cinquième Élément"], ["le cinquieme element", "Le Cinquième Élément"], ["toute 1ere fois", "Toute première fois"],
  ])("with an ordinal in figures or in full: « %s »", (typed, wanted) => expect(title(typed, wanted)).toBe(true));

  it.each([
    ["happy christmas", "Happy Xmas (War Is Over)"], ["merry christmas everybody", "Merry Xmas Everybody"], ["all i want for xmas", "All I Want for Christmas Is You"],
    ["docteur who", "Doctor Who"], ["dr who", "Doctor Who"], ["docteur jones", "Doctor Jones"], ["dr jones", "Doctor Jones"],
  ])("with « Xmas » or « Christmas », « Dr », « Docteur » or « Doctor »: « %s »", (typed, wanted) => expect(title(typed, wanted)).toBe(true));

  it("with a slip on a small word", () => {
    expect(title("la casa del papel", "La casa de papel")).toBe(true);
    expect(title("la belle est la bete", "La Belle et la Bête")).toBe(true);
    expect(title("les rois dut monde", "Les rois du monde")).toBe(true);
  });

  it("but not when its small words make it another song", () => {
    const summertime = { title: "Summertime", artist: "DJ Jazzy Jeff & The Fresh Prince" };
    expect(judge({ title: "in the summertime", artist: "" }, summertime).title).toBe(false);
    expect(judge({ title: "summertime", artist: "" }, summertime).title).toBe(true);
    expect(title("c'est la vie", "Ma vie")).toBe(false);
    expect(title("par amour", "J'ai deux amours")).toBe(false);
  });

  it("but not when it is another title without its article", () => {
    expect(title("foule", "Roule")).toBe(false);
    expect(title("mamma", "Mamma Mia")).toBe(false);
    expect(title("roule", "Roule")).toBe(true);
    expect(title("livre dela jungle", "Le Livre de la jungle")).toBe(true);
    expect(title("reine ds neiges", "La Reine des neiges")).toBe(true);
  });

  it("but not when its last word is missing, even one that sounds short", () => {
    expect(title("if i had a", "If I Had a Hammer")).toBe(false);
  });

  it("but not when it stops before the word that tells", () => {
    for (const [typed, wanted] of [["la reine des", "La Reine des neiges"], ["le seigneur des", "Le Seigneur des anneaux"], ["la belle et la", "La Belle et la Bête"],
      ["vive le", "Vive le vent"], ["in the", "In the End"], ["eye of the", "Eye of the Tiger"], ["la vie en", "La vie en rose"]] as const)
      expect(title(typed, wanted)).toBe(false);
  });

  it("with « Xmas » and the artist", () => {
    expect(judge({ title: "merry xmas ed sheeran", artist: "" }, { title: "Merry Christmas", artist: "Ed Sheeran" })).toEqual({ title: true, artist: true });
  });

  it("with the short name of a song that is also the name of a film", () => {
    const named = (by: string) => SONGS.find((song) => song.artist === by)!;
    expect([judge({ title: "pretty woman", artist: "" }, named("Roy Orbison")).title, judge({ title: "pretty woman", artist: "" }, named("It Must Have Been Love, Roxette")).title])
      .toEqual([true, true]);
  });

  it("when it is nearer this song than another one that starts the same", () => {
    expect([title("jingle bell rock", "Jingle Bell Rock"), title("jingle bel rok", "Jingle Bell Rock"), title("jingle bells", "Jingle Bells"),
      title("jingle bell", "Jingle Bells")]).toEqual([true, true, true, true]);
  });

  it("with a short word that makes it another song of the catalogue", () => {
    const by = (typed: string, wanted: string) => judge({ title: typed, artist: "" }, SONGS.find((song) => song.title === wanted)!).title;
    expect([by("dragon ball z", "Dragon Ball Z"), by("dragon ball", "Dragon Ball"), by("shrek", "Shrek"), by("shrek 2", "Shrek 2"), by("vaiana", "Vaiana"),
      by("la boum", "La Boum"), by("la reine des neiges", "La Reine des neiges"), by("our house", "Our House"), by("jump", "Jump"), by("pump it", "Pump It")])
      .toEqual([true, true, true, true, true, true, true, true, true, true]);
  });

  it("with a short title typed as it sounds", () => {
    expect([title("yeah", "Yeah!"), title("yea", "Yeah!"), title("yeh", "Yeah!")]).toEqual([true, true, true]);
  });

  it("with the artist known by one name only, or by the surname", () => {
    expect([artist("sia", "Sia"), artist("dion", "Céline Dion"), artist("brel", "Jacques Brel"), artist("jackson", "The Jackson 5")]).toEqual([true, true, true, true]);
  });

  it.each([
    ["bonnie m", "Boney M."], ["peni", "Penny"], ["jenifer lopez", "Jennifer Lopez"], ["ani cordy", "Annie Cordy"],
  ])("with a doubled letter heard as one: « %s » for « %s »", (typed, wanted) => expect(artist(typed, wanted)).toBe(true));

  it("with the part of the artist that holds a comma or a « & »", () => {
    const [bronzes, future] = ["Sea, Sex and Sun, Serge Gainsbourg", "The Power of Love, Huey Lewis & The News"];
    expect([artist("sea sex and sun", bronzes), artist("gainsbourg", bronzes), artist("huey lewis and the news", future), artist("huey lewis & the news", future),
      artist("huey lewis", future), artist("the power of love", future)]).toEqual([true, true, true, true, true, true]);
  });

  it("with « number » or « numéro » for « No. »", () => {
    expect([title("mambo number 5", "Mambo No. 5"), title("mambo numero 5", "Mambo No. 5"), title("mambo no 5", "Mambo No. 5"), title("no one", "No One")])
      .toEqual([true, true, true, true]);
  });

  it("with a number written apart from the word it is glued to in the name", () => {
    expect([artist("one republic", "OneRepublic"), artist("onerepublic", "OneRepublic"), artist("1 republic", "OneRepublic")]).toEqual([true, true, true]);
    expect(judge({ title: "counting stars one republic", artist: "" }, { title: "Counting Stars", artist: "OneRepublic" })).toEqual({ title: true, artist: true });
  });

  it("with both singers of a duo, in another order or by their surnames", () => {
    const song = (wanted: string) => SONGS.find((one) => one.title === wanted)!;
    const tries = [["slimane et vitaa", "Avant toi"], ["oli et bigflo", "Dommage"], ["garfunkel et simon", "The Sound of Silence"], ["gosling et stone", "La La Land"],
      ["garou dion", "Sous le vent"]] as const;
    expect(tries.filter(([typed, wanted]) => !judge({ title: "", artist: typed }, song(wanted)).artist)).toEqual([]);
    expect(judge({ title: "sous le vent", artist: "celine dion et garou" }, song("Sous le vent"))).toEqual({ title: true, artist: true });
    expect(judge({ title: "avant toi slimane vitaa", artist: "" }, song("Avant toi"))).toEqual({ title: true, artist: true });
    expect(judge({ title: "", artist: "slimane et kendji" }, song("Avant toi")).artist).toBe(false);
  });

  it("with a spelling mistake in one singer's name, never a wrong singer beside the right one", () => {
    const song = (wanted: string) => SONGS.find((one) => one.title === wanted)!;
    const by = (typed: string, wanted: string) => judge({ title: "", artist: typed }, song(wanted)).artist;
    expect([by("david guetta et akon", "Titanium"), by("david guetta et usher", "Titanium"), by("david guetta et rihanna", "Titanium"),
      by("david guetta et sia", "Without You"), by("mark ronson et bruno mars", "APT.")]).toEqual([false, false, false, false, false]);
    const kept = [["david gueta et sia", "Titanium"], ["david guetta et sia", "Titanium"], ["sia david guetta", "Titanium"], ["david getta", "Titanium"],
      ["slimane et vitta", "Avant toi"], ["vitaa slimane", "Avant toi"], ["slimanne", "Avant toi"], ["rose et bruno mars", "APT."], ["bruno mard", "APT."],
      ["fredericks goldman jones", "Né en 17 à Leidenstadt"], ["jean jacques goldman", "Né en 17 à Leidenstadt"], ["jean jacques golman", "Né en 17 à Leidenstadt"],
      ["maitre gims", "Bella Ciao"], ["gims", "Bella Ciao"], ["grover washington junior", "Just the Two of Us"]] as const;
    expect(kept.filter(([typed, wanted]) => !by(typed, wanted))).toEqual([]);
    expect(judge({ title: "titanium david gueta et sia", artist: "" }, song("Titanium"))).toEqual({ title: true, artist: true });
  });

  it("with both singers joined by « avec » or « en duo avec »", () => {
    const song = (wanted: string) => SONGS.find((one) => one.title === wanted)!;
    const tries = [["gotye avec kimbra", "Somebody That I Used to Know"], ["simon avec garfunkel", "The Sound of Silence"], ["garou en duo avec celine dion", "Sous le vent"],
      ["bigflo avec oli", "Dommage"], ["don omar en duo avec lucenzo", "Danza Kuduro"], ["vitaa en duo avec slimane", "Avant toi"], ["bruno mars avec mark ronson", "Uptown Funk"], ["angele avec romeo elvis", "Tout oublier"]] as const;
    expect(tries.filter(([typed, wanted]) => !judge({ title: "", artist: typed }, song(wanted)).artist)).toEqual([]);
    expect(title("avec le temps", "Avec le temps")).toBe(true);
  });

  it("with either singer of a duet credited to both", () => {
    const song = (wanted: string) => SONGS.find((one) => one.title === wanted)!;
    const tries = [["bradley cooper", "Shallow"], ["lady gaga bradley cooper", "Shallow"], ["pitbull kesha", "Timber"], ["luis fonsi daddy yankee", "Despacito"],
      ["camila cabello", "Señorita"], ["rema selena gomez", "Calm Down"], ["jay z alicia keys", "Empire State of Mind"], ["post malone swae lee", "Sunflower"]] as const;
    expect(tries.filter(([typed, wanted]) => !judge({ title: "", artist: typed }, song(wanted)).artist)).toEqual([]);
  });

  it("with « je crois » or « peut-être » around it", () => {
    const song = (wanted: string) => SONGS.find((one) => one.title === wanted)!;
    expect(judge({ title: "l'eau vive je crois", artist: "beart" }, song("L'eau vive"))).toEqual({ title: true, artist: true });
    expect(judge({ title: "cargo peut etre", artist: "" }, song("Cargo")).title).toBe(true);
    expect(judge({ title: "", artist: "dalida je pense" }, song("Paroles paroles")).artist).toBe(true);
  });

  it("with « euh » or « je pense que c'est » in front", () => {
    const song = (wanted: string) => SONGS.find((one) => one.title === wanted)!;
    expect(judge({ title: "euh uprising", artist: "heu muse" }, song("Uprising"))).toEqual({ title: true, artist: true });
    expect(judge({ title: "je pense que c'est take me out", artist: "je crois que c'est franz ferdinand" }, song("Take Me Out"))).toEqual({ title: true, artist: true });
    expect(judge({ title: "euh je pense que c'est envole moi", artist: "" }, song("Envole-moi")).title).toBe(true);
  });

  it("with a slip that makes a word of the title a filler word", () => {
    expect([title("tarzan by", "Tarzan Boy"), title("hey je", "Hey Joe"), title("is moi", "Dis-moi"), title("etre nous", "Entre nous")])
      .toEqual([true, true, true, true]);
  });

  it("with a space slipped inside a number", () => {
    expect([title("summer2 015", "Summer 2015"), title("372 le matin", "37°2 le matin"), title("ulysse3 1", "Ulysse 31")]).toEqual([true, true, true]);
  });

  it("with a filler word that is in the title", () => {
    expect([title("que je t'aime", "Que je t'aime"), title("parce que c'est toi", "Parce que c'est toi"), title("c'est la vie", "C'est la vie"),
      title("je pense que c'est c'est la vie", "C'est la vie"), title("a b c", "ABC")]).toEqual([true, true, true, true, true]);
  });

  it("but not with only the common words and a letter of it", () => {
    expect(title("santa claus", "Zat You, Santa Claus?")).toBe(false);
  });

  it("with the official title of a film in full", () => {
    expect([title("blanche neige et les sept nains", "Blanche-Neige (et les Sept Nains)"), title("blanche neige", "Blanche-Neige (et les Sept Nains)")]).toEqual([true, true]);
  });

  it("with the spoken word for « M. » or « Pt. »", () => {
    expect([artist("matt pokora", "M. Pokora"), artist("m pokora", "M. Pokora"), title("oxygene partie 4", "Oxygène, Pt. 4"), title("another brick in the wall part 2", "Another Brick in the Wall, Pt. 2")])
      .toEqual([true, true, true, true]);
  });

  it("with the spoken word for « + », « Mr. » or « Cie »", () => {
    expect([title("toi plus moi", "Toi + Moi"), title("toi + moi", "Toi + Moi"), title("mister vain", "Mr. Vain"), title("mr vain", "Mr. Vain"),
      title("monstres et compagnie", "Monstres et Cie"), artist("mister oizo", "Mr. Oizo")]).toEqual([true, true, true, true, true, true]);
    expect([title("mister", "Mr. Vain"), title("toi plus", "Toi + Moi"), title("plus moi", "Toi + Moi")]).toEqual([false, false, false]);
  });

  it("with a part of a title whose words are said again", () => {
    expect(title("et moi et moi", "Et moi, et moi, et moi")).toBe(true);
  });

  it.each([
    ["summer of sixty nine", "Summer of '69"], ["noel soixante dix", "Noël 70"], ["k deux mille", "K 2000"], ["ulysse trente et un", "Ulysse 31"],
    ["vingt trois decembre", "23 décembre"], ["quatre vingt dix neuf luftballons", "99 Luftballons"], ["ne en dix sept a leidenstadt", "Né en 17 à Leidenstadt"],
  ])("with a number of several words written in full: « %s »", (typed, wanted) => expect(title(typed, wanted)).toBe(true));

  it("with an artist whose number is written in full", () => {
    expect([artist("cent treize", "113"), artist("eiffel sixty five", "Eiffel 65")]).toEqual([true, true]);
  });

  it("with the words of a title said again only once", () => {
    const wanted = "Let It Snow! Let It Snow! Let It Snow!";
    expect([title("let it snow", wanted), title("let it snow let it snow let it snow", wanted), title("let it snaw", wanted)]).toEqual([true, true, true]);
  });

  it("with the whole title, or without its brackets", () => {
    const wanted = "Happy Xmas (War Is Over)";
    expect([title("happy xmas war is over", wanted), title("happy xmas", wanted)]).toEqual([true, true]);
  });

  it("when typed exactly, for every song of the catalogue", () => {
    expect(SONGS.filter((song) => { const { title, artist } = judge({ title: song.title, artist: song.artist ?? "" }, song); return !title || (song.artist !== null && !artist); })).toEqual([]);
  });
});

describe("a typed answer is wrong", () => {
  it.each([
    ["", "Bad"], ["dad", "Bad"], ["moi", "Envole-moi"], ["je", "Je veux"], ["thriller", "Billie Jean"], ["la", "La vie en rose"], ["noel", "Petit papa Noël"],
    ["christmas", "Last Christmas"], ["christmas", "White Christmas"], ["merry christmas", "The Christmas Song"],
  ])("« %s » for « %s »", (typed, wanted) => expect(title(typed, wanted)).toBe(false));

  it.each([
    ["michael", "Michael Jackson"], ["jean", "Jean-Jacques Goldman"], ["jean jacques", "Jean-Jacques Goldman"], ["jacques", "Jacques Brel"], ["celine", "Céline Dion"],
    ["les", "Les Inconnus"], ["patrick bruel", "Jacques Brel"], ["michael jackson", "Eddy Mitchell"],
  ])(
    "« %s » for « %s »", (typed, wanted) => expect(artist(typed, wanted)).toBe(false));

  it("when it is a list of guesses", () => {
    expect(artist("goldman sardou dion cabrel hallyday piaf aznavour brel", "Johnny Hallyday")).toBe(false);
    expect(artist("goldman sardou dion cabrel hallyday piaf", "Johnny Hallyday")).toBe(false);
    expect(artist("sardou ou goldman", "Michel Sardou")).toBe(false);
    expect([artist("acdc queen", "AC/DC"), artist("lazarra sardou goldman", "La Zarra"), artist("kendji frero de la vega", "Fréro Delavega")])
      .toEqual([false, false, false]);
    expect(title("bad thriller beat it billie jean", "Billie Jean")).toBe(false);
    expect(judge({ title: "billie jean thriller", artist: "" }, { title: "Billie Jean", artist: "Michael Jackson" }).title).toBe(false);
    expect(judge({ title: "connemara sardou goldman", artist: "" }, { title: "Les lacs du Connemara", artist: "Michel Sardou" }))
      .toEqual({ title: false, artist: false });
  });

  it("when a Christmas word is only in the name of the artist", () => {
    const tries = [["joyeux noel", "L'as-tu vu ?", null], ["petit papa noel", "L'as-tu vu ?", null], ["i will always love you", "Christmas (Baby Please Come Home)", "Darlene Love"]] as const;
    for (const [typed, wanted, by] of tries) expect(judge({ title: typed, artist: "" }, { title: wanted, artist: by })).toEqual({ title: false, artist: false });
    expect(artist("love", "Darlene Love")).toBe(false);
  });

  it("when a word more stands beside the name", () => {
    const tries = [
      ["candy rock around the clock", "Rock Around the Clock", "Bill Haley & His Comets"], ["hello rock around the clock", "Rock Around the Clock", "Bill Haley & His Comets"],
      ["happy total eclipse of the heart", "Total Eclipse of the Heart", "Bonnie Tyler"], ["angie never gonna give you up", "Never Gonna Give You Up", "Rick Astley"],
      ["roar sultans of swing", "Sultans of Swing", "Dire Straits"], ["abba michael jackson", "Smooth Criminal", "Michael Jackson"],
      ["toto alanis morissette", "Ironic", "Alanis Morissette"], ["abba creedence clearwater revival", "Have You Ever Seen the Rain", "Creedence Clearwater Revival"],
    ] as const;
    for (const [typed, wanted, by] of tries) expect(judge({ title: typed, artist: "" }, { title: wanted, artist: by })).toEqual({ title: false, artist: false });
  });

  it("when it is the name of the artist, for the title", () => {
    const song = { title: "The Chipmunk Song", artist: "Alvin and the Chipmunks" };
    expect([judge({ title: "chipmunks", artist: "" }, song), judge({ title: "alvin and the chipmunks", artist: "" }, song)])
      .toEqual([{ title: false, artist: true }, { title: false, artist: true }]);
    expect(judge({ title: "the chipmunk song", artist: "" }, song).title).toBe(true);
  });

  it("when it is the title of another song that starts the same", () => {
    expect(title("jingle bells", "Jingle Bell Rock")).toBe(false);
    expect(title("jingle bell rock", "Jingle Bells")).toBe(false);
    expect(title("jingle bell", "Jingle Bell Rock")).toBe(false);
    expect(judge({ title: "jingle bells bobby helms", artist: "" }, { title: "Jingle Bell Rock", artist: "Bobby Helms" }).title).toBe(false);
  });

  it("when a short word makes it another song of the catalogue", () => {
    const by = (typed: string, wanted: string, artist: string) => judge({ title: typed, artist: "" }, { title: wanted, artist }).title;
    const tries = [
      ["dragon ball", "Dragon Ball Z", "Ariane"], ["dragon ball ariane", "Dragon Ball Z", "Ariane"], ["dragon ball z", "Dragon Ball", "Ariane"],
      ["shrek 2", "Shrek", "All Star, Smash Mouth"], ["shrek 2 smash mouth", "Shrek", "All Star, Smash Mouth"], ["vaiana 2", "Vaiana", "Le bleu lumière"],
      ["la boum 2", "La Boum", "Reality, Richard Sanderson"], ["la reine des neiges 2", "La Reine des neiges", "Libérée, délivrée"],
      ["dr house", "Our House", "Madness"], ["pump it", "Jump", "Van Halen"], ["so what", "Le chat", "Pow woW"],
    ] as const;
    expect(tries.filter(([typed, wanted, artist]) => by(typed, wanted, artist))).toEqual([]);
  });

  it.each([
    ["je pense que c'est christmas", "Last Christmas"], ["euh c est christmas", "Last Christmas"], ["euh heu to", "Highway to Hell"],
    ["euh heu paix", "Rue de la paix"], ["euh c'est bomb", "Sex Bomb"], ["c'est the", "The Best"], ["je pense que c'est stop", "Can't Stop"],
    ["the peut etre", "The Power"], ["la reine des peut etre", "La Reine des neiges"], ["la reine des je crois", "La Reine des neiges"], ["robin je crois", "Robin des Bois"],
  ])("when filler words make up the rest of the title: « %s » for « %s »", (typed, wanted) => expect(title(typed, wanted)).toBe(false));

  it.each([
    ["j'ai vingt ans", "J'ai dix ans"], ["mambo number 6", "Mambo No. 5"], ["another brick in the wall part 3", "Another Brick in the Wall, Pt. 2"],
    ["98 luftballons", "99 Luftballons"],
  ])("when a number is wrong: « %s » for « %s »", (typed, wanted) => expect(title(typed, wanted)).toBe(false));

  it("when « Xmas » or « Christmas » is alone", () => {
    expect([title("xmas", "Happy Xmas (War Is Over)"), title("christmas", "Happy Xmas (War Is Over)"), title("xmas", "Merry Xmas Everybody")]).toEqual([false, false, false]);
  });

  it("when it is another song that only sounds the same", () => {
    expect([title("believer", "Believe"), title("believe", "Believer")]).toEqual([false, false]);
  });

  it("when it is the word « générique », for a cartoon", () => {
    expect(SONGS.filter((song) => { const { title, artist } = judge({ title: "generique", artist: "" }, song); return title || artist; })).toEqual([]);
  });

  it.each([
    ["la reine des neiges", "Je voudrais un bonhomme de neige"], ["la belle et la bete", "C'est la fête"], ["le bossu de notre dame", "Les cloches de Notre-Dame"],
    ["brice de nice", "Le Casse de Brice"], ["peppa pig", "C'est Peppa Pig"], ["il etait une fois la vie", "Hymne à la vie, Michel Legrand"],
  ])("when it is the film, for the song named as its artist: « %s »", (typed, by) =>
    expect(judge({ title: typed, artist: "" }, SONGS.find((song) => song.artist === by)!)).toEqual({ title: true, artist: false }));

  it("when one letter only sounds like the title", () => {
    expect([title("y", "Yeah!"), title("i", "Yeah!")]).toEqual([false, false]);
  });

  it("when it is another song, nearly always", () => {
    const tries = SONGS.flatMap((song, i) => [7, 333].map((step) => ({ song, other: SONGS[(i + step) % SONGS.length]! })))
      .filter(({ song, other }) => song.title !== other.title && song.artist !== other.artist);
    const taken = tries.filter(({ song, other }) => judge({ title: other.title, artist: "" }, { title: song.title, artist: null }).title);
    expect(taken.length / tries.length).toBeLessThan(0.002);
  });
});
