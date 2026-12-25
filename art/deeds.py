"""Oma mets: what the animals' deeds need besides the forest itself: the beaver's stream, dam and trees, and the
jay's acorns.
Blender -b --python art/deeds.py -- OUT_DIR SAMPLES SCALE NAME...
SCALE is the pixels per unit, 230 units to a Blender unit as for the animals; a slot of the dam is 60 units wide and a
layer 34 high, so a log of two is 120 (art/README.md)."""

import json
import math
import os
import random
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forest import dead, grey, hole, moss, snow, soil, thaw, twig  # noqa: E402
from scenery import bark, catch_shadows, clay, crown, flat_camera, group, pale, sky  # noqa: E402
from kit import ball, cyl, cycles, mat, sc, shoot, tube  # noqa: E402

PER_UNIT, PITCH, P = 230, 15, math.pi
SLOT, LAYER = 60 / PER_UNIT, 34 / PER_UNIT
R = random.Random(5)
turf = mat("9a8f45", 0.95, bump=0.9, scale=60)
stem = mat("c3c4a6", 0.7, bump=0.4, scale=30)
gold = ("e8b52e", "e39a2c", "f0c64a")


def lake(level):
    """the water behind the dam; its near edge lies at the middle of the picture's foot"""
    rx, ry = ((0.3, 0.4), (0.62, 0.5), (0.8, 0.66), (0.93, 0.84))[level]

    def draw():
        o = group((0, ry, 0))
        shore = 70 + 14 * level
        for i in range(shore):
            a = 2 * P * i / shore
            k = 1 + 0.035 * math.sin(3 * a + 1) + 0.025 * math.sin(5 * a)
            if math.sin(a) < -0.86:
                continue
            r = R.uniform(0.022, 0.042)
            ball((grey, turf, soil)[i % 3], r, (rx * k * math.cos(a), ry * k * math.sin(a), 0.004), o, (1.35, 1, 0.55), n=16)
        ball(mat("2f7f9c", 0.06, coat=1, name="clear water"), 1, (0, 0, 0.004), o, (rx, ry, 0.012), n=96)
        reed = mat("a5894e", 0.8)
        for i in range(12 + 4 * level):
            a = P * (0.62 + 0.3 * R.random())
            x, y = rx * 0.95 * math.cos(a), ry * 0.95 * math.sin(a)
            tall = R.uniform(0.16, 0.28)
            tube([(x, y, 0), (x + 0.012, y, tall * 0.6), (x + R.uniform(0, 0.05), y, tall)], 0.005, reed, o)
            if i % 4 == 1:
                cyl(mat("6b3f24", 0.8), 0.0125, 0.06, (x + 0.022, y - 0.004, tall * 0.93), o, n=14, bevel=0.006)

    return draw


def bed():
    """the stream below the dam, on its way towards whoever looks"""
    o = group((0, -1.2, 0))

    def across(y):
        """how far the stream winds to the right there"""
        return 0.1 * math.sin(2.1 * y + 0.6)

    def band(wide, z, m):
        """a flat ribbon along the stream"""
        rows = [(1.25 - 2.9 * i / 60) for i in range(61)]
        points = [(across(y) + s * (wide + 0.0115 * (1.25 - y)), y, z) for y in rows for s in (-1, 1)]
        me = bpy.data.meshes.new("band")
        me.from_pydata(points, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2)[::-1] for i in range(60)])
        me.materials.append(m)
        ribbon = bpy.data.objects.new("band", me)
        sc.collection.objects.link(ribbon)
        ribbon.parent = o

    band(0.3, 0.001, soil)
    band(0.245, 0.006, mat("3a87a2", 0.06, coat=1, name="clear water"))
    for i in range(44):
        y = 1.25 - 2.9 * i / 43
        for s in (-1, 1):
            r = R.uniform(0.024, 0.05)
            ball((grey, grey, moss, soil)[(i + s) % 4], r, (across(y) + s * (0.29 + 0.03 * i / 43), y + R.uniform(-0.02, 0.02), 0.008), o, (1.25, 1, 0.65), n=16)


