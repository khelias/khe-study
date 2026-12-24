"""Tehtesprint's track and its finish. Blender -b --python art/race.py -- OUT_DIR SAMPLES SCALE PIECE...
SCALE is the pixels per unit, 230 units to a Blender unit (art/README.md)."""

import math
import os
import random
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenery import catch_shadows, flat_camera, painted, rough, sheet, sky, smooth  # noqa: E402
from kit import ball, cyl, cycles, mat, sc, tube  # noqa: E402

PER_UNIT, PITCH, P = 230, 15, math.pi
R = random.Random(12)
# The path is this deep, in Blender units, and its picture repeats every TILE units.
DEEP, TILE = 1.5, 920


def track():
    """a sandy path in the grass; it repeats from side to side"""
    long = TILE / PER_UNIT
    turn = lambda x: 2 * P * x / long  # noqa: E731

    def edge(x, seed):
        return 0.05 * math.sin(2 * turn(x) + seed) + 0.03 * math.sin(5 * turn(x) + 2 * seed)

    def colour(x, y):
        u, v = math.cos(turn(x)), math.sin(turn(x))
        far, near = DEEP / 2 + edge(x, 1), -DEEP / 2 + edge(x, 4)
        sand = min(smooth(-0.05, 0.05, far - y), smooth(-0.05, 0.05, y - near))
        grain = 0.5 + 0.5 * rough(u * 3 + y * 4, v * 3, 2.2, 3)
        a = np.array((0.47, 0.26, 0.11)) * (0.86 + 0.26 * grain)
        # Two lanes, trodden lighter.
        lane = max(smooth(0.3, 0.05, abs(y - 0.36)), smooth(0.3, 0.05, abs(y + 0.36)))
        a = a * (1 + 0.16 * lane)
        b = np.array((0.16, 0.34, 0.07)) * (0.85 + 0.35 * grain)
        return (*(a * sand + b * (1 - sand)), 1)

    xs, ys = np.linspace(-long / 2 - 0.4, long / 2 + 0.4, 900), np.linspace(-1.1, 1.1, 260)
    sheet(xs, ys, lambda x, y: 0.006 * rough(math.cos(turn(x)) * 5, math.sin(turn(x)) * 5 + y * 7, 1, 2), colour, painted(0.95, bump=0.6, scale=90))
    stone = [mat(c, 0.8) for c in ("d9c6a4", "b7a488", "e6d8bd")]
    blade = [mat(c, 0.8) for c in ("5f9a35", "74ab3f", "4d8430")]

    def everywhere(draw, x):
        for by in (-long, 0, long):
            if abs(x + by) < long / 2 + 0.4:
                draw(x + by)

    for _ in range(90):
        x, y, r, m = R.uniform(-long / 2, long / 2), R.uniform(-0.7, 0.7), R.uniform(0.008, 0.02), R.choice(stone)
        everywhere(lambda at: ball(m, r, (at, y, 0.005), None, (1.2, 1, 0.6), n=10), x)
    for _ in range(900):
        side = R.choice((-1, 1))
        x = R.uniform(-long / 2, long / 2)
        y = side * (DEEP / 2 + R.uniform(-0.02, 0.24)) + edge(x, 1 if side > 0 else 4)
        lean, high, m = R.uniform(-0.03, 0.03), R.uniform(0.025, 0.07), R.choice(blade)
        everywhere(lambda at: tube([(at, y, 0), (at + lean, y, high * 0.6), (at + lean * 2.4, y, high)], 0.005, m, None, smooth=False), x)


def finish():
    """one post; the game stands one on each side of the lanes"""
    white, red, tall = mat("fbf3e2", 0.5), mat("d8432f", 0.5), 0.74
    for i in range(9):
        cyl(red if i % 2 else white, 0.026, tall / 9, (0, 0, tall * (i + 0.5) / 9), None, n=24)
    ball(mat("f2b530", 0.4), 0.045, (0, 0, tall + 0.03), None, n=24)


ALL = {"track": (track, TILE, 200, 0), "finish": (finish, 120, 240, 0.36)}

if __name__ == "__main__":
    OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
    for name in PIECES or ALL:
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o)
        R.seed(12)
        draw, w, h, up = ALL[name]
        draw()
        flat_camera(w, h, PER_UNIT, PITCH, (0, 0, up))
        if name != "track":
            catch_shadows()
        sky()
        cycles(int(SAMPLES), round(w * float(SCALE)), round(h * float(SCALE)))
        sc.view_settings.exposure = 0.42
        sc.render.film_transparent = True
        sc.render.filepath = os.path.join(os.path.abspath(OUT), f"{name}.png")
        bpy.ops.render.render(write_still=True)
        print("drawn", name, flush=True)
