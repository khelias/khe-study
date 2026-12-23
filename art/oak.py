"""The squirrel's oak, where three word games lay blocks on a log: the clearing behind, the oak with its nest and boughs,
the stump that shows what is asked, the logs and the blocks. Every piece but the clearing is seen by a camera without
perspective, so it fits anywhere. Blender -b --python art/oak.py -- OUT_DIR SAMPLES SCALE PIECE...
SCALE is the pixels per unit, 60 units to a letter block (art/README.md)."""

import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import alive  # noqa: E402
from scenery import (  # noqa: E402
    bark,
    catch_shadows,
    clear_air,
    crown,
    flat_camera,
    group,
    haze,
    lerp,
    painted,
    pale,
    put_under,
    rough,
    sheet,
    sky,
    smooth,
    spruce,
    squirrel,
    wood,
)
from kit import ball, box, clamp, cyl, cycles, fin, glow, lin, link, mat, sc, tube  # noqa: E402

OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
PER_UNIT, PITCH, P = 230, 15, math.pi
R = random.Random(9)
units = lambda n: n / PER_UNIT  # noqa: E731
moss = mat("7f9f3a", 0.95, bump=0.8, scale=70)
oak = mat("7a5638", 0.85, bump=0.9, scale=26)

# --- the clearing, seen with perspective; the log lies at ANCHOR in its picture

CLEARING, ANCHOR, FAR = (1700, 1400), (850, 860), 7.0


def height(x, y):
    hill = 0.1 * smooth(1.6, 3.2, y) * rough(x, y, 0.7, 3) + 0.9 * smooth(4, 11, y)
    hill += 0.25 * smooth(3, 8, y) * rough(x, y, 0.35, 8)
    return hill + 0.012 * rough(x, y, 3, 2) + 0.006 * rough(x, y, 9, 4)


def ground(x, y):
    n = 0.5 + 0.5 * rough(x, y, 1.3, 5) + 0.16 * rough(x, y, 8, 5)
    g = lerp(lerp(lin("4f8433"), lin("7aa93c"), clamp(n * 1.5)), lin("b3bf4a"), smooth(0.6, 0.95, n))
    return lerp(g, lin("b98a45"), 0.55 * smooth(0.25, 0.6, rough(x, y, 2.3, 17) + 0.25 * rough(x, y, 9, 1)))


def forest():
    meshes = [spruce(c, i) for i, c in enumerate(("2f6b4a", "3a7a4c", "245a45", "4b8a4e"))]
    crowns = [crown(c, i) for i, c in enumerate(("c9b23c", "e09a34", "8fae3f", "d97a2c"))]
    birch, planted = mat("efe9dc", 0.7), []
    for _ in range(9000):
        x, y = R.uniform(-11, 11), R.uniform(3.4, 14)
        if any((x - a) ** 2 + (y - b) ** 2 < 0.13 for a, b in planted):
            continue
        planted.append((x, y))
        s, z, turn = R.uniform(1.7, 2.9), height(x, y), (0, 0, R.random() * 6)
        if R.random() < 0.8:
            link(bpy.data.objects.new("t", R.choice(meshes)), None, (x, y, z - 0.03), turn, (s, s, s * 1.15))
        else:
            h = 0.3 * s
            cyl(birch, 0.014 * s, h, (x, y, z + h / 2), None, n=10)
            top = bpy.data.objects.new("c", R.choice(crowns))
            link(top, None, (x, y, z + h + 0.09 * s), turn, (0.13 * s, 0.13 * s, 0.17 * s))


def acorn(x, y):
    o = group((x, y, 0.03), (1.2, 0.3, R.random() * 6))
    ball(mat("b9772e", 0.3, coat=0.8), 0.032, (0, 0, 0), o, (1, 1, 1.3), n=24)
    ball(mat("7a6234", 0.8), 0.034, (0, 0, 0.018), o, (1, 1, 0.7), n=20)


