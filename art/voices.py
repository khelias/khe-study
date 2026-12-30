"""Cuts the animals' real voices for the camps and Oma mets out of free recordings, on a Mac, whose `afconvert` reads and writes them.

uv run --with numpy python art/voices.py RECORDINGS_DIR [NAME...]

RECORDINGS_DIR holds each recording as `<name>.<ext>`, fetched by hand from `CUTS[name].page`. A cut is one
short call or a few: what is heard around it is taken out, its harsh top is turned down and a large animal is made
smaller. It writes the sounds, `voices.json` and the licence text that goes out with the app. Look at the spectrogram
before a new cut: the cleanest place of a recording may be somebody talking. The operator hears each before it goes out.
"""

import json
import subprocess
import sys
import tempfile
import wave
from dataclasses import dataclass
from itertools import combinations
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src/components/animals/voices"
LICENCES = ROOT / "public/licenses/animal-voices.txt"
SR = 44100
N = 2048
HOP = 512

PD = "public domain"
CC0 = "CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/"
BY4 = "CC BY 4.0, https://creativecommons.org/licenses/by/4.0/"
BY3 = "CC BY 3.0, https://creativecommons.org/licenses/by/3.0/"
SA3 = "CC BY-SA 3.0, https://creativecommons.org/licenses/by-sa/3.0/"
COMMONS = "https://commons.wikimedia.org/wiki/File:"
GBIF = "https://www.gbif.org/occurrence/"
INATURALIST = "https://www.inaturalist.org/observations/"


@dataclass
class Cut:
    """`calls` in seconds, each one alone; the band kept, in Hz, whose top takes the harshness off; how much faster it
    is played, which makes a large animal small; how hard the background is taken out; the silence between two calls."""

    calls: list[tuple[float, float]]
    band: tuple[int, int]
    speed: float
    over: float
    gap: float
    author: str
    licence: str
    page: str


CUTS = {
    "wolf": Cut([(45.5, 48.0)], (380, 1500), 1.6, 2, 0, "p_stipticus", BY4, GBIF + "6422910487"),
    "fox": Cut([(4.84, 5.3), (10.28, 10.82)], (300, 3000), 1.15, 2, 0.08, "Alison JC Brown", CC0, GBIF + "6869393132"),
    "moose": Cut([(2.76, 3.34), (9.18, 9.82)], (80, 2600), 1.2, 2, 0.1, "Linda Lötjönen", BY4, GBIF + "4908932979"),
    "lynx": Cut([(9.36, 10.32)], (300, 2800), 1.3, 2, 0, "Aurelijus Narbutas", BY4, GBIF + "6185364128"),
    "boar": Cut([(48.06, 48.44), (48.78, 49.4)], (150, 2400), 1.2, 2.2, 0.06, "Patrascu Lucian-Marius", CC0, GBIF + "5935380743"),
    "roe-deer": Cut([(0.86, 1.52)], (200, 2100), 1.2, 2, 0, "euqirneto", CC0, GBIF + "3860074660"),
    "red-deer": Cut([(5.78, 6.76)], (130, 1900), 1.25, 2.2, 0, "Jugrü", SA3, COMMONS + "Hirsch_roehrt.ogg"),
    "squirrel": Cut([(4.92, 5.08), (5.96, 6.12), (8.38, 8.6)], (600, 2300), 1.0, 2, 0.07, "Slaven Kljucanin", BY4, GBIF + "6147422414"),
    "hedgehog": Cut([(3.72, 3.9), (4.02, 4.24), (4.32, 4.48), (4.58, 4.8)], (300, 2800), 1.0, 2.4, 0.05, "Justin Cormack", BY4, GBIF + "5087621130"),
    "beaver": Cut([(0.38, 0.8), (3.75, 4.35)], (180, 1500), 1.15, 2, 0.06, "Andrejus Gaidamavičius", BY4, GBIF + "6918647886"),
    "marten": Cut([(24.35, 24.95), (25.95, 26.4)], (1200, 3200), 0.85, 2.2, 0.05, "Yves Bas", BY4, GBIF + "4535985021"),
    "otter": Cut([(4.24, 4.52), (5.66, 5.96)], (4400, 6200), 0.8, 2, 0.2, "Patrascu Lucian-Marius", CC0, INATURALIST + "188752225"),
    "owl": Cut([(103.15, 104.8)], (620, 1900), 1.05, 2.4, 0, "Alison JC Brown", CC0, GBIF + "6451541916"),
    "woodpecker": Cut([(9.88, 10.8)], (900, 2900), 1.0, 1.8, 0, "Alison JC Brown", CC0, GBIF + "6178566899"),
    "duck": Cut([(9.3, 9.5), (9.86, 10.06), (10.4, 10.62)], (900, 3000), 1.0, 2, 0.1, "Alison JC Brown", CC0, GBIF + "5140243771"),
    "rooster": Cut([(1.22, 2.85)], (300, 2500), 1.05, 2, 0, "Wich'yanan Limparungpatthanakij", BY4, GBIF + "3759659643"),
    "frog": Cut([(4.32, 4.86)], (180, 2200), 1.15, 1.6, 0, "Rabe19", PD, COMMONS + "Grasfrosch_Paarungsrufe.OGG"),
    "tit": Cut([(0.54, 1.42)], (2300, 6000), 0.92, 1.8, 0, "Oona Räisänen (Mysid)", PD, COMMONS + "Parus_major.ogg"),
    "raven": Cut([(3.38, 3.86), (4.46, 4.92)], (300, 2800), 1.1, 2, 0.1, "National Park Service", PD, COMMONS + "Common_Raven_Grand_Teton_National_Park.ogg"),
    "jay": Cut([(0.5, 0.88)], (500, 2000), 0.8, 2, 0, "Amada44", BY3, COMMONS + "Eichelhäher_ruf.ogg"),
    "crane": Cut([(17.8, 19.0)], (600, 2600), 1.0, 2.2, 0, "Hugo.arg", CC0, COMMONS + "Gervės.ogg"),
    "cuckoo": Cut([(1.3, 2.02), (2.86, 3.55)], (480, 1500), 1.0, 2.2, 0.16, "Σ64", BY3, COMMONS + "Cuculus_canorus_v01.ogg"),
    "crossbill": Cut([(3.0, 3.52), (3.98, 4.36)], (2000, 3800), 0.95, 2.4, 0.08, "Neil Clark", CC0, GBIF + "4847097518"),
    "bullfinch": Cut([(1.95, 2.2), (4.0, 4.2), (5.33, 5.55)], (1900, 3300), 0.95, 2.2, 0.22, "Andrejus Gaidamavičius", BY4, GBIF + "6131413517"),
}