def lodge(wet):
    """the beaver's house: its door is in the open while the water is low"""

    def draw():
        o = group()
        clay([((0, 0, 0.05), 0.17, (1.35, 0.85, 0.95)), ((0, 0, 0.17), 0.1, (1.15, 0.9, 1))], soil, o, voxel=0.008)
        if not wet:
            ball(hole, 0.062, (-0.04, -0.142, 0.045), o, (1.05, 0.45, 1.05), n=28)
        for i in range(96):
            a, k = R.random() * 2 * P, R.random() ** 0.6
            x, y, z = 0.245 * k * math.cos(a), 0.145 * k * math.sin(a) - 0.01, 0.26 * (1 - k * k) + 0.02
            if not wet and abs(x + 0.04) < 0.075 and y < -0.05 and z < 0.13:
                continue
            lie, long = a + R.uniform(-0.7, 0.7), R.uniform(0.06, 0.12)
            one = (pale, twig, dead)[i % 3]
            tube([(x - long * math.cos(lie), y - long * 0.6 * math.sin(lie), z + 0.05), (x + long * math.cos(lie), y + long * 0.6 * math.sin(lie), max(0.012, z - 0.03))], 0.0095, one, o, smooth=False)
        if wet:  # the water stands over the door
            ball(mat("2f7f9c", 0.06, coat=1, name="clear water"), 1, (0, -0.05, 0.03), o, (0.34, 0.2, 0.05), n=64)
            for k in (1.0, 0.82):
                bpy.ops.mesh.primitive_torus_add(major_radius=0.335 * k, minor_radius=0.003, major_segments=72, location=(0, -0.05, 0.05))
                ring = bpy.context.object
                ring.scale = (1, 0.58, 1)
                ring.data.materials.append(mat("bfe3ee", 0.2))
                ring.parent = o

    return draw


def bank(side):
    """the end of the dam on the shore"""

    def draw():
        o = group()
        clay([((side * 0.1, 0.02, 0.1), 0.2, (1, 0.8, 1.3)), ((side * 0.2, 0.02, 0.05), 0.2, (1.1, 0.8, 1)), ((0, -0.02, 0.03), 0.1, (1, 0.8, 1))], turf, o, voxel=0.008)
        for i in range(9):
            ball(grey if i % 3 else moss, R.uniform(0.03, 0.055), (side * 0.32 - side * 0.055 * i, -0.13 + 0.01 * (i % 3), 0.02 + 0.012 * (i % 2)), o, (1.25, 1, 0.75), n=18)

    return draw


def log(size):
    def draw():
        o = group((0, 0, LAYER / 2))
        long = SLOT * size - 0.012
        body = cyl((bark, stem, dead)[size - 1], LAYER * 0.54, long - 0.07, (0, 0, 0), o, (0, P / 2, 0), n=40, bevel=0.004)
        body.scale = (1, 1, 1)
        for s in (-1, 1):  # both ends as teeth leave them, each to a point
            cyl(pale, LAYER * 0.53, 0.036, (s * (long / 2 - 0.018), 0, 0), o, (0, s * P / 2, 0), r2=LAYER * 0.2, n=14)
        for i in range(size + 1):
            x = (i + 0.6) / (size + 1.2) * long - long / 2
            cyl(bark, 0.012, 0.04, (x, -LAYER * 0.42, LAYER * 0.36), o, (0.9, 0.3 * (-1) ** i, 0), n=12, r2=0.009)

    return draw


