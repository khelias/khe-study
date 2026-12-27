"""Makes the app's sounds: wood, water, the strings of a kannel and the voices of the animals. Every sound is computed here, so none needs a
licence. On a Mac: uv run --with numpy python art/sounds.py [NAME...] (art/README.md)."""

import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

SR = 44100
rng = np.random.default_rng(3)
OUT = Path(__file__).resolve().parents[1] / "src/assets/sounds"
G = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77, 1174.66]  # G major without 4 and 7


def seconds(s):
    return np.arange(int(SR * s)) / SR


def mix(length, *parts):
    """each part is (sound, start in seconds, loudness)"""
    out = np.zeros(int(SR * length))
    for sound, at, gain in parts:
        i = int(at * SR)
        n = min(len(sound), len(out) - i)
        out[i : i + n] += sound[:n] * gain
    return out


def band(x, lo, hi):
    f = np.fft.rfft(x)
    hz = np.maximum(np.fft.rfftfreq(len(x), 1 / SR), 1)
    f *= np.exp(-((np.log2(hz / np.sqrt(lo * hi)) / (np.log2(hi / lo) / 2)) ** 4))
    return np.fft.irfft(f, len(x))


def noise(s, lo, hi):
    n = band(rng.standard_normal(int(SR * s)), lo, hi)
    return n / np.abs(n).max()


def bar(hz, s=0.7, bright=1.0):
    """a struck wooden bar: a marimba's partials and the knock of the mallet"""
    x = seconds(s)
    y = np.sin(2 * np.pi * hz * x) * np.exp(-x * 6.5)
    y += 0.28 * bright * np.sin(2 * np.pi * hz * 3.93 * x) * np.exp(-x * 19)
    y += 0.09 * bright * np.sin(2 * np.pi * hz * 9.2 * x) * np.exp(-x * 45)
    y += 0.35 * noise(s, 500, 2600) * np.exp(-x * 160)
    y[:60] *= np.linspace(0, 1, 60)
    return y


def string(hz, s=2.2):
    """a plucked string (Karplus-Strong) over a small wooden box"""
    n = int(SR / hz)
    pluck, last = np.zeros(n), 0.0
    keep = 1 - np.exp(-2 * np.pi * 2300 / SR)
    for i, v in enumerate(rng.uniform(-1, 1, n)):
        last += keep * (v - last)
        pluck[i] = last
    loop, out = list(pluck - pluck.mean()), np.zeros(int(SR * s))
    for i in range(len(out)):
        out[i] = loop[i % n]
        loop[i % n] = 0.9975 * (0.52 * loop[i % n] + 0.48 * loop[(i + 1) % n])
    x = seconds(s)
    y = 0.75 * out / np.abs(out).max() + 0.25 * np.sin(2 * np.pi * hz * x) * np.exp(-x * 3.2)
    y *= np.exp(-x * 0.9)
    y[-2000:] *= np.linspace(1, 0, 2000)
    return y


def thud(hz=92, s=0.4):
    """something soft falling on moss"""
    x = seconds(s)
    y = np.sin(2 * np.pi * (hz * x + 0.6 * (1 - np.exp(-x * 30)))) * np.exp(-x * 15)
    return y + 0.35 * noise(s, 180, 900) * np.exp(-x * 38)


def knock(hz):
    x = seconds(0.18)
    return bar(hz, 0.18, 1.6) * np.exp(-x * 14)


def splash(s=0.5, lo=350, hi=2200, rise=0.07):
    x = seconds(s)
    y = noise(s, lo, hi) * np.minimum(x / rise, 1) * np.exp(-np.maximum(x - rise, 0) * 9)
    d = seconds(0.07)
    drops = []
    for _ in range(7):
        hz = rng.uniform(420, 1100)
        drops.append((np.sin(2 * np.pi * (hz * d + 4 * hz * d * d)) * np.exp(-d * 55), rng.uniform(0.05, s * 0.6), rng.uniform(0.12, 0.3)))
    return y + mix(s, *drops)


def creak():
    x = seconds(0.5)
    y = 0.5 * np.sin(2 * np.pi * (140 * x + 30 * np.sin(6 * np.pi * x))) + 0.2 * rng.standard_normal(len(x))
    return band(y, 130, 700) * np.sin(np.pi * x / 0.5) ** 2


def crunch():
    x = seconds(0.09)
    return noise(0.09, 700, 4200) * np.exp(-x * 45) + 0.5 * thud(150, 0.09)


def in_the_room(y, wet=0.16):
    n = int(SR * 0.5)
    echo = band(rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 11), 250, 4000)
    size = len(y) + n
    w = np.fft.irfft(np.fft.rfft(y, size) * np.fft.rfft(echo, size), size)
    return np.concatenate([y, np.zeros(n)]) + wet * w / np.abs(w).max() * np.abs(y).max()


