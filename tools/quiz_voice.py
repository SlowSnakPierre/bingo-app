# /// script
# requires-python = ">=3.11"
# dependencies = ["faster-whisper", "imageio-ffmpeg", "numpy"]
# ///
"""Santa reads the questions of the quiz: from ElevenLabs, once, then without internet.

  pnpm quiz-voice text               write the texts to paste on the ElevenLabs site, in .voice/questions/
  pnpm quiz-voice text 9000          the same, with at most 9000 characters in each
  pnpm quiz-voice split              cut every MP3 put in that folder, whatever its name, into the game's files
  pnpm quiz-voice fetch VOICE_ID 1 5 with a paid account and its key: record texts 1 to 5, then cut them

Every text mixes the themes: the first ones are enough for an evening, as the quiz asks recorded questions first.
"""

import hashlib
import json
import re
import subprocess
import sys
import unicodedata
import urllib.parse
from difflib import SequenceMatcher
from itertools import zip_longest
from pathlib import Path
from statistics import median

import numpy as np

from voice import MODEL, ROOT, TONE, call

FOLDER = ROOT / ".voice/questions"
GAME = ROOT / "public/questions"
CUT_LIST = FOLDER / "decoupes.json"
PAUSE = "\n\n[long pause]\n\n"
# The tone is said again now and then, so that it does not fade along the way.
TONE_EVERY = 15
# Characters in a text, unless told otherwise: the site takes 10 000 at once.
LONGEST = 9_900
SOUNDS = (".mp3", ".wav", ".m4a")
# Of the recordings, once decoded to be listened to.
RATE = 16_000
# Share of the letters that must be recognised: names are often misspelt.
UNDERSTOOD = 0.6
# How far from the usual pace of the recording.
STEADY = 0.35


def sha(text: str) -> str:
    return hashlib.sha1(text.encode()).hexdigest()


def questions() -> dict[str, str]:
    """What Santa says for each question, and the name of its file. Same order and same names in src/quiz/voice.ts."""
    themes = json.loads((ROOT / "src/quiz/questions.json").read_text(encoding="utf-8")).values()
    said = {}
    # One of each theme in turn.
    for text, *choices, _note in (line for turn in zip_longest(*themes) for line in turn if line):
        a, b, c, d = choices = sorted(choices, key=lambda choice: sha(f"{text}|{choice}"))
        said[f"{text} A, {a}, B, {b}, C, {c}, ou D, {d} ?"] = sha("|".join([text, *choices]))[:12]
    return said


def write_texts(longest: int = LONGEST) -> None:
    FOLDER.mkdir(parents=True, exist_ok=True)
    if any(file.suffix.lower() in SOUNDS and file.name not in already_cut() for file in FOLDER.iterdir()):
        sys.exit("Il y a des enregistrements à découper d'abord : pnpm quiz-voice split")
    for old in FOLDER.glob("texte-*.txt"):
        old.unlink()
    texts: list[list[str]] = [[]]
    for said, name in questions().items():
        if (GAME / f"{name}.ogg").exists():
            continue
        if len(script([*texts[-1], said])) > longest:
            texts.append([])
        texts[-1].append(said)
    for number, lines in enumerate(texts, 1):
        (FOLDER / f"texte-{number:03d}.txt").write_text(script(lines) + "\n", encoding="utf-8")
    print(f"{sum(map(len, texts))} questions, {len(texts)} textes dans {FOLDER}, {sum(len(script(t)) for t in texts)} caractères")


def script(lines: list[str]) -> str:
    return PAUSE.join(f"{TONE} {line}" if i % TONE_EVERY == 0 else line for i, line in enumerate(lines))


def read_text(file: Path) -> list[str]:
    return [line.replace(TONE, "").strip() for line in file.read_text(encoding="utf-8").split("[long pause]")]


def words(text: str) -> list[str]:
    plain = unicodedata.normalize("NFD", text.lower()).encode("ascii", "ignore").decode()
    return re.findall(r"[a-z0-9]+", plain)


def alike(a: list[str], b: list[str]) -> float:
    return SequenceMatcher(None, "".join(a), "".join(b), autojunk=False).ratio()


def weight(line: str) -> int:
    """How long it takes to say, in letters: « 1789 » is much longer than it looks, and each choice comes after a pause."""
    return 20 + sum(5 if c.isdigit() else 1 for c in line if c.isalnum())


