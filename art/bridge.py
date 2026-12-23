"""The bridge of Sild and what is laid, poured and pulled there. Seen by a camera without perspective, in the units of
`art/animals.py`, 230 to a Blender unit.
Blender -b --python art/bridge.py -- OUT_DIR SAMPLES SCALE PIECE... (art/README.md)"""

import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenery import (  # noqa: E402
    bark,
    catch_shadows,
    clay,
    dark_wood,
    flat_camera,
    lerp,
    painted,
    pale,
    rough,
    sheet,
    sky,
    smooth,
    wood,
)
from kit import ball, box, cyl, cycles, lin, mat, sc, shoot, tube  # noqa: E402

U, P = 230, math.pi
R = random.Random(4)
moss = mat("7f9f3a", 0.95, bump=0.8, scale=70)
iron, brass = mat("2f3138", 0.5, metal=0.3), mat("e2ad45", 0.3, metal=0.8)


def grass(x, y):
    n = 0.5 + 0.5 * rough(x, y, 1.3, 5) + 0.16 * rough(x, y, 8, 5)
    return lerp(lerp(lin("4f8433"), lin("7aa93c"), min(1, max(0, n * 1.5))), lin("a9bb48"), smooth(0.6, 0.95, n))


def log_end():
    """how long a log is only its mark tells"""
    cyl(bark, 0.2, 0.3, (0, 0.15, 0), None, (P / 2, 0, 0), n=60, bevel=0.012)
    cyl(pale, 0.178, 0.02, (0, -0.004, 0), None, (P / 2, 0, 0), n=60, bevel=0.004)
    ringed = mat("cfa468", 0.7)
    for r in (0.165, 0.148):
        tube([(r * math.cos(t), -0.0145, r * math.sin(t)) for t in np.linspace(0, 2 * P, 60)], 0.0028, ringed, None)
    for t in range(26):
        q = t * 2 * P / 26 + R.uniform(-0.1, 0.1)
        at = (0.194 * math.cos(q), 0.02, 0.194 * math.sin(q))
        ball(bark, R.uniform(0.018, 0.03), at, None, (1, 1.6, 1), n=12)
    ball(moss, 0.05, (-0.15, 0.0, 0.14), None, (1.2, 0.8, 0.7), n=20)


def log_side():
    """a laid log, flat on top; the browser stretches its middle"""
    long = 640 / U
    cyl(bark, 0.066, long, (0, 0, 0), None, (0, P / 2, 0), n=60, bevel=0.01)
    box(pale, (long - 0.012, 0.075, 0.02), (0, 0, 0.056), None, bevel=0.005)
    for s in (-1, 1):
        cyl(pale, 0.061, 0.012, (s * long / 2, 0, 0), None, (0, P / 2, 0), n=60, bevel=0.003)
    for _ in range(90):
        x, q = R.uniform(-long / 2 + 0.08, long / 2 - 0.08), R.uniform(-0.6, 0.4)
        ball(bark, R.uniform(0.012, 0.02), (x, -0.062 * math.cos(q), 0.062 * math.sin(q)), None, (3.2, 0.5, 0.6), n=10)


def sign():
    cyl(bark, 0.026, 0.62, (0, 0.03, 0.3), None, n=24, bevel=0.004)
    box(wood, (0.7, 0.035, 0.36), (0, 0, 0.44), None, bevel=0.022)
    box(pale, (0.64, 0.02, 0.3), (0, -0.012, 0.44), None, bevel=0.014)
    for x in (-0.29, 0.29):
        ball(mat("6b4a32", 0.5), 0.011, (x, -0.022, 0.55), None, (1, 0.6, 1), n=14)