def fades(s, up, down):
    x = seconds(s)
    return np.minimum(x / up, 1) * np.clip((s - x) / down, 0, 1) ** 1.5


def full(y):
    return y / np.abs(y).max()


def voice(s, pitch, throat, tilt=1.0, breath=0.05):
    """the harmonics of a gliding pitch, a function of 0 to 1, through a throat of (hz, width, loudness)"""
    f = pitch(seconds(s) / s)
    phase = 2 * np.pi * np.cumsum(f) / SR
    y = np.zeros(len(f))
    for k in range(1, 26):
        hz = f * k
        if hz.min() > 9000:
            break
        y += (sum(a * np.exp(-(((hz - c) / w) ** 2)) for c, w, a in throat) + 0.02) * np.sin(k * phase) / k ** (0.5 * tilt)
    return full(y) + breath * noise(s, 500, 5000)


# The singers of Laulurong: each has one note, an animal's voice over a wooden bar.
def bear(f):
    s = 0.55
    y = voice(s, lambda t: f / 2 * (1 + 0.05 * np.exp(-t * 8) - 0.03 * t), [(330, 200, 1), (760, 260, 0.7), (1500, 500, 0.15)], 0.6, 0.06)
    return y * (1 + 0.45 * np.sin(2 * np.pi * 27 * seconds(s))) * fades(s, 0.05, 0.2)


def frog(f):
    s = 0.42
    x = seconds(s)
    y = voice(s, lambda t: f * (1 + 0.05 * t), [(700, 300, 1), (1700, 500, 0.8)], 0.4, 0.08)
    croak = 0.25 + (0.5 + 0.5 * np.cos(2 * np.pi * 38 * x)) ** 2
    first, then = np.sin(np.pi * np.clip(x / 0.13, 0, 1)), np.sin(np.pi * np.clip((x - 0.15) / 0.27, 0, 1)) ** 0.6
    return y * croak * np.where(x < 0.13, first, then) * ((x < 0.13) | (x > 0.15))


def duck(f):
    s = 0.36
    y = voice(s, lambda t: f * (1 + 0.1 * np.sin(np.pi * t) - 0.05 * t), [(1150, 280, 1), (2500, 500, 0.8), (3600, 500, 0.3)], 0.2, 0.1)
    return np.tanh(2 * y) * fades(s, 0.015, 0.2)


def owl(f):
    s = 0.62
    x = seconds(s)
    phase = 2 * np.pi * np.cumsum(f * (1 - 0.05 * np.exp(-x * 14) + 0.006 * np.sin(2 * np.pi * 5.5 * x))) / SR
    y = np.sin(phase) + 0.22 * np.sin(2 * phase) + 0.06 * np.sin(3 * phase) + 0.12 * noise(s, f * 0.7, f * 2.4)
    return y * fades(s, 0.07, 0.3)


def rooster(f):
    s = 0.5
    y = voice(s, lambda t: f * np.interp(t, [0, 0.12, 0.2, 0.3, 0.38, 0.7, 1], [0.94, 1.06, 0.96, 1.08, 1, 1.02, 0.93]), [(1300, 400, 1), (2700, 600, 0.9)], 0.3)
    crow = np.interp(seconds(s) / s, [0, 0.03, 0.14, 0.18, 0.22, 0.32, 0.36, 0.42, 0.8, 1], [0, 1, 0.9, 0.15, 1, 0.9, 0.3, 1, 0.8, 0])
    return np.tanh(1.6 * y) * crow


def mouse(f):
    def squeak(up, s=0.15):
        x = seconds(s)
        phase = 2 * np.pi * np.cumsum(2 * f * (1 + up * np.sin(np.pi * x / s))) / SR
        return (np.sin(phase) + 0.2 * np.sin(2 * phase)) * np.sin(np.pi * x / s) ** 0.7

    return mix(0.4, (squeak(0.06), 0, 0.8), (squeak(0.03), 0.17, 1))


def whistle():
    s = 1.1
    x = seconds(s)
    y = np.zeros(len(x))
    for hz, loud in ((622, 1), (740, 0.8), (932, 0.6)):
        phase = 2 * np.pi * np.cumsum(hz * (1 - 0.05 * np.exp(-x * 18))) / SR
        y += loud * (np.sin(phase) + 0.3 * np.sin(2 * phase) + 0.1 * np.sin(3 * phase))
    return (full(y) + 0.22 * noise(s, 1200, 6000)) * np.interp(x, [0, 0.04, 0.2, 0.24, 0.3, 0.36, 0.95, 1.1], [0, 1, 0.9, 0, 0, 1, 0.85, 0])