def litter():
    """grass, fallen leaves and acorns"""
    leaves = [mat(c, 0.6) for c in ("e09a34", "c8642a", "d9b83a", "b5472c")]
    blades = [mat(c, 0.8) for c in ("5d9238", "7aa93c", "8fb84a")]
    for _ in range(230):
        x, y = R.uniform(-4, 4), R.uniform(-4, 3)
        ball(R.choice(leaves), R.uniform(0.014, 0.026), (x, y, height(x, y) + 0.006), None, (1, 0.6, 0.16), n=10)
    for _ in range(620):
        x, y = R.uniform(-4.2, 4.2), R.uniform(-4, 3.2)
        for _ in range(4):
            a, long, dx = R.random() * 6, R.uniform(0.03, 0.07), x + R.uniform(-0.02, 0.02)
            cx, cy = long * math.cos(a), long * math.sin(a)
            points = [(dx, y, height(x, y)), (dx + 0.3 * cx, y + 0.3 * cy, long * 0.7), (dx + 0.7 * cx, y + 0.7 * cy, long)]
            tube(points, 0.0028, R.choice(blades), None)
    for _ in range(26):
        acorn(R.uniform(-3.6, 3.6), R.uniform(-3, 2.6))


def clearing():
    paint = painted(0.95, bump=0.7, scale=110)
    sheet(np.linspace(-7, 7, 620), np.linspace(-5.5, 4, 480), height, ground, paint)
    sheet(np.linspace(-16, 16, 320), np.linspace(3.9, 18, 150), height, ground, paint)
    forest()
    litter()
    w, h = CLEARING
    pitch = math.radians(PITCH)
    at = Vector(((w / 2 - ANCHOR[0]) / PER_UNIT, 0, (ANCHOR[1] - h / 2) / PER_UNIT / math.cos(pitch)))
    cam = bpy.data.cameras.new("clearing")
    cam.sensor_fit = "HORIZONTAL"
    cam.lens = cam.sensor_width * FAR * PER_UNIT / w
    eye = link(bpy.data.objects.new("clearing", cam), None, at + Vector((0, -math.cos(pitch), math.sin(pitch))) * FAR)
    eye.rotation_euler = (P / 2 - pitch, 0, 0)
    sc.camera = eye


# --- the oak

THICK = units(50)


def bole(low, high, roots=True):
    """the trunk from `low` to `high`, its foot at 0"""
    bm, n, rows = bmesh.new(), 96, []
    for z in np.linspace(low, high, round((high - low) * 34)):
        foot = max(z, 0) if roots else 9
        wide = THICK * (1 + 0.75 * math.exp(-foot / 0.13) + 0.10 * math.exp(-foot / 0.6))
        row = []
        for i in range(n):
            a = i * 2 * P / n
            root = 1 + 0.35 * math.exp(-foot / 0.12) * math.sin(a * 5 + 1)
            c = noise.noise(Vector((math.cos(a) * 3.4, math.sin(a) * 3.4, z * 0.55)))
            f = noise.noise(Vector((math.cos(a) * 9, math.sin(a) * 9, z * 1.6 + 4)))
            r = wide * root * (1 + 0.10 * c + 0.055 * (1 - abs(f) * 3))
            row.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z - 0.03)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    return fin(bm, oak, "bole", None, (0, 0, 0), (0, 0, 0), smooth=True)


def on_bole():
    """a piece of the trunk that only takes the shadows of what is on it"""
    bole(-1, 1, roots=False).is_shadow_catcher = True


def trunk():
    bole(0, units(1180))


def nest():
    on_bole()
    at, h = Vector((units(-8), -THICK * 1.02, 0)), units(25)
    bpy.ops.mesh.primitive_torus_add(
        major_radius=h, minor_radius=h * 0.24, major_segments=60, location=at, rotation=(P / 2 - 0.05, 0, -0.12)
    )
    rim = bpy.context.object
    rim.scale = (1, 1.16, 1)
    rim.data.materials.append(mat("a87a4a", 0.8, bump=0.6, scale=30))
    for v in rim.data.vertices:
        v.co *= 1 + 0.07 * noise.noise(v.co * 22)
    for f in rim.data.polygons:
        f.use_smooth = True
    inside = mat("5a2f12", 0.9, name="inside")
    b = inside.node_tree.nodes["Principled BSDF"]
    b.inputs["Emission Color"].default_value = lin("ff9a3a")
    b.inputs["Emission Strength"].default_value = 0.35
    cyl(inside, h, 0.02, at + Vector((0, 0.012, 0)), None, (P / 2 - 0.05, 0, -0.12), n=50).scale = (1, 1.16, 1)
    ball(glow("ffc25a", 3.2), h * 0.24, at + Vector((h * 0.05, -0.004, h * 0.5)), None, (1, 0.5, 1.1), n=20)
    for i in range(9):
        straw = Vector((h * (-0.72 + 0.18 * i), -0.012, -h * (0.86 - 0.05 * abs(i - 4))))
        ball(mat("d9b46a", 0.9), h * 0.2, at + straw, None, (1.5, 0.7, 0.5), n=12)


