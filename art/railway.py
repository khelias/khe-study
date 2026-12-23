"""The railway of Laulurong: a clearing ringed by rails, and the engine and a wagon as they stand all the way round it.
In the units of `art/animals.py`, 230 to a Blender unit.
Blender -b --python art/railway.py -- OUT_DIR SAMPLES SCALE PIECE... (art/README.md)"""

import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import animals  # noqa: E402
from scenery import (  # noqa: E402
    catch_shadows,
    crown,
    flat_camera,
    group,
    lerp,
    painted,
    pale,
    rough,
    sheet,
    sky,
    smooth,
    spruce,
)
from kit import ball, box, clamp, cyl, cycles, lin, link, mat, sc, shoot, tube  # noqa: E402

P, U = math.pi, 230
R = random.Random(5)
PITCH = 40  # how high the camera stands over the railway
# The picture and the half axes of its rails, as seen, in units; the same numbers are in layout.ts.
LOOPS = {"ring-tall": ((620, 900), (150, 190)), "ring-wide": ((1240, 760), (400, 165))}


def grass(x, y):
    n = 0.5 + 0.5 * rough(x, y, 1.3, 5) + 0.16 * rough(x, y, 8, 5)
    return lerp(lerp(lin("4f8433"), lin("7aa93c"), clamp(n * 1.5)), lin("a9bb48"), smooth(0.6, 0.95, n))

def blades(spots, most):
    ms = [mat(c, 0.8) for c in ("5d9238", "7aa93c", "8fb84a")]
    for x, y, z in spots:
        for _ in range(4):
            a, long, dx = R.random() * 6, R.uniform(0.03, most), x + R.uniform(-0.02, 0.02)
            cx, cy = long * math.cos(a), long * math.sin(a)
            tube([(dx, y, z), (dx + 0.3 * cx, y + 0.3 * cy, z + long * 0.7), (dx + 0.7 * cx, y + 0.7 * cy, z + long)], 0.0028, R.choice(ms), None)

def ring(name):
    (w, h), (a, b) = LOOPS[name]
    a, b = a / U, b / U / math.sin(math.radians(PITCH))
    n = 400
    pts = [(a * math.cos(2 * P * i / n), b * math.sin(2 * P * i / n)) for i in range(n)]
    def off(x, y):  # about how far from the rails' middle
        k = math.hypot(x / a, y / b) or 1e-6
        px, py = x / k, y / k
        g = math.hypot(px / a**2, py / b**2)
        return ((x / a) ** 2 + (y / b) ** 2 - 1) / 2 / g if abs(k - 1) < 0.5 else 9
    def bed(x, y):
        d = abs(off(x, y)) + 0.02 * rough(x, y, 14, 3)
        return lerp(lin("a98b66"), grass(x, y), smooth(0.085, 0.13, d))
    def high(x, y):
        d = abs(off(x, y))
        return 0.012 * rough(x, y, 3, 2) * smooth(0.1, 0.3, d) + 0.012 * (1 - smooth(0.07, 0.13, d))
    W, H = w / U / 2 + 0.3, h / U / 2 / math.sin(math.radians(PITCH)) + 0.3
    sheet(np.linspace(-W, W, 700), np.linspace(-H, H, 700), high, bed, painted(0.95, bump=0.7, scale=110))
    steel, tie = mat("8d9399", 0.3, metal=0.9), mat("7a5334", 0.8, bump=0.6, scale=40)
    lengths = [math.dist(pts[i], pts[(i + 1) % n]) for i in range(n)]
    total, step, s, at = sum(lengths), 0.075, 0.0, 0.0
    count = round(total / step)
    for k in range(count):
        want = k * total / count
        i = 0; acc = 0
        while acc + lengths[i] < want: acc += lengths[i]; i += 1
        (x, y), (x2, y2) = pts[i], pts[(i + 1) % n]
        turn = math.atan2(y2 - y, x2 - x)
        box(tie, (0.032, 0.185, 0.02), (x, y, 0.02), None, (0, 0, turn + R.uniform(-0.03, 0.03)), bevel=0.004)
    for side in (-0.056, 0.056):
        rail = []
        for i in range(n + 1):
            (x0, y0), (x1, y1) = pts[(i - 1) % n], pts[(i + 1) % n]
            t = math.atan2(y1 - y0, x1 - x0)
            x, y = pts[i % n]
            rail.append((x - side * math.sin(t), y + side * math.cos(t), 0.04))
        tube(rail, 0.0085, steel, None)
    spots, leaves = [], [mat(c, 0.6) for c in ("e09a34", "c8642a", "d9b83a", "b5472c")]
    for _ in range(int(W * H * 150)):
        x, y = R.uniform(-W, W), R.uniform(-H, H)
        if abs(off(x, y)) < 0.16 or math.hypot(x / a, y / b) < 1: continue
        spots.append((x, y, 0))
    for _ in range(int(W * H * 10)):
        x, y = R.uniform(-W, W), R.uniform(-H, H)
        if abs(off(x, y)) > 0.16: ball(R.choice(leaves), R.uniform(0.014, 0.024), (x, y, 0.006), None, (1, 0.6, 0.16), n=10)
    for _ in range(int(W * H * 8)):
        x, y = R.uniform(-a, a), R.uniform(-b, b)
        if math.hypot(x / a, y / b) < 0.8: spots.append((x, y, 0))
    blades(spots, 0.06)
    meshes = [spruce(c, i) for i, c in enumerate(("2f6b4a", "3a7a4c", "245a45", "4b8a4e"))]
    crowns = [crown(c, i) for i, c in enumerate(("c9b23c", "e09a34", "8fae3f", "d97a2c"))]
    birch, planted = mat("efe9dc", 0.7), []
    for _ in range(5000):
        x, y = R.uniform(-W, W), R.uniform(-H, H + 1.4)
        k = math.hypot(x / a, y / b)
        d = off(x, y) if abs(k - 1) < 0.5 else 9
        # In front of the rails a tree would hide the train.
        if k < 1 or d < (0.34 if y > 0 else 0.62) or any((x - p) ** 2 + (y - q) ** 2 < 0.075 for p, q in planted): continue
        if y < 0 and abs(x) < a * 0.95: continue
        if R.random() > (0.9 if y > b * 0.75 else 0.42): continue
        planted.append((x, y))
        s, turn = R.uniform(1.1, 1.75) * (0.72 if x < -a * 0.9 else 1), (0, 0, R.random() * 6)
        if R.random() < 0.76: link(bpy.data.objects.new("t", R.choice(meshes)), None, (x, y, -0.02), turn, (s, s, s * 1.15))
        else:
            t = 0.3 * s
            cyl(birch, 0.014 * s, t, (x, y, t / 2), None, n=10)
            link(bpy.data.objects.new("c", R.choice(crowns)), None, (x, y, t + 0.09 * s), turn, (0.13 * s, 0.13 * s, 0.17 * s))
    flat_camera(w, h, U, PITCH)
    return w, h