def puff():
    x = seconds(0.22)
    return noise(0.22, 300, 2600) * np.minimum(x / 0.012, 1) * np.exp(-x * 19) + 0.4 * thud(80, 0.22)


def rustle():
    x = seconds(0.4)
    return noise(0.4, 1800, 8000) * (0.3 + 0.7 * np.abs(np.sin(17 * x + 2 * np.sin(31 * x)))) * np.exp(-x * 7)


def chatter():
    """a magpie"""
    x = seconds(0.055)
    shape = np.sin(np.pi * x / 0.055)
    notes = [(noise(0.055, 1500, 4200) + 0.8 * np.sign(np.sin(2 * np.pi * (1500 - 60 * i) * x))) * shape for i in range(7)]
    return band(mix(0.65, *((y, i * 0.078, 0.9 - 0.07 * i) for i, y in enumerate(notes))), 900, 5200)


tune = [(0, 0), (2, 0.16), (3, 0.32), (5, 0.48), (4, 0.72), (5, 0.90)]
SOUNDS = {
    "right": mix(0.9, (bar(G[3]), 0, 1), (bar(G[5]), 0.10, 1)),
    "wrong": mix(0.6, (thud(), 0, 1), (thud(74), 0.13, 0.5)),
    "lifeLost": mix(0.9, (bar(G[2], 0.5, 0.4), 0, 0.8), (bar(G[0], 0.6, 0.4), 0.13, 0.8), (thud(80), 0.28, 0.35)),
    "streak": mix(0.9, (bar(G[5], 0.5, 0.5), 0, 0.7), (bar(G[7], 0.6, 0.5), 0.07, 0.7)),
    "star": mix(1.2, (bar(G[8], 0.9, 0.3), 0, 0.6), (bar(G[8] * 1.5, 0.9, 0.3), 0.07, 0.5)),
    "roundEnd": mix(3.2, *((string(G[n]), at, 0.75) for n, at in tune), (string(G[0] / 2), 0.90, 0.6)),
    "levelUp": mix(3, *((string(G[n]), i * 0.17, 0.8) for i, n in enumerate((3, 5, 8)))),
    "raft": mix(1.3, (splash(), 0, 0.8), (splash(), 0.42, 0.8), (splash(0.4, 500, 3000, 0.02), 0.86, 0.35)),
    "munch": mix(0.3, (crunch(), 0, 1), (crunch(), 0.09, 0.8)),
    "tap": mix(0.2, (knock(700), 0, 0.6)),
    "lay": mix(0.35, (knock(330), 0, 1), (thud(120, 0.25), 0.005, 0.45)),
    "take": mix(0.3, (knock(520), 0, 0.7)),
    "tilt": mix(0.9, (creak(), 0, 0.7), (knock(260), 0.52, 0.4)),
    # played at other speeds for a scale and a chord (src/engine/audio.ts)
    "bar": mix(0.7, (bar(523.25), 0, 1)),
    "string": mix(2.2, (string(523.25), 0, 1)),
    # the lake and the run
    "splash": mix(0.7, (splash(), 0, 1), (thud(110, 0.3), 0, 0.4)),
    "hop": mix(0.25, (knock(392), 0, 0.8), (knock(523), 0.045, 0.5)),
    "nut": mix(0.4, (bar(G[7], 0.35, 1.2), 0, 1)),
    # the song train and the magpie
    "whistle": whistle(),
    "puff": puff(),
    "leaves": rustle(),
    "magpie": chatter(),
}
SINGERS = {"bear": (bear, 261.6), "frog": (frog, 329.6), "duck": (duck, 392), "owl": (owl, 440), "rooster": (rooster, 523.3), "mouse": (mouse, 659.3)}
SOUNDS |= {name: mix(0.85, (full(sing(hz)), 0, 1), (full(bar(hz, 0.8)), 0, 0.55)) for name, (sing, hz) in SINGERS.items()}
QUIET = ("tap", "take", "wrong", "hop", "splash", "leaves", "puff")

OUT.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as folder:
    for name in sys.argv[1:] or SOUNDS:
        y = in_the_room(SOUNDS[name])
        if name in SINGERS:  # louder, for a phone's own speaker
            y = np.tanh(1.5 * full(y))
        y *= (0.5 if name in QUIET else 0.8) / np.abs(y).max()
        loud = np.nonzero(np.abs(y) > 0.002)[0]
        y = y[: loud[-1] + 1]
        y[-400:] *= np.linspace(1, 0, 400)
        plain = f"{folder}/{name}.wav"
        with wave.open(plain, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((y * 32767).astype("<i2").tobytes())
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "48000", plain, str(OUT / f"{name}.m4a")], check=True)
        print(f"{name}: {len(y) / SR:.2f} s, rms {np.sqrt((y**2).mean()):.3f}")
