"""Cuts the animals' real voices out of free recordings, on a Mac, whose `afconvert` reads and writes them.

uv run --with numpy python art/voices.py RECORDINGS_DIR [NAME...]

RECORDINGS_DIR holds each recording as `<name>.<ext>`, fetched by hand from `CUTS[name].page`. A cut keeps the call as it
was recorded: only what lies below or above it and an even hiss are turned down. It writes the sounds, `voices.json` and
the licence text that goes out with the app.
"""

import json
import subprocess
import sys
import tempfile
import wave
from dataclasses import dataclass
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src/components/animals/voices"
LICENCES = ROOT / "public/licenses/animal-voices.txt"
SR = 32000
N = 1024
HOP = N // 4
GAP = 0.18

PD = "public domain"
CC0 = "CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/"
BY4 = "CC BY 4.0, https://creativecommons.org/licenses/by/4.0/"
BY3 = "CC BY 3.0, https://creativecommons.org/licenses/by/3.0/"
SA3 = "CC BY-SA 3.0, https://creativecommons.org/licenses/by-sa/3.0/"
COMMONS = "https://commons.wikimedia.org/wiki/File:"
GBIF = "https://www.gbif.org/occurrence/"


@dataclass
class Cut:
    """`parts` in seconds, the call's own band in Hz, and how far an even hiss is turned down (1 leaves it)."""

    parts: list[tuple[float, float]]
    band: tuple[int, int]
    hiss: float
    author: str
    licence: str
    page: str


CUTS = {
    "wolf": Cut([(3.3, 8.6)], (150, 12000), 1, "Retron at English Wikipedia", PD, COMMONS + "Rallying.ogg"),
    "fox": Cut([(4.75, 5.6), (10.1, 11.4)], (500, 9000), 0.25, "Alison JC Brown", CC0, GBIF + "6869393132"),
    "moose": Cut([(2.7, 3.55), (9.15, 10.2)], (90, 7000), 0.4, "Linda Lötjönen", BY4, GBIF + "4908932979"),
    "bear": Cut([(4.9, 8.5)], (70, 9000), 0.4, "NPS & MSU Acoustic Atlas / Jennifer Jerrett", PD,
                COMMONS + "Yellowstone_sound_library_-_Grizzly_Bears_Roar_-_001.mp3"),
    "lynx": Cut([(0.35, 4.9)], (450, 5000), 0.2, "Aurelijus Narbutas", BY4, GBIF + "6185364128"),
    "boar": Cut([(48.05, 48.45), (48.65, 50.75)], (250, 7500), 0.2, "Patrascu Lucian-Marius", CC0, GBIF + "5935380743"),
    "roe-deer": Cut([(0.85, 1.75), (3.5, 4.5)], (350, 6500), 0.2, "euqirneto", CC0, GBIF + "3860074660"),
    "red-deer": Cut([(0.8, 5.2)], (150, 9000), 0.6, "Jugrü", SA3, COMMONS + "Hirsch_roehrt.ogg"),
    "squirrel": Cut([(4.7, 6.75), (8.2, 9.75)], (700, 10000), 0.25, "Slaven Kljucanin", BY4, GBIF + "6147422414"),
    "hedgehog": Cut([(1.0, 4.85)], (500, 12000), 0.3, "Justin Cormack", BY4, GBIF + "5087621130"),
    "owl": Cut([(96.75, 98.2), (102.7, 104.9)], (560, 3800), 0.12, "Alison JC Brown", CC0, GBIF + "6451541916"),
    "woodpecker": Cut([(9.8, 10.95), (9.8, 10.95)], (500, 4200), 0.2, "Alison JC Brown", CC0, GBIF + "6178566899"),
    "duck": Cut([(7.3, 10.75)], (450, 8000), 0.3, "Alison JC Brown", CC0, GBIF + "5140243771"),
    "frog": Cut([(2.4, 6.0)], (150, 8000), 0.7, "Rabe19", PD, COMMONS + "Grasfrosch_Paarungsrufe.OGG"),
    "tit": Cut([(0.4, 2.3)], (2300, 11000), 0.35, "Oona Räisänen (Mysid)", PD, COMMONS + "Parus_major.ogg"),
    "raven": Cut([(0.25, 5.3)], (300, 7000), 0.4, "National Park Service", PD,
                 COMMONS + "Common_Raven_Grand_Teton_National_Park.ogg"),
    "jay": Cut([(0.4, 1.0), (1.65, 2.6)], (900, 7000), 0.3, "Amada44", BY3, COMMONS + "Eichelhäher_ruf.ogg"),
    "crane": Cut([(17.7, 19.8), (26.7, 28.3)], (650, 5000), 0.12, "Hugo.arg", CC0, COMMONS + "Gervės.ogg"),
    "cuckoo": Cut([(1.05, 5.0)], (380, 2200), 0.25, "Σ64", BY3, COMMONS + "Cuculus_canorus_v01.ogg"),
    "crossbill": Cut([(2.95, 4.5)], (1700, 7000), 0.25, "Neil Clark", CC0, GBIF + "4847097518"),
    "bullfinch": Cut([(6.85, 8.7)], (2000, 3600), 0.1, "Andrejus Gaidamavičius", BY4, GBIF + "6131413517"),
    "rooster": Cut([(1.22, 3.1)], (700, 4600), 0.1, "Wich'yanan Limparungpatthanakij", BY4, GBIF + "3759659643"),
    "magpie": Cut([(1.98, 2.85), (32.3, 33.1)], (1400, 9000), 0.2, "Andrew Skotnicki", BY4, GBIF + "5938343679"),
    "hawk": Cut([(2.03, 3.98)], (900, 10000), 0.15, "Alvaro Ortiz Troncoso", SA3,
                COMMONS + "Accipiter_gentilis_-_Northern_Goshawk_XC396773.mp3"),
    "capercaillie": Cut([(5.05, 9.1)], (300, 10000), 0.3, "Jugrü", SA3, COMMONS + "Auerhahn.ogg"),
    "flying-squirrel": Cut([(0.1, 1.05)], (4300, 9500), 0.1, "Linda Lötjönen", BY4, GBIF + "4528070814"),
}