def tree(size, gnawed):
    """an aspen as long as its log, eaten through a little more each time"""

    def draw():
        o, tall, r = group(), SLOT * size, 0.05
        waist = (1, 0.62, 0.32)[gnawed]
        cyl(bark, r * 1.08, 0.06, (0, 0, 0.03), o, n=26)
        if gnawed:
            cyl(pale, r * 1.05, 0.05, (0, 0, 0.083), o, n=14, r2=r * waist)
            cyl(pale, r * waist, 0.05, (0, 0, 0.131), o, n=14, r2=r * 1.0)
            cyl(stem, r, tall - 0.156, (0, 0, 0.156 + (tall - 0.156) / 2), o, n=26, r2=r * 0.86)
            for i in range(7 * gnawed):
                a = 2 * P * R.random()
                ball(pale, 0.013, (0.11 * math.cos(a), 0.09 * math.sin(a) - 0.03, 0.006), o, (1.5, 1, 0.4), n=8)
        else:
            cyl(stem, r, tall - 0.06, (0, 0, 0.06 + (tall - 0.06) / 2), o, n=26, r2=r * 0.86)
        for z in [0.22 + 0.13 * i for i in range(size * 2 - 1)]:
            if z < tall - 0.04:
                ball(mat("4a4a42", 0.8), r * 0.42, (0.012 * (-1) ** int(z * 20), -r * 0.86, z), o, (1.7, 0.5, 0.55), n=10)
        for i, (x, y, z, k) in enumerate(((0, 0, 0.1, 0.105), (-0.075, 0.01, 0.045, 0.075), (0.08, 0, 0.05, 0.08), (0.01, -0.04, 0.045, 0.07))):
            leaves = bpy.data.objects.new("crown", crown(gold[i % 3], size * 5 + i))
            sc.collection.objects.link(leaves)
            leaves.parent, leaves.location, leaves.scale = o, (x, y, tall + z), (k, k, k * 0.86)

    return draw


def stump():
    o = group()
    cyl(bark, 0.054, 0.06, (0, 0, 0.03), o, n=26)
    cyl(pale, 0.0525, 0.055, (0, 0, 0.0855), o, n=14, r2=0.008)
    for i in range(14):
        a = 2 * P * R.random()
        ball(pale, 0.013, (0.12 * math.cos(a), 0.09 * math.sin(a) - 0.03, 0.006), o, (1.5, 1, 0.4), n=8)


def acorn():
    o = group((0, 0, 0.05), (0.25, 0.5, 0))
    ball(mat("b98a3e", 0.35, coat=0.7), 0.04, (0, 0, 0), o, (0.9, 0.9, 1.3), n=36)
    ball(mat("7a5a38", 0.9, bump=1.2, scale=150), 0.041, (0, 0, 0.026), o, (1.04, 1.04, 0.72), n=36)
    cyl(mat("6a4a2c", 0.8), 0.006, 0.03, (0, 0, 0.066), o, n=12)


def mud():
    """a lump of wet earth, as the beaver carries it"""
    o = group()
    clay([((0, 0, 0.035), 0.05, (1.25, 1, 0.8)), ((0.045, 0.005, 0.03), 0.036, (1.1, 1, 0.8)), ((-0.045, 0, 0.028), 0.035, (1.1, 1, 0.8)), ((0.01, 0, 0.062), 0.034, (1.1, 1, 0.8))], mat("5b4030", 0.45, bump=0.6, scale=50, coat=0.3), o)


def dam(level):
    """the beaver's wall of sticks and mud, right across the stream"""
    high = (0.13, 0.25, 0.37)[level - 1]

    def draw():
        o = group()
        half = 0.82
        clay([((x * half, 0.04, high * k), 0.105, (1.3, 0.8, 0.95)) for x in [i / 7 - 1 for i in range(15)] for k in ([0.3] if level == 1 else [0.2, 0.68])], soil, o, voxel=0.009)
        for i in range(90 + 70 * level):
            x, z = R.uniform(-half, half), R.uniform(0.012, high + 0.02)
            lie, long = R.gauss(0, 0.32), R.uniform(0.07, 0.17)
            y = -0.055 - 0.045 * (1 - z / (high + 0.05)) - R.uniform(0, 0.02)
            c = (pale, twig, dead, bark, stem)[i % 5]
            tube([(x - long * math.cos(lie), y, max(0.01, z - long * math.sin(lie))), (x + long * math.cos(lie), y, max(0.01, z + long * math.sin(lie)))], R.uniform(0.0085, 0.0145), c, o, smooth=False)
        for i in range(26):
            ball((grey, grey, moss)[i % 3], R.uniform(0.026, 0.048), (-half + 2 * half * i / 25, -0.12 + 0.012 * (i % 2), 0.014), o, (1.3, 1, 0.7), n=16)

    return draw