FOLIAGE = ("d9a12e", "e07f2c", "b9b13a", "c8642a", "8fae3f")


def bough():
    on_bole()
    x, y, long = -THICK * 0.86, -0.1, units(66)
    tube([(x + 0.02, y + 0.03, -0.012), (x - long * 0.3, y, 0), (x - long * 0.6, y, 0), (x - long, y, 0.02)], 0.027, oak, None)
    ball(oak, 0.036, (x + 0.004, y + 0.02, -0.006), None, (0.7, 1, 1), n=20)
    for i, c in enumerate(("e07f2c", "b9b13a", "c8642a")):
        at = (x - long - 0.02 + 0.035 * i, y + 0.03 + 0.02 * i, 0.03 - 0.022 * i)
        link(bpy.data.objects.new("l", crown(c, i + 20)), None, at, (i, 0, i), (0.036, 0.032, 0.026))


LEAVES = (1700, 420)


def leaves():
    """what hangs over the top of the screen: only its lower edge is seen, at the middle of the picture"""
    crowns = [crown(c, i + 20) for i, c in enumerate(FOLIAGE)]
    side = units(LEAVES[0] / 2)
    for i in range(130):
        x, up = -side - 0.1 + (2 * side + 0.2) * ((i * 0.618) % 1), R.uniform(-0.18, 0.75)
        s = R.uniform(0.15, 0.25)
        at = (x, R.uniform(-0.2, 0.5), up)
        link(bpy.data.objects.new("l", R.choice(crowns)), None, at, (R.random(), R.random(), R.random() * 6), (s, s * 0.9, s * 0.72))


# --- the stump with what is asked, and what is laid

STUMP, STUMP_TALL, DISC = units(66), 0.17, units(74)


def stump(disc):
    def draw():
        cyl(bark, STUMP * 1.1, STUMP_TALL, (0, 0, STUMP_TALL / 2), None, n=48, r2=STUMP, bevel=0.012)
        cyl(pale, STUMP * 0.92, 0.008, (0, 0, STUMP_TALL), None, n=60)
        for k in (0.72, 0.5, 0.28):
            at = (0, 0, STUMP_TALL + 0.004)
            bpy.ops.mesh.primitive_torus_add(major_radius=STUMP * k, minor_radius=0.003, location=at)
            bpy.context.object.data.materials.append(wood)
        for a in (0.4, 2.4, 3.6, 5.2):
            ball(moss, 0.05, (STUMP * 1.02 * math.cos(a), STUMP * 1.02 * math.sin(a), 0.02), None, (1.2, 1, 0.7), n=18)
        if not disc:
            return
        at = Vector((0, 0, STUMP_TALL + DISC * 0.97))
        cyl(pale, DISC * 0.95, 0.05, at, None, (P / 2, 0, 0), n=72, bevel=0.008)
        bpy.ops.mesh.primitive_torus_add(
            major_radius=DISC * 0.95,
            minor_radius=0.024,
            major_segments=90,
            location=at + Vector((0, -0.01, 0)),
            rotation=(P / 2, 0, 0),
        )
        rim = bpy.context.object
        rim.data.materials.append(oak)
        for v in rim.data.vertices:
            v.co *= 1 + 0.035 * noise.noise(v.co * 16)
        for f in rim.data.polygons:
            f.use_smooth = True
        for x in (-1, 1):
            ball(moss, 0.04, (x * DISC * 0.42, -0.02, STUMP_TALL + 0.012), None, (1.5, 0.9, 0.6), n=18)

    return draw


CUBE, GAP = 60, 6
WIDTH = {"letter": 60, "syllable": 96}
LOG_TOP = 0.116


