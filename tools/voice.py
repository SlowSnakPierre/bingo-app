# /// script
# requires-python = ">=3.11"
# dependencies = ["imageio-ffmpeg"]
# ///
"""Gets the announcements from ElevenLabs, once: the game then plays them without internet.

The key is read from ELEVENLABS_API_KEY in .env.local.

With a free account, library voices only work on the ElevenLabs site:
  pnpm voice text                    write the 4 texts to paste there, in .voice/
  pnpm voice split 1 FILE.mp3        cut the recording of text 1 into the game's files

With a paid account, the key does everything:
  pnpm voice list                    the French voices a free account may use
  pnpm voice try VOICE_ID            a few numbers with that voice, in .voice/VOICE_ID/
  pnpm voice fetch VOICE_ID          the 90 numbers, then put them in the game
  pnpm voice fetch VOICE_ID 45 72    redo only these numbers
"""

import json
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = "https://api.elevenlabs.io"
MODEL = "eleven_v4"
TONE = "[jolly Santa Claus, warm and hearty, smiling, enthusiastic, clear articulation]"
SAMPLES = (22, 45, 72, 90)
PARTS = {1: range(1, 31), 2: range(31, 61), 3: range(61, 91)}
# What Santa says besides the numbers (text 4). Commas inside: a full stop could be taken for a cut.
LINES = {
    "start-1": "Ho ho ho, bienvenue au loto de Noël, à vos cartons !",
    "chinese-1": "Ho ho ho, place au loto chinois, si votre numéro sort, je ramasse votre carton !",
    "roll-1": "Ho ho ho, ça tourne, ça tourne !",
    "roll-2": "Voyons voir ce que j'ai dans ma hotte !",
    "roll-3": "Allez, un bon coup de manivelle !",
    "roll-4": "Ho ho ho, et la prochaine boule est…",
    "roll-5": "[chuckles] Mes lutins ont bien mélangé !",
    "roll-6": "Attention, la boule arrive !",
    "roll-7": "Alors, qui a été sage cette année ?",
    "roll-8": "Ouvrez grand les oreilles !",
    "roll-9": "Par ma barbe, ça chauffe !",
    "roll-10": "[chuckles] Mes rennes croisent les sabots pour vous !",
    "roll-11": "Ho ho ho, regardez bien vos cartons !",
    "roll-12": "Hop là, on mélange tout ça !",
    "win-1": "[laughs] Ho ho ho, bravo, quelle chance !",
    "win-2": "Ho ho ho, félicitations !",
    "win-3": "[chuckles] Et voilà, un cadeau de moins dans ma hotte !",
    "win-4": "Ho ho ho, ça, c'est un beau carton !",
}
UNITS = (
    "zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize"
).split()
TENS = {2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante"}


def words(n: int) -> str:
    if n <= 16:
        return UNITS[n]
    if n < 20:
        return f"dix-{UNITS[n - 10]}"
    if n >= 80:
        return "quatre-vingts" if n == 80 else f"quatre-vingt-{words(n - 80)}"
    ten = min(n // 10, 6)
    rest = n - ten * 10
    if rest == 0:
        return TENS[ten]
    return f"{TENS[ten]}{' et ' if rest in (1, 11) else '-'}{words(rest)}"


def phrase(n: int) -> str:
    """Above ten, the digits follow: 'soixante-six' and 'soixante-seize' sound alike in a noisy room."""
    if n <= 10:
        return f"Le {words(n)} !"
    if n == 11:
        return "Le onze, deux fois le un !"  # "un un et un un" would be gibberish
    return f"Le {words(n)}, un {words(n // 10)} et un {words(n % 10)} !"


def api_key() -> str:
    env = ROOT / ".env.local"
    found = re.search(r"^ELEVENLABS_API_KEY=[\"']?([^\"'\s]+)", env.read_text(), re.M) if env.exists() else None
    if not found:
        sys.exit("Il manque la clé : remplis ELEVENLABS_API_KEY dans .env.local.")
    return found[1]


def call(path: str, body: dict | None = None, timeout: int = 60) -> bytes:
    request = urllib.request.Request(
        API + path,
        data=json.dumps(body).encode() if body else None,
        headers={"xi-api-key": api_key(), "Content-Type": "application/json", "User-Agent": "loto-voice"},
    )
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.read()
    except urllib.error.HTTPError as error:
        sys.exit(f"ElevenLabs a refusé ({error.code}) : {error.read().decode(errors='replace')[:400]}")


def list_voices() -> None:
    query = urllib.parse.urlencode({"language": "fr", "page_size": 100})
    for voice in json.loads(call(f"/v1/shared-voices?{query}"))["voices"]:
        if voice["free_users_allowed"]:
            print(voice["voice_id"], voice["name"], voice.get("gender"), voice.get("age"),
                  voice.get("accent"), voice.get("preview_url"), sep=" | ")


def download(voice_id: str, balls: tuple[int, ...] | range, redo: bool = False) -> Path:
    """Keeps what is already there, so that a run cut short is not paid for twice."""
    folder = ROOT / ".voice" / voice_id
    folder.mkdir(parents=True, exist_ok=True)
    for ball in balls:
        file = folder / f"{ball:02d}.mp3"
        if file.exists() and not redo:
            continue
        body = {"text": f"{TONE} {phrase(ball)}", "model_id": MODEL, "language_code": "fr"}
        file.write_bytes(call(f"/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128", body))
        print(ball, phrase(ball), flush=True)
    return folder


def fetch(voice_id: str, balls: list[int]) -> None:
    if balls:
        download(voice_id, tuple(balls), redo=True)
    folder = download(voice_id, range(1, 91))
    # Only a complete set reaches the game: never two voices mixed.
    for ball in range(1, 91):
        shutil.copy(folder / f"{ball:02d}.mp3", ROOT / "public/voice")
    print("Les 90 annonces sont dans le jeu.")


def clips(part: int) -> dict[str, str]:
    """File name and words of each announcement of a text."""
    return LINES if part == 4 else {f"{n:02d}": phrase(n) for n in PARTS[part]}


def write_texts() -> None:
    folder = ROOT / ".voice"
    folder.mkdir(exist_ok=True)
    for part in (*PARTS, 4):
        # The tone is said again every ten numbers, so that it does not fade along the way.
        lines = [f"{TONE} {said}" if i % 10 == 0 else said for i, said in enumerate(clips(part).values())]
        text = "\n\n[long pause]\n\n".join(lines)
        (folder / f"texte-{part}.txt").write_text(text + "\n", encoding="utf-8")
    print(f"4 textes écrits dans {folder}")


def cut_points(silences: list[tuple[float, float]], pieces: int) -> list[tuple[float, float]]:
    """The longest silences are the ones between two balls; refuse when that is not clear-cut."""
    ranked = sorted(silences, key=lambda s: s[1] - s[0], reverse=True)
    kept, others = ranked[: pieces - 1], ranked[pieces - 1 :]
    if len(kept) < pieces - 1:
        sys.exit(f"Seulement {len(kept) + 1} annonces trouvées sur {pieces} : enregistrement incomplet ?")
    if others:
        shortest, longest = kept[-1][1] - kept[-1][0], others[0][1] - others[0][0]
        if shortest < 1.3 * longest:
            sys.exit(f"Découpe incertaine (pauses de {shortest:.2f} s et {longest:.2f} s) : regénère ce texte.")
    return sorted(kept)


def split(part: int, source: Path) -> None:
    from imageio_ffmpeg import get_ffmpeg_exe

    ffmpeg, names = get_ffmpeg_exe(), list(clips(part))
    log = subprocess.run(
        [ffmpeg, "-hide_banner", "-i", str(source), "-af", "silencedetect=noise=-38dB:d=0.15", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    ).stderr
    h, m, s = re.search(r"Duration: (\d+):(\d+):([\d.]+)", log).groups()
    total = int(h) * 3600 + int(m) * 60 + float(s)
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", log)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    silences = list(zip(starts, ends + [total]))
    begin = silences[0][1] if silences and silences[0][0] <= 0.05 else 0.0
    end = silences[-1][0] if silences and silences[-1][1] >= total - 0.05 else total
    cuts = cut_points([x for x in silences if x[0] > begin and x[1] < end], len(names))
    edges = [begin, *(t for cut in cuts for t in cut), end]
    for i, name in enumerate(names):
        start, stop = max(0.0, edges[2 * i] - 0.08), min(total, edges[2 * i + 1] + 0.15)
        subprocess.run(
            [ffmpeg, "-y", "-loglevel", "error", "-i", str(source), "-ss", f"{start:.3f}", "-to", f"{stop:.3f}",
             "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "44100", "-ac", "1", "-b:a", "128k",
             str(ROOT / f"public/voice/{name}.mp3")],
            check=True,
        )
    print(f"{len(names)} annonces dans le jeu ({names[0]} à {names[-1]})")


if __name__ == "__main__":
    match sys.argv[1:]:
        case ["text"]:
            write_texts()
        case ["split", "1" | "2" | "3" | "4" as part, file] if Path(file).is_file():
            split(int(part), Path(file))
        case ["list"]:
            list_voices()
        case ["try", voice]:
            print(download(voice, SAMPLES))
        case ["fetch", voice, *numbers] if all(n.isdigit() and 1 <= int(n) <= 90 for n in numbers):
            fetch(voice, [int(n) for n in numbers])
        case _:
            sys.exit(__doc__)
