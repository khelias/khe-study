"""Makes the app's sounds: wood, water and the strings of a kannel. Every sound is computed here, so none needs a
licence. On a Mac: uv run --with numpy python art/sounds.py (art/README.md)."""

import subprocess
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
}
QUIET = ("tap", "take", "wrong", "hop", "splash")

OUT.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as folder:
    for name, sound in SOUNDS.items():
        y = in_the_room(sound)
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