def stack():
    """a part of a boardwalk, rolled up for carrying: boards on two beams, with room for its mark"""
    for y in (0.1, -0.02):
        cyl(bark, 0.03, 0.4, (0, y, 0.03), None, (0, P / 2, 0), n=24, bevel=0.005)
    for k in range(5):
        for i in range(2):
            box(pale if (i + k) % 3 else wood, (0.4 - 0.02 * k, 0.075, 0.05), (R.uniform(-0.006, 0.006), 0.08 - i * 0.08, 0.085 + k * 0.053), None, bevel=0.008)
    for x in (-0.14, 0.14):
        tube([(x, -0.045, 0.06), (x, -0.045, 0.335), (x, 0.12, 0.335)], 0.008, mat("e4d3ab", 0.9), None, smooth=False)


def jug():
    glaze, inside = mat("4d8fb0", 0.3, coat=0.8), mat("cfe9f2", 0.2, coat=0.8)
    clay([((0, 0, 0.13), 0.125, (1.08, 1, 1.02)), ((0, 0, 0.24), 0.09, (1, 1, 0.9)), ((0, 0, 0.3), 0.078, (1.05, 1, 0.6))], glaze, None)
    cyl(glaze, 0.088, 0.03, (0, 0, 0.332), None, n=56, bevel=0.01)
    cyl(inside, 0.074, 0.012, (0, 0, 0.345), None, n=56, bevel=0.003)
    cyl(glaze, 0.09, 0.02, (0, 0, 0.01), None, n=56, bevel=0.006)
    tube([(0.075, 0, 0.32), (0.155, 0, 0.31), (0.175, 0, 0.23), (0.12, 0, 0.15)], 0.017, glaze, None)
    ball(glaze, 0.03, (-0.088, 0, 0.332), None, (1.3, 0.8, 0.6), n=24)


TROUGH = (2.3, 0.42)


def trough():
    """hewn from one log; its water is the browser's, seen through the open front"""
    long, high = TROUGH
    box(wood, (long, 0.05, high), (0, 0.16, high / 2 + 0.05), None, bevel=0.014)
    box(dark_wood, (long, 0.34, 0.06), (0, 0, 0.06), None, bevel=0.012)
    for s in (-1, 1):
        box(wood, (0.07, 0.36, high + 0.04), (s * (long / 2 - 0.035), 0, high / 2 + 0.06), None, bevel=0.016)
        for y in (-0.1, 0.1):
            cyl(bark, 0.045, 0.14, (s * long * 0.36, y, 0.02), None, n=24, bevel=0.006)


def cart():
    """pulled to the right"""
    red = mat("c03a2c", 0.45, coat=0.5)
    box(red, (0.4, 0.24, 0.03), (0, 0, 0.12), None, bevel=0.008)
    for y in (-0.115, 0.115):
        box(red, (0.4, 0.018, 0.08), (0, y, 0.165), None, bevel=0.006)
    for x in (-0.195, 0.195):
        box(red, (0.018, 0.24, 0.08), (x, 0, 0.165), None, bevel=0.006)
    for y in (-0.135, 0.135):
        cyl(dark_wood, 0.095, 0.025, (-0.02, y, 0.095), None, (P / 2, 0, 0), n=40, bevel=0.006)
        cyl(pale, 0.07, 0.03, (-0.02, y, 0.095), None, (P / 2, 0, 0), n=40, bevel=0.004)
        cyl(iron, 0.02, 0.04, (-0.02, y, 0.095), None, (P / 2, 0, 0), n=20, bevel=0.004)
    for y in (-0.07, 0.07):
        tube([(0.2, y, 0.12), (0.42, y, 0.13)], 0.012, wood, None, smooth=False)
    sack = mat("d8b98a", 0.9, bump=0.5, scale=60)
    for x, y, z, r in ((-0.09, 0.02, 0.23, 0.095), (0.09, 0.01, 0.23, 0.095), (0.0, 0.0, 0.33, 0.09)):
        clay([((x, y, z), r, (1, 0.9, 0.85)), ((x + 0.01, y, z + r * 0.85), r * 0.34, (1, 1, 0.9))], sack, None)
        tube([(x + 0.01 + r * 0.26 * math.cos(a), y + r * 0.26 * math.sin(a), z + r * 0.7) for a in np.linspace(0, 2 * P, 20)], 0.006, mat("a9743c", 0.8), None)