def read(path: Path) -> np.ndarray:
    with tempfile.TemporaryDirectory() as folder:
        plain = f"{folder}/plain.wav"
        subprocess.run(["afconvert", "-f", "WAVE", "-d", f"LEI16@{SR}", "-c", "1", str(path), plain], check=True)
        with wave.open(plain) as sound:
            return np.frombuffer(sound.readframes(sound.getnframes()), "<i2").astype(float) / 32768


def smooth(x: np.ndarray, over: int, axis: int) -> np.ndarray:
    return np.apply_along_axis(lambda row: np.convolve(row, np.ones(over) / over, "same"), axis, x)


def cleaned(x: np.ndarray, start: float, end: float, cut: Cut) -> np.ndarray:
    """One call without what is heard around it, taken out pitch by pitch."""
    window = np.hanning(N)
    first, last = max(0, int((start - 1.2) * SR)), min(len(x), int((end + 1.2) * SR))
    near = np.pad(x[first:last], N)
    heard = np.fft.rfft(np.lib.stride_tricks.sliding_window_view(near, N)[::HOP] * window, axis=1)
    loud = np.abs(heard)
    at = (np.arange(len(loud)) * HOP - N / 2 + first) / SR
    around = loud[(at < start - 0.08) | (at > end + 0.1)]
    if len(around) <= 8:
        around = loud
    level = around.sum(1)
    around = around[level <= np.percentile(level, 60)]
    hiss = np.convolve(np.pad(np.sqrt((around**2).mean(0)), 6, "edge"), np.ones(13) / 13, "valid")
    # Smoothed, so that no single pitch rings on its own.
    keep = np.clip(1 - (cut.over * hiss / (loud + 1e-9)) ** 2, 0, 1)
    keep = smooth(smooth(keep, 5, 1), 5, 0) ** 1.6
    hz = np.maximum(np.fft.rfftfreq(N, 1 / SR), 1)
    low, high = cut.band
    keep *= 1 / (1 + (low / hz) ** 6) / (1 + (hz / high) ** 4)
    y, weight = np.zeros(len(near)), np.zeros(len(near))
    for i, frame in enumerate(np.fft.irfft(heard * keep, axis=1) * window):
        y[i * HOP : i * HOP + N] += frame
        weight[i * HOP : i * HOP + N] += window**2
    y = (y / np.maximum(weight, 1e-3))[N:-N]
    return y[int(start * SR) - first : int(end * SR) - first]