def block(kind):
    def draw():
        w, h = units(WIDTH[kind]), units(CUBE)
        box(mat("f0c680", 0.5, bump=0.25, scale=16), (w, h * 0.8, h), (0, 0, h / 2), None, bevel=h * 0.11)

    return draw


def log(kind, count):
    """half a round log, bark under and the sawn face up, with a hollow for each block"""

    def draw():
        w, gap = units(WIDTH[kind]), units(GAP)
        total = count * w + (count - 1) * gap
        long, r, bm, rows = total + 0.24, 0.17, bmesh.new(), []
        for x in np.linspace(-long / 2, long / 2, 60):
            row = []
            for i in range(41):
                a = P + P * i / 40
                k = r * (1 + 0.05 * noise.noise(Vector((x * 3, math.cos(a) * 3, math.sin(a) * 3))))
                row.append(bm.verts.new((x, 0.01 + k * math.cos(a), 0.11 + 0.72 * k * math.sin(a))))
            rows.append(row)
        for a, b in zip(rows, rows[1:]):
            for i in range(40):
                bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
        for row in (rows[0], rows[-1]):
            bm.faces.new(row).material_index = 1
        o = fin(bm, oak, "log", None, (0, 0, 0), (0, 0, 0), smooth=False)
        o.data.materials.append(pale)
        for f in o.data.polygons:
            f.use_smooth = len(f.vertices) == 4
        box(pale, (long + 0.006, 0.312, 0.014), (0, 0.01, 0.108), None, bevel=0.005)
        for x, y in ((-1, -0.09), (1, -0.14)):
            ball(moss, 0.05, (x * (long / 2 - 0.05), y, 0.045), None, (1.5, 0.8, 0.7), n=18)
        for i in range(count):
            at = (-total / 2 + w / 2 + i * (w + gap), 0.01, LOG_TOP)
            box(mat("9a6a3c", 0.8, bump=0.4, scale=14), (w, 0.22, 0.006), at, None, bevel=0.003)

    return draw


def climber(pose):
    return lambda: put_under(group(rot=(0, 0, -0.35), size=0.82), squirrel(pose))


ALL = {
    "clearing": clearing,
    "leaves": leaves,
    "trunk": trunk,
    "nest": nest,
    "bough": bough,
    "stump": stump(False),
    "stump-disc": stump(True),
    **{f"block-{kind}": block(kind) for kind in WIDTH},
    **{f"log-letter-{n}": log("letter", n) for n in (1, 3, 4, 5, 6, 7)},
    **{f"log-syllable-{n}": log("syllable", n) for n in (2, 3, 4)},
    **{f"squirrel-{pose}": climber(pose) for pose in ("happy", "oops")},
}
# The squirrel blinks, looks round and cheers; it faces right to leap to the right.
LIVING = {
    "squirrel-happy": (alive.POSES, False),
    "squirrel-oops": (alive.POSES, False),
    "squirrel-happy-right": (alive.POSES, True),
}
# Width and height of the pictures larger than 300 by 300 units, and their share of the scale.
SIZES = {
    "clearing": (*CLEARING, 0.42),
    "leaves": (*LEAVES, 0.55),
    "trunk": (420, 2440, 0.6),
    "stump": (640, 440, 1),
    "log": (620, 300, 1),
}

for name in PIECES or {**ALL, **LIVING}:
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    R.seed(9)
    ALL[name.removesuffix("-right")]()
    frames, right = LIVING.get(name, (None, False))
    pose = frames and alive.living("squirrel", frames, right)
    w, h, part = SIZES.get(name.split("-")[0], (300, 300, 1))
    if name != "clearing":
        flat_camera(w, h, PER_UNIT, PITCH)
    if name.startswith(("stump", "block", "log", "trunk")):
        catch_shadows()
    sky()
    if name == "clearing":
        haze(8.2, 17, 0.62)
    scale = float(SCALE) * part
    cycles(int(SAMPLES), round(w * scale), round(h * scale))
    sc.view_settings.exposure = 0.42
    sc.render.film_transparent = name != "clearing"
    alive.shoot_all(os.path.join(os.path.abspath(OUT), f"{name}.png"), frames, pose)
    clear_air()
    print("drawn", name, flush=True)