def read(path: Path) -> np.ndarray:
    with tempfile.TemporaryDirectory() as folder:
        plain = f"{folder}/plain.wav"
        subprocess.run(["afconvert", "-f", "WAVE", "-d", f"LEI16@{SR}", "-c", "1", str(path), plain], check=True)
        with wave.open(plain) as sound:
            return np.frombuffer(sound.readframes(sound.getnframes()), "<i2").astype(float) / 32768


def cleaned(x: np.ndarray, hiss_of: np.ndarray, cut: Cut) -> np.ndarray:
    """The band of the call, with what is always there turned down where nothing rises over it."""
    window = np.hanning(N + 1)[:-1]
    frames = lambda y: np.array([np.fft.rfft(y[i : i + N] * window) for i in range(0, len(y) - N, HOP)])
    padded = np.concatenate([np.zeros(N), x, np.zeros(N)])
    heard = frames(padded)
    hz = np.fft.rfftfreq(N, 1 / SR)
    low, high = cut.band
    band = 1 / (1 + (low / np.maximum(hz, 1)) ** 8) / (1 + (hz / high) ** 8)
    if cut.hiss < 1:
        hiss = np.median(np.abs(frames(hiss_of)), axis=0)
        over = np.abs(heard) / (hiss + 1e-9)
        # From twice to four times the hiss it opens; smoothed, so that no single bin rings on its own.
        gate = np.clip((over - 1.8) / 2.2, 0, 1)
        kernel = np.ones(5) / 5
        gate = np.apply_along_axis(lambda row: np.convolve(row, kernel, "same"), 1, gate)
        gate = np.apply_along_axis(lambda col: np.convolve(col, np.ones(7) / 7, "same"), 0, gate)
        band = band * (cut.hiss + (1 - cut.hiss) * np.clip(gate * 1.6, 0, 1))
    y = np.zeros(len(padded))
    for i, frame in enumerate(heard * band):
        y[i * HOP : i * HOP + N] += np.fft.irfft(frame) * window
    return y[N : N + len(x)] / 1.5


def faded(y: np.ndarray) -> np.ndarray:
    edge = int(0.05 * SR)
    y = y.copy()
    y[:edge] *= np.linspace(0, 1, edge)
    y[-edge:] *= np.linspace(1, 0, edge)
    return y


def loud(y: np.ndarray) -> np.ndarray:
    """As loud as the others by its loudest half second; peaks bend instead of breaking."""
    power = np.convolve(y**2, np.ones(SR // 4) / (SR // 4), "same")
    y = y * (0.2 / (np.sqrt(power.max()) + 1e-9))
    return np.tanh(y * 1.1) / 1.1


def make(name: str, folder: Path) -> float:
    cut = CUTS[name]
    x = read(next(folder.glob(f"{name}.*")))
    parts = [faded(cleaned(x[int(a * SR) : int(b * SR)], x, cut)) for a, b in cut.parts]
    # One of two calls that was farther off comes nearer to the other.
    top = max(np.sqrt((p**2).mean()) for p in parts)
    parts = [p * min(3, top / np.sqrt((p**2).mean())) for p in parts]
    y = parts[0]
    for part in parts[1:]:
        y = np.concatenate([y, np.zeros(int(GAP * SR)), part])
    y = loud(y)
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        plain = f"{temp}/{name}.wav"
        with wave.open(plain, "wb") as sound:
            sound.setnchannels(1)
            sound.setsampwidth(2)
            sound.setframerate(SR)
            sound.writeframes((np.clip(y, -1, 1) * 32000).astype("<i2").tobytes())
        subprocess.run(
            ["afconvert", "-f", "m4af", "-d", "aac", "-b", "56000", plain, str(OUT / f"{name}.m4a")], check=True
        )
    return round(len(y) / SR, 2)


def main() -> None:
    folder, names = Path(sys.argv[1]), sys.argv[2:] or list(CUTS)
    index = OUT / "voices.json"
    lengths = json.loads(index.read_text()) if index.exists() else {}
    for name in names:
        lengths[name] = make(name, folder)
        print(f"{name}: {lengths[name]} s")
    index.write_text(json.dumps({k: lengths[k] for k in sorted(lengths) if k in CUTS}, indent=2) + "\n")
    text = [
        "The voices of the animals are cut from these recordings. Each was shortened, its",
        "background was turned down and its loudness evened. A cut from a CC BY-SA recording is under the same licence.",
        "",
    ]
    for name in sorted(lengths):
        if name in CUTS:
            text += [name, f"  {CUTS[name].author}", f"  {CUTS[name].licence}", f"  {CUTS[name].page}", ""]
    LICENCES.write_text("\n".join(text).rstrip() + "\n")


main()