def engine(k):
    animals.train()
    o = sc.collection.objects[0]
    while o.parent: o = o.parent
    o.location = (0, 0, 0.045)
    o.rotation_euler = (0, 0, P + k * P / 24)

def wagon(k):
    """a flat car with a low rim, so that nothing hides who rides on it"""
    o = group((0, 0, 0.045), (0, 0, k * P / 24))
    blue, iron, brass = mat("3a78b8", 0.4, coat=0.6), mat("2f3138", 0.5, metal=0.3), mat("e2ad45", 0.3, metal=0.8)
    box(iron, (0.36, 0.1, 0.03), (0, 0, 0.06), o, bevel=0.008)
    box(blue, (0.38, 0.23, 0.05), (0, 0, 0.095), o, bevel=0.014)
    box(pale, (0.35, 0.2, 0.012), (0, 0, 0.118), o, bevel=0.004)
    for y in (-0.11, 0.11): box(blue, (0.38, 0.014, 0.035), (0, y, 0.128), o, bevel=0.006)
    for x in (-0.185, 0.185):
        box(blue, (0.014, 0.23, 0.035), (x, 0, 0.128), o, bevel=0.006)
        cyl(iron, 0.012, 0.09, (x * 1.18, 0, 0.066), o, (0, P / 2, 0), n=16)
    for s in (-1, 1):
        for x in (-0.115, 0.115):
            cyl(iron, 0.042, 0.022, (x, s * 0.074, 0.042), o, (P / 2, 0, 0), n=36, bevel=0.005)
            cyl(blue, 0.029, 0.026, (x, s * 0.074, 0.042), o, (P / 2, 0, 0), n=36, bevel=0.004)
            cyl(brass, 0.01, 0.032, (x, s * 0.074, 0.042), o, (P / 2, 0, 0), n=20, bevel=0.003)


# How many ways each turns, the size of its picture, where the camera looks, and its share of the scale.
CARS = {"engine": (engine, 48, 200, (0.02, 0, 0.12)), "wagon": (wagon, 24, 160, (0.02, 0, 0.06))}

if __name__ == "__main__":
    OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
    every = [*LOOPS, *(f"{name}@{k}" for name, (_, ways, *_) in CARS.items() for k in range(ways))]
    for name in PIECES or every:
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o)
        R.seed(4)
        animals.R.seed(4)
        base, _, way = name.partition("@")
        if base in LOOPS:
            (w, h), high = ring(base), -0.95
        else:
            draw, _, w, target = CARS[base]
            h, high = w, -1.5
            draw(int(way))
            flat_camera(w, h, U, PITCH, target)
            catch_shadows()
        sky()
        # A higher sun than the oak's: shadows short enough to stay inside a small picture and off the clearing.
        sun = next(o for o in bpy.data.objects if o.type == "LIGHT")
        sun.rotation_euler = Vector((0.80, 0.42, high)).to_track_quat("-Z", "Y").to_euler()
        cycles(int(SAMPLES), round(w * float(SCALE)), round(h * float(SCALE)))
        sc.view_settings.exposure = 0.42
        sc.render.film_transparent = True
        shoot(os.path.join(os.path.abspath(OUT), f"{name}.png"))
        print("drawn", name, flush=True)
