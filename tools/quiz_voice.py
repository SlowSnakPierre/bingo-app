# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "faster-whisper",
#   "imageio-ffmpeg",
#   "numpy",
#   "nvidia-cublas-cu12; sys_platform != 'darwin'",
#   "nvidia-cudnn-cu12==9.*; sys_platform != 'darwin'",
# ]
# ///
"""Santa reads the questions of the quiz: from ElevenLabs, once, then without internet.

  pnpm quiz-voice text               write the texts to paste on the ElevenLabs site, in .voice/questions/
  pnpm quiz-voice text 9000          the same, with at most 9000 characters in each
  pnpm quiz-voice split              cut every MP3 put in that folder, whatever its name, into the game's files
  pnpm quiz-voice fetch VOICE_ID 1 5 with a paid account and its key: record texts 1 to 5, then cut them

Every text mixes the themes: the first ones are enough for an evening, as the quiz asks recorded questions first.
To save characters, the four letters are recorded once, from lettres.txt, and the questions are said without them: they are
put back in front of each choice when cutting. Recordings of the former texts, letters included, are still understood.
"""

import hashlib
import json
import os
import re
import subprocess
import sys
import time
import unicodedata
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
from difflib import SequenceMatcher
from itertools import combinations, zip_longest
from pathlib import Path
from statistics import median

import numpy as np

from voice import MODEL, ROOT, TONE, call

FOLDER = ROOT / ".voice/questions"
GAME = ROOT / "public/questions"
CUT_LIST = FOLDER / "decoupes.json"
# Every character is paid for, a line break too.
PAUSE = "[long pause]"
# Characters in a text, unless told otherwise: the site takes 10 000 at once.
LONGEST = 9_900
SOUNDS = (".mp3", ".wav", ".m4a")
# Of the recordings, once decoded to be listened to.
RATE = 16_000
# Share of the letters that must be recognised: names are often misspelt.
UNDERSTOOD = 0.6
# How far from the usual pace of the recording.
STEADY = 0.35
# Share of the time spent listening to a recording, the rest goes to cutting it.
LISTENING = 0.8
# Questions of the next text looked for at the end of a recording.
FILLING = 10
# Recorded once, then put in front of each choice.
LETTERS = "A. B. C. Ou D."
LETTER_FILES = [FOLDER / "lettres" / f"{n}.wav" for n in range(1, 5)]
# Seconds of silence put back between the pieces of a question: after the question, after a letter, after a choice.
GAPS = (0.45, 0.12, 0.35)

# Choices that give the answer away or sound alike when said: Santa reads only the question.
WRITTEN = {
    "Quel symbole appelle-t-on « arobase » ?",
    "Comment s'écrit le mot qui désigne la façon de recevoir un visiteur ?",
    "Quelle est la bonne orthographe de ce mot qui veut dire « au milieu de » ?",
    "Laquelle de ces orthographes est correcte en français ?",
    "Comment s'écrit le nom de cet animal à longue trompe ?",
    "Comment s'écrit le nombre 80 ?",
    "Quel est le pluriel de « chou » ?",
}

# What Santa says, the name of the file, and the parts to cut when the letters are to be put back.
Spoken = dict[str, tuple[str, list[str] | None]]


def sha(text: str) -> str:
    return hashlib.sha1(text.encode()).hexdigest()


def questions() -> Spoken:
    """Same order and same names in src/quiz/voice.ts."""
    themes = json.loads((ROOT / "src/quiz/questions.json").read_text(encoding="utf-8")).values()
    said: Spoken = {}
    # One of each theme in turn.
    for text, *choices, _note in (line for turn in zip_longest(*themes) for line in turn if line):
        a, b, c, d = choices = sorted(choices, key=lambda choice: sha(f"{text}|{choice}"))
        name = sha("|".join([text, *choices]))[:12]
        if text in WRITTEN:
            said[text] = (name, [text])
            continue
        said[f"{text} {a}, {b}, {c}, {d} ?"] = (name, [text, *choices])
        said[f"{text} A, {a}, B, {b}, C, {c}, ou D, {d} ?"] = (name, None)
    return said