SHORE = (1700, 330)


def shore():
    def edge(x):
        return 0.62 + 0.1 * rough(x, 0, 0.8, 4) + 0.03 * rough(x, 0, 3, 9)

    def high(x, y):
        bumps = 0.03 * rough(x, y, 1.2, 2) + 0.012 * rough(x, y, 4, 2)
        return bumps - 0.7 * smooth(edge(x) - 0.12, edge(x) + 0.4, y) - 0.05 * smooth(edge(x) - 0.4, edge(x), y)

    def colour(x, y):
        return lerp(grass(x, y), lin("b79a6a"), 0.8 * smooth(edge(x) - 0.2, edge(x) + 0.06, y))

    sheet(np.linspace(-4.2, 4.2, 900), np.linspace(-3, 1.3, 420), high, colour, painted(0.95, bump=0.7, scale=110))
    blades = [mat(c, 0.8) for c in ("5d9238", "7aa93c", "8fb84a")]
    for _ in range(420):
        x, y = R.uniform(-4, 4), R.uniform(-2.6, 0.5)
        z = high(x, y)
        for _ in range(4):
            a, long, dx = R.random() * 6, R.uniform(0.03, 0.075), x + R.uniform(-0.02, 0.02)
            cx, cy = long * math.cos(a), long * math.sin(a)
            way = [(dx, y, z), (dx + 0.3 * cx, y + 0.3 * cy, z + long * 0.7), (dx + 0.7 * cx, y + 0.7 * cy, z + long)]
            tube(way, 0.0028, R.choice(blades), None)
    stones = [mat(c, 0.8, bump=0.3) for c in ("a9adaa", "8f9693", "c2bfb4")]
    for _ in range(60):
        x = R.uniform(-4, 4)
        y = edge(x) + R.uniform(-0.12, 0.03)
        ball(R.choice(stones), R.uniform(0.02, 0.05), (x, y, high(x, y)), None, (1.3, 1, 0.7), n=16)


# How each is drawn: width and height in units, the camera's height and target, and whether its shadow stays.
ALL = {
    "log-end": (log_end, (100, 100), 6, (0, 0, 0), False),
    "log-side": (log_side, (648, 36), 15, (0, 0, 0), False),
    "sign": (sign, (200, 180), 15, (0, 0, 0.3), True),
    "stack": (stack, (130, 110), 15, (0, 0, 0.18), True),
    "jug": (jug, (110, 110), 15, (0, 0, 0.18), True),
    "trough": (trough, (570, 150), 12, (0, 0, 0.25), True),
    "cart": (cart, (190, 130), 15, (0.06, 0, 0.2), True),
    "shore": (shore, SHORE, 28, (0, -0.12, 0), False),
}

# Drawn at a share of the scale, as in pack.py.
SHARES = {"shore": 0.42}

OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
for name in PIECES or ALL:
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    R.seed(4)
    draw, (w, h), pitch, target, stands = ALL[name]
    draw()
    flat_camera(w, h, U, pitch, target)
    if stands:
        catch_shadows()
    sky()
    if stands:
        # A higher sun than the oak's, so that a shadow stays inside its small picture.
        sun = next(o for o in bpy.data.objects if o.type == "LIGHT")
        sun.rotation_euler = Vector((0.80, 0.42, -1.5)).to_track_quat("-Z", "Y").to_euler()
    scale = float(SCALE) * SHARES.get(name, 1)
    cycles(int(SAMPLES), round(w * scale), round(h * scale))
    sc.view_settings.exposure = 0.42
    sc.render.film_transparent = True
    shoot(os.path.join(os.path.abspath(OUT), f"{name}.png"))
    print("drawn", name, flush=True)