def decode(source: Path) -> np.ndarray:
    from imageio_ffmpeg import get_ffmpeg_exe

    raw = subprocess.run(
        [get_ffmpeg_exe(), "-loglevel", "error", "-i", str(source), "-f", "s16le", "-ac", "1", "-ar", str(RATE), "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def longest_silence(sound: np.ndarray, start: float, stop: float) -> tuple[float, float]:
    """Between these two moments, in seconds."""
    step = RATE // 100
    part = sound[max(0, int(start * RATE)) : int(stop * RATE)]
    part = part[: len(part) // step * step].reshape(-1, step)
    quiet = np.sqrt((part**2).mean(axis=1)) < 0.012
    best, since = (0, 0), None
    for i, silent in enumerate([*quiet, False]):
        if silent and since is None:
            since = i
        elif not silent and since is not None:
            best, since = max(best, (since, i), key=lambda run: run[1] - run[0]), None
    return max(0.0, start) + best[0] / 100, max(0.0, start) + best[1] / 100


Heard = list[tuple[str, float, float]]


def cut(sound: np.ndarray, heard: Heard, lines: list[str]) -> list[tuple[float, float] | None]:
    """Where each line is said; None for the ones that are missing or badly said."""
    wanted = [(word, i) for i, line in enumerate(lines) for word in words(line)]
    blocks = SequenceMatcher(None, [word for word, _ in wanted], [word for word, _, _ in heard], autojunk=False).get_matching_blocks()
    found: dict[int, list[int]] = {}
    for block in blocks:
        for n in range(block.size):
            found.setdefault(wanted[block.a + n][1], []).append(block.b + n)
    present = sorted(found)
    edges = [(0.0, longest_silence(sound, 0, heard[found[present[0]][0]][2])[1])]
    for line, following in zip(present, present[1:]):
        edges.append(longest_silence(sound, heard[found[line][-1]][1], heard[found[following][0]][2]))
    edges.append((longest_silence(sound, heard[found[present[-1]][-1]][1], len(sound) / RATE + 1)[0], 0.0))
    pieces: list[tuple[float, float] | None] = [None] * len(lines)
    for n, line in enumerate(present):
        start, stop = edges[n][1], edges[n + 1][0]
        if alike(words(lines[line]), [word for word, a, b in heard if start < (a + b) / 2 < stop]) >= UNDERSTOOD:
            pieces[line] = (start, stop)
    # Too short for its words, a line was cut off; too long, it holds a part of the next one.
    paces = [(piece[1] - piece[0]) / weight(line) if piece else 0.0 for piece, line in zip(pieces, lines)]
    usual = median([pace for pace in paces if pace] or [1.0])
    return [piece if abs(pace / usual - 1) < STEADY else None for piece, pace in zip(pieces, paces)]


def already_cut() -> dict[str, int]:
    """Name and size of the recordings already in the game."""
    return json.loads(CUT_LIST.read_text()) if CUT_LIST.exists() else {}


def split() -> None:
    from faster_whisper import WhisperModel
    from imageio_ffmpeg import get_ffmpeg_exe

    texts = {file.stem: read_text(file) for file in sorted(FOLDER.glob("texte-*.txt"))}
    recordings = sorted(file for file in FOLDER.iterdir() if file.suffix.lower() in SOUNDS)
    if not texts or not recordings:
        sys.exit(f"Il faut les textes et leurs enregistrements dans {FOLDER}.")
    GAME.mkdir(parents=True, exist_ok=True)
    names = questions()
    vocabulary = {name: set(words(" ".join(lines))) for name, lines in texts.items()}
    done = already_cut()
    model = None
    for source in recordings:
        if done.get(source.name) == source.stat().st_size:
            continue
        # Listens to the recording: its name does not matter, and a line that is missing cannot shift the next ones.
        model = model or WhisperModel("small", device="cpu", compute_type="int8")
        sound = decode(source)
        segments, _ = model.transcribe(sound, language="fr", word_timestamps=True, condition_on_previous_text=False)
        heard: Heard = [(word, said.start, said.end) for segment in segments for said in segment.words for word in words(said.word)]
        said = {word for word, _, _ in heard}
        name = max(texts, key=lambda one: len(said & vocabulary[one]) / len(vocabulary[one]))
        pieces = cut(sound, heard, texts[name]) if heard else []
        for line, piece in zip(texts[name], pieces):
            # A line corrected since it was recorded is of no use any more.
            if piece is None or line not in names:
                continue
            subprocess.run(
                [get_ffmpeg_exe(), "-y", "-loglevel", "error", "-ss", f"{max(0.0, piece[0] - 0.08):.3f}", "-to", f"{piece[1] + 0.15:.3f}",
                 "-i", str(source), "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "48000", "-ac", "1", "-c:a", "libopus", "-b:a", "32k",
                 str(GAME / f"{names[line]}.ogg")],
                check=True,
            )
        good = sum(piece is not None for piece in pieces)
        print(f"{source.name} : {name}, {good} questions sur {len(texts[name])}", flush=True)
        for line, piece in zip(texts[name], pieces):
            if piece is None:
                print(f"    à refaire : {line}")
        done[source.name] = source.stat().st_size
        CUT_LIST.write_text(json.dumps(done))
    ready = sum(file.stem in names.values() for file in GAME.glob("*.ogg"))
    print(f"{ready} questions sur {len(names)} ont leur voix.")


def fetch(voice_id: str, first: int, last: int) -> None:
    for number in range(first, last + 1):
        text, record = FOLDER / f"texte-{number:03d}.txt", FOLDER / f"texte-{number:03d}.mp3"
        # What is already there is not paid for twice.
        if record.exists() or not text.exists():
            continue
        body = {"text": text.read_text(encoding="utf-8"), "model_id": MODEL, "language_code": "fr"}
        record.write_bytes(call(f"/v1/text-to-speech/{urllib.parse.quote(voice_id)}?output_format=mp3_44100_128", body, timeout=600))
        print(record.name, flush=True)
    split()


if __name__ == "__main__":
    match sys.argv[1:]:
        case ["text"]:
            write_texts()
        case ["text", longest] if longest.isdigit():
            write_texts(int(longest))
        case ["split"]:
            split()
        case ["fetch", voice, first, last] if first.isdigit() and last.isdigit():
            fetch(voice, int(first), int(last))
        case _:
            sys.exit(__doc__)