def write_texts(longest: int = LONGEST) -> None:
    FOLDER.mkdir(parents=True, exist_ok=True)
    if any(file.suffix.lower() in SOUNDS and file.name not in already_cut() for file in FOLDER.iterdir()):
        sys.exit("Il y a des enregistrements à découper d'abord : pnpm quiz-voice split")
    for old in FOLDER.glob("texte-*.txt"):
        old.unlink()
    if not LETTER_FILES[0].exists():
        (FOLDER / "lettres.txt").write_text(f"{TONE}{LETTERS}\n", encoding="utf-8")
    texts: list[list[str]] = [[]]
    # Questions already in the game are left out, so that the ones to say again come first.
    for said, (name, parts) in questions().items():
        if parts is None or (GAME / f"{name}.ogg").exists():
            continue
        if len(script([*texts[-1], said])) > longest:
            texts.append([])
        texts[-1].append(said)
    for number, lines in enumerate(texts, 1):
        (FOLDER / f"texte-{number:03d}.txt").write_text(script(lines) + "\n", encoding="utf-8")
    print(f"{sum(map(len, texts))} questions, {len(texts)} textes dans {FOLDER}, {sum(len(script(t)) for t in texts)} caractères")


def script(lines: list[str]) -> str:
    # Once is enough: the whole text keeps the tone.
    return TONE + PAUSE.join(lines)


def read_text(file: Path) -> list[str]:
    return [line.replace(TONE, "").strip() for line in file.read_text(encoding="utf-8").split("[long pause]")]


def words(text: str) -> list[str]:
    plain = unicodedata.normalize("NFD", text.lower()).encode("ascii", "ignore").decode()
    return re.findall(r"[a-z0-9]+", plain)


def sound_of(word: str) -> str:
    """Close enough to compare a word with what was heard: endings that are not said, and double letters, are left out."""
    word = re.sub(r"(.)\1+", r"\1", word)
    return re.sub(r"(e?[sxtd]|e)$", "", word) if len(word) > 3 else word


def alike(a: list[str], b: list[str]) -> float:
    return SequenceMatcher(None, "".join(a), "".join(b), autojunk=False).ratio()


def weight(line: str) -> int:
    """How long it takes to say, in letters: « 1789 » is much longer than it looks, and each choice comes after a pause."""
    # « °C » is said « degrés Celsius », and a short symbol such as « Fe » letter by letter.
    line = line.replace("°C", "degrés Celsius")
    spelt = sum(3 * len(word) for word in re.findall(r"\b[A-Z][A-Za-z]?\b", line))
    return 20 + spelt + sum(5 if c.isdigit() else 1 for c in line if c.isalnum())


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


Piece = list[tuple[float, float]]


def cut(sound: np.ndarray, heard: Heard, lines: list[list[str]]) -> tuple[list[Piece | None], float]:
    """Where each line is said, part by part; None for the ones that are missing or badly said. Then where the first line begins."""
    wanted = [(word, i, k) for i, parts in enumerate(lines) for k, part in enumerate(parts) for word in words(part)]
    blocks = SequenceMatcher(
        None, [sound_of(word) for word, _, _ in wanted], [sound_of(word) for word, _, _ in heard], autojunk=False
    ).get_matching_blocks()
    found: dict[int, dict[int, list[int]]] = {}
    for block in blocks:
        for n in range(block.size):
            _, line, part = wanted[block.a + n]
            found.setdefault(line, {}).setdefault(part, []).append(block.b + n)
    present = sorted(found)
    if not present:
        return [None] * len(lines), 0.0
    first = lambda line: heard[min(found[line][min(found[line])])]
    last = lambda line: heard[found[line][max(found[line])][-1]]
    edges = [(0.0, longest_silence(sound, 0, first(present[0])[2])[1])]
    for line, following in zip(present, present[1:]):
        edges.append(longest_silence(sound, last(line)[1], first(following)[2]))
    edges.append((longest_silence(sound, last(present[-1])[1], len(sound) / RATE + 1)[0], 0.0))
    pieces: list[Piece | None] = [None] * len(lines)
    for n, line in enumerate(present):
        start, stop = edges[n][1], edges[n + 1][0]
        parts = found[line]
        if alike(words(" ".join(lines[line])), [word for word, a, b in heard if start < (a + b) / 2 < stop]) < UNDERSTOOD:
            continue
        piece = [(start, stop)] if len(lines[line]) == 1 else choices(sound, heard, parts, lines[line], start, stop)
        if piece and all(b - a > 0.15 for a, b in piece):
            pieces[line] = piece
    # Too short for its words, a line was cut off; too long, it holds a part of the next one.
    paces = [(piece[-1][1] - piece[0][0]) / weight(" ".join(parts)) if piece else 0.0 for piece, parts in zip(pieces, lines)]
    usual = median([pace for pace in paces if pace] or [1.0])
    return [piece if abs(pace / usual - 1) < STEADY else None for piece, pace in zip(pieces, paces)], edges[0][1]


