"""Cuts the sound of an animal eating in the camp out of a free recording, on a Mac, whose `afconvert` reads and writes it:
uv run --with numpy python art/chew.py RECORDING

RECORDING is fetched by hand from `PAGE`. One bite and two chews of a rabbit: its lows and harsh top turned down, evened, and
as loud as `munch` beside it. The operator hears a new cut before it goes out."""

import sys
from pathlib import Path

import numpy as np

from voices import SR, read, write

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src/assets/sounds/chew.m4a"
LICENCE = ROOT / "public/licenses/chewing.txt"
AUTHOR, PAGE = "BeeProductive", "https://freesound.org/people/BeeProductive/sounds/389407/"
FROM, LASTS = 52.2, 0.62  # seconds
BAND = (300, 5200)  # Hz
LOUD, PEAK = 0.12, 0.6


def bite(x):
    """from just before the first crunch after `FROM`"""
    first = int(FROM * SR)
    level = np.convolve(np.abs(x[first : first + int(0.4 * SR)]), np.ones(441) / 441, "same")
    start = first + max(0, int(np.argmax(level > level.max() * 0.35)) - int(0.02 * SR))
    return x[start : start + int(LASTS * SR)]


def soft(y):
    low, high = BAND
    hz = np.maximum(np.fft.rfftfreq(len(y), 1 / SR), 1)
    y = np.fft.irfft(np.fft.rfft(y) / (1 + (low / hz) ** 4) / (1 + (hz / high) ** 4), len(y))
    up, down = int(0.01 * SR), int(0.12 * SR)
    y[:up] *= np.linspace(0, 1, up)
    y[-down:] *= np.linspace(1, 0, down) ** 1.4
    level = np.sqrt(np.convolve(y * y, np.ones(1323) / 1323, "same"))
    y = y / np.maximum(level / level.max(), 0.25) ** 0.3
    y = np.tanh(1.2 * y / np.percentile(np.abs(y), 99.7))
    return y * min(PEAK / np.abs(y).max(), LOUD / np.sqrt((y[np.abs(y) > 0.03] ** 2).mean()))


y = soft(bite(read(Path(sys.argv[1]))))
write(y, OUT, 96000)
LICENCE.write_text(f"The sound of an animal eating is cut from this recording, its tone and loudness changed.\n\n  {AUTHOR}\n  CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/\n  {PAGE}\n")
print(f"{len(y) / SR:.2f} s")