def soft(y: np.ndarray, speed: float) -> np.ndarray:
    """Faster, with soft ends, and evened, so that nothing barks out at a child."""
    y = np.interp(np.arange(0, len(y) - 1, speed), np.arange(len(y)), y)
    up, down = int(0.012 * SR), min(int(0.09 * SR), len(y) // 2)
    y[:up] *= np.linspace(0, 1, up)
    y[-down:] *= np.linspace(1, 0, down) ** 1.4
    level = np.sqrt(np.convolve(y * y, np.ones(1323) / 1323, "same"))
    y = y / np.maximum(level / level.max(), 0.2) ** 0.35
    return y / np.sqrt((y * y).mean())


def write(y: np.ndarray, to: Path, bits: int) -> None:
    with tempfile.TemporaryDirectory() as temp:
        plain = f"{temp}/plain.wav"
        with wave.open(plain, "wb") as sound:
            sound.setnchannels(1)
            sound.setsampwidth(2)
            sound.setframerate(SR)
            sound.writeframes((y * 32767).astype("<i2").tobytes())
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", str(bits), plain, str(to)], check=True)


def make(name: str, folder: Path) -> float:
    cut = CUTS[name]
    x = read(next(folder.glob(f"{name}.*")))
    silence = np.zeros(int(cut.gap * SR))
    y = np.concatenate([part for a, b in cut.calls for part in (silence, soft(cleaned(x, a, b, cut), cut.speed))])
    y = np.tanh(1.2 * y[len(silence) :] / np.percentile(np.abs(y), 99.7))
    y *= min(0.75 / np.abs(y).max(), 0.19 / np.sqrt((y[np.abs(y) > 0.05] ** 2).mean()))
    OUT.mkdir(parents=True, exist_ok=True)
    write(y, OUT / f"{name}.m4a", 64000)
    return round(len(y) / SR, 2)


ALIKE = 0.75


def tones(path: Path) -> np.ndarray:
    """How loud a voice is in each of the bands an ear tells apart, without the lows a phone does not play."""
    x = np.pad(read(path), 1024)
    loud = np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x, 1024)[::256] * np.hanning(1024), axis=1)) ** 2
    hz = np.fft.rfftfreq(1024, 1 / SR)
    band = (21.4 * np.log10(1 + 0.00437 * hz)).astype(int)
    ear = np.sqrt([loud[:, (band == b) & (hz >= 250)].sum() for b in range(42)])
    return ear / np.linalg.norm(ear)


def alike() -> list[list[str]]:
    """Voices so much of one tone that they are not told apart while both sound."""
    heard = {path.stem: tones(path) for path in sorted(OUT.glob("*.m4a"))}
    return [[a, b] for a, b in combinations(heard, 2) if heard[a] @ heard[b] >= ALIKE]


def main() -> None:
    folder, names = Path(sys.argv[1]), sys.argv[2:] or list(CUTS)
    index = OUT / "voices.json"
    lengths = json.loads(index.read_text()) if index.exists() else {}
    for name in names:
        lengths[name] = make(name, folder)
        print(f"{name}: {lengths[name]} s")
    index.write_text(json.dumps({k: lengths[k] for k in sorted(lengths) if k in CUTS}, indent=2) + "\n")
    (OUT / "alike.json").write_text("[\n" + ",\n".join(f"  {json.dumps(pair)}" for pair in alike()) + "\n]\n")
    text = [
        "The voices of the animals are cut from these recordings. Each was shortened, its",
        "background taken out, its harsh top turned down, its speed and loudness changed. The red deer's cut is under the licence of its recording.",
        "",
    ]
    for name in sorted(lengths):
        if name in CUTS:
            text += [name, f"  {CUTS[name].author}", f"  {CUTS[name].licence}", f"  {CUTS[name].page}", ""]
    LICENCES.write_text("\n".join(text).rstrip() + "\n")


if __name__ == "__main__":
    main()