def dug():
    """where the jay dug, in the ground or in the snow"""
    o = group()
    ball(hole, 1, (0, 0, 0.004), o, (0.085, 0.07, 0.007), n=36)
    for i in range(17):
        a = 2 * P * i / 17
        ball(soil, R.uniform(0.02, 0.034), (0.1 * math.cos(a), 0.085 * math.sin(a) + 0.01, 0.008), o, (1.2, 1, 0.75), n=14)


def sprout():
    """a young oak out of an acorn nobody came back for"""
    o = group()
    ball(soil, 0.07, (0, 0, 0), o, (1.3, 1, 0.3), n=24)
    tube([(0, 0, 0), (0.006, 0, 0.07), (-0.004, 0, 0.16)], 0.0065, mat("8a6a3c", 0.7), o)
    leaf = mat("8cc63f", 0.55)
    # Oak leaves, with their round lobes.
    for x, z, a, k in ((-0.02, 0.095, 1.15, 1), (0.02, 0.115, -1.15, 1), (-0.01, 0.16, 0.55, 0.95), (0.012, 0.162, -0.6, 0.9)):
        up_, out = (-math.sin(a), math.cos(a)), (math.cos(a), math.sin(a))
        parts = []
        for i in range(6):
            t, wide = 0.012 + 0.0145 * i, (0.004, 0.011, 0.016, 0.017, 0.012, 0)[i]
            for s in (-1, 1):
                parts.append(((x + (up_[0] * t + out[0] * s * wide) * k, -0.012, z + (up_[1] * t + out[1] * s * wide) * k), 0.0115 * k, (1, 0.45, 1)))
        clay(parts, leaf, o, voxel=0.003)


# Each with its picture's width and height in units, and how high the camera looks.
PIECES = {
    **{f"lake-{i}": (lake(i), 500, 200, 0.36) for i in range(4)},
    "bed": (bed, 260, 300, -0.36),
    "lodge-dry": (lodge(False), 260, 200, 0.24),
    "lodge-wet": (lodge(True), 260, 200, 0.24),
    "bank-left": (bank(-1), 260, 200, 0.24),
    "bank-right": (bank(1), 260, 200, 0.24),
    **{f"log-{i}": (log(i), 260, 100, 0.1) for i in (1, 2, 3)},
    **{f"tree-{i}-{k}": (tree(i, k), 220, 90 + 62 * i, 0.09 + 0.135 * i) for i in (1, 2, 3) for k in (0, 1, 2)},
    "stump-cut": (stump, 180, 110, 0.12),
    "acorn": (acorn, 100, 80, 0.06),
    "mud": (mud, 120, 80, 0.06),
    **{f"dam-{i}": (dam(i), 460, 160, 0.2) for i in (1, 2, 3)},
    "dug-autumn": (dug, 140, 90, 0.05),
    "dug-winter": (dug, 140, 90, 0.05),
    "sprout": (sprout, 140, 120, 0.14),
}

if __name__ == "__main__":
    OUT, SAMPLES, SCALE, *NAMES = sys.argv[sys.argv.index("--") + 1 :]
    OUT = os.path.abspath(OUT)
    for name in NAMES or PIECES:
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o)
        R.seed(5)
        draw, w, h, up = PIECES[name]
        draw()
        flat_camera(w, h, PER_UNIT, PITCH, (0, 0, up))
        # What lies on the ground or in the dam throws no long shadow over its neighbours.
        if not name.startswith(("lake", "bed", "log", "acorn", "mud", "dam", "dug")):
            catch_shadows()
        sky()
        sun = next(x for x in bpy.data.objects if x.type == "LIGHT").data
        sun.energy, sun.color = 4.4, (1, 0.74, 0.46)
        if name.endswith("winter"):
            snow()
        cycles(int(SAMPLES), round(w * float(SCALE)), round(h * float(SCALE)))
        sc.view_settings.exposure = 0.42
        sc.render.film_transparent = True
        shoot(os.path.join(OUT, f"{name}.png"))
        thaw()
        with open(os.path.join(OUT, f"{name}.json"), "w") as marks:
            json.dump({"ground": up * PER_UNIT * math.cos(math.radians(PITCH))}, marks)
        print("drawn", name, flush=True)