def quiet_runs(sound: np.ndarray, start: float, stop: float) -> list[tuple[float, float]]:
    """The silences between these two moments, in seconds."""
    step = RATE // 100
    part = sound[int(start * RATE) : int(stop * RATE)]
    part = part[: len(part) // step * step].reshape(-1, step)
    quiet = [*(np.sqrt((part**2).mean(axis=1)) < 0.012), False]
    runs, since = [], None
    for i, silent in enumerate(quiet):
        if silent and since is None:
            since = i
        elif not silent and since is not None:
            runs.append((start + since / 100, start + i / 100))
            since = None
    return runs


def choices(sound: np.ndarray, heard: Heard, found: dict[int, list[int]], parts: list[str], start: float, stop: float) -> Piece | None:
    """The question, then each choice. A choice is often a short name that is misheard: the four cuts are chosen together,
    at pauses, so that each piece is as long as its words ask and holds the words heard for it."""
    runs = [run for run in quiet_runs(sound, start, stop) if run[1] - run[0] >= 0.05 and run[0] > start and run[1] < stop]
    if len(runs) < 4:
        return None
    weights = [weight(part) for part in parts]
    said = [((heard[i][1] + heard[i][2]) / 2, k) for k, indexes in found.items() for i in indexes]
    best, cuts = float("inf"), None
    for chosen in combinations(runs, 4):
        bounds = [start, *(x for run in chosen for x in run), stop]
        piece = list(zip(bounds[::2], bounds[1::2]))
        talk = sum(b - a for a, b in piece)
        pace = talk / sum(weights)
        cost = sum(((b - a) - w * pace) ** 2 / (0.3 * w * pace + 0.2) ** 2 for (a, b), w in zip(piece, weights))
        # A word heard in another piece than its own, and the shortness of the pauses chosen.
        cost += 4 * sum(not piece[k][0] - 0.05 <= at <= piece[k][1] + 0.05 for at, k in said)
        cost -= 8 * sum(b - a for a, b in chosen)
        if cost < best:
            best, cuts = cost, piece
    return cuts


def letters(sound: np.ndarray) -> Piece | None:
    """The four letters, cut at the three longest silences of their recording."""
    step = RATE // 100
    part = sound[: len(sound) // step * step].reshape(-1, step)
    loud = np.sqrt((part**2).mean(axis=1)) >= 0.012
    spoken = np.flatnonzero(loud)
    if len(spoken) == 0:
        return None
    runs, since = [], None
    for i in range(spoken[0], spoken[-1] + 1):
        if not loud[i] and since is None:
            since = i
        elif loud[i] and since is not None:
            runs.append((since, i))
            since = None
    longest = sorted(sorted(runs, key=lambda run: run[0] - run[1])[:3])
    if len(longest) < 3:
        return None
    bounds = [spoken[0], *(x for run in longest for x in run), spoken[-1] + 1]
    found = [(a / 100, b / 100) for a, b in zip(bounds[::2], bounds[1::2])]
    return found if all(0.08 < b - a < 1.5 for a, b in found) else None


def edge(a: float, b: float) -> tuple[float, float]:
    """A little of the silence around a piece, so that no sound is cut short."""
    return max(0.0, a - 0.06), b + 0.1


def keep_letters(source: Path, found: Piece) -> None:
    from imageio_ffmpeg import get_ffmpeg_exe

    LETTER_FILES[0].parent.mkdir(exist_ok=True)
    for file, (a, b) in zip(LETTER_FILES, found):
        a, b = edge(a, b)
        subprocess.run(
            [get_ffmpeg_exe(), "-y", "-loglevel", "error", "-i", str(source), "-af", f"atrim={a:.3f}:{b:.3f}",
             "-ar", "48000", "-ac", "1", str(file)],
            check=True,
        )


def save(source: Path, piece: Piece, name: str) -> None:
    """One file for the question, with the letters in front of the choices when they were said apart."""
    from imageio_ffmpeg import get_ffmpeg_exe

    after_question, after_letter, after_choice = GAPS
    # A piece of the recording, a letter, or a silence.
    order: list[tuple[float, float] | int | float] = [piece[0]]
    if len(piece) > 1:
        order.append(after_question)
        for n, choice in enumerate(piece[1:]):
            order += [n + 1, after_letter, choice] + ([after_choice] if n < 3 else [])
    chains, labels = [], []
    for n, item in enumerate(order):
        if isinstance(item, float):
            chains.append(f"aevalsrc=0:d={item}:s=48000[p{n}]")
        elif isinstance(item, int):
            chains.append(f"[{item}:a]aresample=48000,aformat=channel_layouts=mono[p{n}]")
        else:
            a, b = edge(*item)
            chains.append(f"[0:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=mono[p{n}]")
        labels.append(f"[p{n}]")
    graph = ";".join(chains) + f";{''.join(labels)}concat=n={len(labels)}:v=0:a=1,loudnorm=I=-16:TP=-1.5,aresample=48000[out]"
    inputs = [str(source), *(str(file) for file in LETTER_FILES)] if len(piece) > 1 else [str(source)]
    subprocess.run(
        [get_ffmpeg_exe(), "-y", "-loglevel", "error", *(x for file in inputs for x in ("-i", file)), "-filter_complex", graph,
         "-map", "[out]", "-ac", "1", "-c:a", "libopus", "-b:a", "32k", str(GAME / f"{name}.ogg")],
        check=True,
    )


def listener():
    """On an NVIDIA card when there is one, ten times faster; else on the processor."""
    import ctypes
    import glob

    from faster_whisper import WhisperModel

    try:
        import nvidia.cublas.lib
        import nvidia.cudnn.lib

        # The card's libraries come as Python packages, out of the loader's sight.
        for folder in (nvidia.cublas.lib.__path__[0], nvidia.cudnn.lib.__path__[0]):
            for library in sorted(glob.glob(os.path.join(folder, "lib*.so*"))):
                ctypes.CDLL(library, mode=ctypes.RTLD_GLOBAL)
        model = WhisperModel("small", device="cuda", compute_type="float16")
        model.transcribe(np.zeros(RATE, np.float32), language="fr")
        return model
    except Exception:
        return WhisperModel("small", device="cpu", compute_type="int8")


def clock(seconds: float) -> str:
    return f"{int(seconds) // 60}:{int(seconds) % 60:02d}"


class Progress:
    """One bar for all the recordings to cut, each counting for its size, redrawn in place."""

    def __init__(self, files: list[Path]) -> None:
        self.files, self.total = files, sum(file.stat().st_size for file in files) or 1
        self.start, self.drawn, self.tty = time.monotonic(), 0.0, sys.stdout.isatty()

    def show(self, source: Path, part: float, detail: str) -> None:
        if source not in self.files:
            return
        index = self.files.index(source)
        share = (sum(file.stat().st_size for file in self.files[:index]) + part * source.stat().st_size) / self.total
        now = time.monotonic()
        # Often enough to follow, not so often that it slows anything down.
        if now - self.drawn < (0.5 if self.tty else 10) and part < 1:
            return
        self.drawn = now
        spent = now - self.start
        left = f", encore {clock(spent / share - spent)}" if share > 0.02 else ""
        filled = int(share * 30)
        line = f"[{'#' * filled}{'.' * (30 - filled)}] {share * 100:5.1f} %  fichier {index + 1}/{len(self.files)}, {detail}{left}"
        print(f"\r{line:<110}" if self.tty else line, end="" if self.tty else "\n", flush=True)

    def done(self) -> None:
        if self.tty:
            print(flush=True)


def already_cut() -> dict[str, int]:
    """Name and size of the recordings already in the game."""
    return json.loads(CUT_LIST.read_text()) if CUT_LIST.exists() else {}


def split() -> None:
    texts = {file.stem: read_text(file) for file in sorted(FOLDER.glob("texte-*.txt"))}
    # The shortest first: the letters are needed by all the others.
    recordings = sorted((file for file in FOLDER.iterdir() if file.suffix.lower() in SOUNDS), key=lambda file: file.stat().st_size)
    if not texts or not recordings:
        sys.exit(f"Il faut les textes et leurs enregistrements dans {FOLDER}.")
    GAME.mkdir(parents=True, exist_ok=True)
    names = questions()
    vocabulary = {name: set(words(" ".join(lines))) for name, lines in texts.items()}
    done = already_cut()
    model = None
    waiting = [file for file in recordings if done.get(file.name) != file.stat().st_size]
    bar = Progress(waiting)

    for source in recordings:
        if done.get(source.name) == source.stat().st_size:
            continue
        # Listens to the recording: its name does not matter, and a line that is missing cannot shift the next ones.
        sound = decode(source)
        if len(sound) < 20 * RATE:
            found = letters(sound)
            if found is None:
                print(f"{source.name} : les quatre lettres ne sont pas claires, à refaire avec lettres.txt.")
                continue
            keep_letters(source, found)
            print(f"{source.name} : les lettres A, B, C, ou D.", flush=True)
            done[source.name] = source.stat().st_size
            CUT_LIST.write_text(json.dumps(done))
            continue
        model = model or listener()
        segments, _ = model.transcribe(sound, language="fr", word_timestamps=True, condition_on_previous_text=False)
        heard: Heard = []
        for segment in segments:
            heard += [(word, said.start, said.end) for said in segment.words for word in words(said.word)]
            length = len(sound) / RATE
            bar.show(source, LISTENING * segment.end / length, f"écoute {clock(segment.end)} / {clock(length)}")
        said = {word for word, _, _ in heard}
        name = max(texts, key=lambda one: len(said & vocabulary[one]) / len(vocabulary[one]))
        # The start of the next text may follow, to fill the room left on the site.
        following = [one for one in texts if one > name]
        extra = texts[following[0]][:FILLING] if following else []
        lines = texts[name] + extra
        # The parts of each line: one for the former texts, the question and each choice for the others.
        parts = [(names[line][1] or [line]) if line in names else [line] for line in lines]
        if any(len(part) > 1 for part in parts) and not LETTER_FILES[-1].exists():
            print(f"{source.name} : il faut d'abord l'enregistrement de lettres.txt.")
            continue
        pieces = cut(sound, heard, parts)[0] if heard else [None] * len(lines)
        # One ffmpeg for each question, as many at once as the processor has cores.
        # A line corrected since it was recorded is of no use any more.
        wanted = [(piece, names[line][0]) for line, piece in zip(lines, pieces) if piece is not None and line in names]
        with ThreadPoolExecutor(os.cpu_count()) as pool:
            for n, _ in enumerate(as_completed([pool.submit(save, source, piece, name) for piece, name in wanted]), 1):
                bar.show(source, LISTENING + (1 - LISTENING) * n / len(wanted), f"découpage {n} / {len(wanted)} questions")
        bar.done()
        good = sum(piece is not None for piece in pieces)
        print(f"{source.name} : {name}, {good} questions", flush=True)
        for line, piece in list(zip(lines, pieces))[: len(lines) - len(extra)]:
            if piece is None:
                print(f"    à refaire : {line}")
        done[source.name] = source.stat().st_size
        CUT_LIST.write_text(json.dumps(done))
    files = {name for name, _ in names.values()}
    ready = sum(file.stem in files for file in GAME.glob("*.ogg"))
    print(f"{ready} questions sur {len(files)} ont leur voix. Pour refaire celles qui manquent : pnpm quiz-voice text")


def fetch(voice_id: str, first: int, last: int) -> None:
    for text in [FOLDER / "lettres.txt", *(FOLDER / f"texte-{number:03d}.txt" for number in range(first, last + 1))]:
        record = text.with_suffix(".mp3")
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
