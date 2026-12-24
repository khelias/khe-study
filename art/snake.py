"""Numbrimadu's meadow from above, its row of trees, and the snake: a head turned sixteen ways and the balls of its body.
In the units of `art/animals.py`, 230 to a Blender unit.
Blender -b --python art/snake.py -- OUT_DIR SAMPLES SCALE PIECE... (art/README.md)"""

import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import railway  # noqa: E402
from animals import eye, pink, smooth  # noqa: E402
from scenery import catch_shadows, clay, crown, flat_camera, group, limb, painted, rough, sheet, sky, spruce  # noqa: E402
from kit import ball, cyl, cycles, link, mat, sc, shoot, tube  # noqa: E402

P, U, PITCH = math.pi, 230, 50
FLAT = math.sin(math.radians(PITCH))
R = random.Random(8)
# The ways the head turns and its frames each way; as WAYS and FACES in the game's pictures.ts.
WAYS, FACES = 16, ("calm", "blink", "open", "tongue")
MEADOW, TREES = (1400, 1100), (1400, 520)
SKIN, DARK, PALE = "57b84a", "2f8f45", "ffdf7a"


def meadow():
    w, h = MEADOW
    W, H = w / U / 2 + 0.2, h / U / 2 / FLAT + 0.2
    sheet(np.linspace(-W, W, 700), np.linspace(-H, H, 700), lambda x, y: 0.012 * rough(x, y, 3, 2), railway.grass, painted(0.95, bump=0.7, scale=110))
    railway.blades([(R.uniform(-W, W), R.uniform(-H, H), 0) for _ in range(int(W * H * 26))], 0.05)
    leaves = [mat(c, 0.6) for c in ("e09a34", "c8642a", "d9b83a")]
    for _ in range(int(W * H * 6)):
        ball(R.choice(leaves), R.uniform(0.014, 0.022), (R.uniform(-W, W), R.uniform(-H, H), 0.006), None, (1, 0.6, 0.16), n=10)
    white, yolk = mat("fbf6ea", 0.7), mat("f2bb35", 0.6)
    for _ in range(int(W * H * 4)):
        x, y = R.uniform(-W, W), R.uniform(-H, H)
        for k in range(6):
            a = k * P / 3
            ball(white, 0.011, (x + 0.014 * math.cos(a), y + 0.014 * math.sin(a), 0.03), None, (1, 1, 0.4), n=10)
        ball(yolk, 0.008, (x, y, 0.034), None, n=10)
    return (w, h), (0, 0, 0)


def trees():
    """the far edge of the meadow; every foot at the picture's own middle or behind it"""
    w, h = TREES
    meshes = [spruce(c, i) for i, c in enumerate(("2f6b4a", "3a7a4c", "245a45", "4b8a4e"))]
    crowns = [crown(c, i) for i, c in enumerate(("c9b23c", "e09a34", "8fae3f", "d97a2c"))]
    birch, half = mat("efe9dc", 0.7), w / U / 2 + 0.3
    for row in range(8):
        x = -half
        while x < half:
            y, s, turn = 0.02 + row * 0.3 + R.uniform(-0.07, 0.07), R.uniform(0.85, 1.25), (0, 0, R.random() * 6)
            if R.random() < 0.7:
                link(bpy.data.objects.new("t", R.choice(meshes)), None, (x, y, -0.02), turn, (s, s, s * 1.1))
            else:
                t = 0.24 * s
                cyl(birch, 0.014 * s, t, (x, y, t / 2), None, n=10)
                link(bpy.data.objects.new("c", R.choice(crowns)), None, (x, y, t + 0.09 * s), turn, (0.13 * s, 0.13 * s, 0.17 * s))
            x += R.uniform(0.2, 0.34)
    return (w, h), (0, 0, 0)


def head(way, look):
    turn = 2 * P * way / WAYS  # as on the screen: 0 to the right, a quarter down
    aim = math.atan2(-math.sin(turn) / FLAT, math.cos(turn))
    o = group(rot=(0, 0, aim + P / 2))  # it is modelled facing the camera
    coat, belly, dark = smooth(SKIN, 0.5), mat("f6e7a8", 0.7), mat("1f5a33", 0.5)
    parts = [((0, 0.012, 0.09), 0.086, (1.08, 1, 0.92)), ((0, -0.06, 0.078), 0.07, (1.18, 1.05, 0.74))]
    parts += [((s * 0.05, -0.012, 0.155), 0.036, (1, 1, 1)) for s in (-1, 1)]
    clay(parts, coat, o)
    clay([((0, -0.058, 0.05), 0.066, (1.16, 1.06, 0.6))], belly, o)
    for i, (x, y) in enumerate(((0, 0.05), (-0.034, 0.03), (0.034, 0.03))):
        ball(smooth(DARK, 0.5), 0.02 if i == 0 else 0.014, (x, y, 0.1685 - 6 * x * x), o, (1, 1.3, 0.3), n=20)
    white = mat("fffaf0", 0.35, coat=0.6)
    for s in (-1, 1):
        at = (s * 0.052, -0.03, 0.166)
        if look == "blink":
            arc = [(s * 0.052 + dx, -0.0615 + 9 * dx * dx, 0.17 - 5 * dx * dx) for dx in (-0.02, -0.01, 0, 0.01, 0.02)]
            tube(arc, 0.0042, dark, o)
        else:
            ball(white, 0.0285, at, o, (1, 0.85, 1))
            eye(o, (s * 0.049, -0.0535, 0.17), 0.0165)
        ball(pink, 0.015, (s * 0.076, -0.082, 0.082), o, (0.8, 0.6, 0.6))
        ball(dark, 0.0048, (s * 0.02, -0.1275, 0.094), o, n=12)
    if look == "open":
        ball(mat("7a1f2b", 0.6), 0.042, (0, -0.108, 0.058), o, (1.15, 0.62, 0.72))
        ball(mat("e8747c", 0.5, coat=0.4), 0.026, (0, -0.12, 0.044), o, (1.1, 0.7, 0.45))
    else:
        smile = [(x, -0.1335 + 7 * x * x, 0.066 + 5 * x * x) for x in [k * 0.012 for k in range(-4, 5)]]
        tube(smile, 0.0034, dark, o)
    if look == "tongue":
        red = mat("d8323f", 0.5, coat=0.4)
        tube([(0, -0.128, 0.062), (0, -0.165, 0.052), (0, -0.19, 0.056)], 0.0075, red, o)
        for s in (-1, 1):
            tube([(0, -0.188, 0.056), (s * 0.016, -0.215, 0.066)], 0.0055, red, o)


def bead(colour, number=False):
    def draw():
        o = group()
        ball(smooth(colour, 0.5), 0.084 if number else 0.076, (0, 0, 0.078), o, (1, 1, 0.94), n=56)

    return draw


def shade():
    """what a ball of the body throws, without the ball: the game lays them all under the whole snake"""
    bead(SKIN)()
    for o in sc.collection.objects:
        o.visible_camera = False


def apple():
    o = group(rot=(0, 0, 0.3), size=1.12)
    red = mat("cf2f2a", 0.32, coat=0.8)
    clay([((0.034 * math.cos(a), 0.034 * math.sin(a), 0.1), 0.076, (1, 1, 1.04)) for a in [k * P / 2.5 for k in range(5)]], red, o)
    tube([(0, 0, 0.165), (0.006, 0, 0.2), (0.022, 0, 0.232)], 0.0078, mat("5a3a22", 0.8), o)
    leaf = ball(mat("5fa03a", 0.6), 0.042, (0.058, 0.0, 0.215), o, (1, 0.5, 0.16))
    leaf.rotation_euler = (0.3, -0.35, 0.2)


def berry():
    o = group()
    ball(mat("3f57a6", 0.45, coat=0.3), 0.046, (0, 0, 0.046), o, (1, 1, 0.94))
    for k in range(5):
        a = k * P / 2.5
        ball(mat("2a3b78", 0.6), 0.0095, (0.014 * math.cos(a), 0.014 * math.sin(a), 0.089), o, (1, 1, 0.6), n=12)
    leaf = ball(mat("5fa03a", 0.6), 0.032, (0.045, 0.02, 0.02), o, (1, 0.55, 0.16))
    leaf.rotation_euler = (0, -0.3, 0.5)


def stone(seed):
    def draw():
        o = group(rot=(0, 0, seed * 1.3))
        local = random.Random(seed)
        parts = [((local.uniform(-0.055, 0.055), local.uniform(-0.04, 0.04), local.uniform(0.03, 0.06)), local.uniform(0.07, 0.095), (1.15, 1, 0.8)) for _ in range(5)]
        clay(parts, mat("9a9c98", 0.9, bump=0.8, scale=36), o, voxel=0.012)
        moss = [((local.uniform(-0.07, 0.03), local.uniform(-0.03, 0.05), 0.112), 0.04, (1.2, 1, 0.35)) for _ in range(3)]
        clay(moss, mat("86a63c", 0.95, bump=1.0, scale=90), o)

    return draw


def burrow():
    o = group()
    soil = [mat(c, 0.95, bump=0.8, scale=60) for c in ("7a5334", "8b623f", "6a4529")]
    for i in range(70):
        a = i * 2.39996
        far = R.uniform(0.125, 0.2)
        ball(soil[i % 3], R.uniform(0.022, 0.042), (far * math.cos(a), far * math.sin(a), 0.012), o, (1, 1, 0.7), n=12)
    cyl(mat("1c120c", 1.0), 0.14, 0.02, (0, 0, 0.012), o, n=48, bevel=0.004)


# How large each picture is; the head's is in frames.
THINGS = {
    "meadow": meadow,
    "trees": trees,
    "body": bead(SKIN),
    "body-dark": bead(DARK),
    "body-number": bead(PALE, True),
    "shade": shade,
    "apple": apple,
    "berry": berry,
    "stone-1": stone(3),
    "stone-2": stone(7),
    "burrow": burrow,
}
HEADS = [f"head@{way * len(FACES) + k}" for way in range(WAYS) for k in range(len(FACES))]

if __name__ == "__main__":
    OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
    for name in PIECES or [*THINGS, *HEADS]:
        out = os.path.join(os.path.abspath(OUT), f"{name}.png")
        if os.path.exists(out):
            continue
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o)
        R.seed(8)
        railway.R.seed(8)
        base, _, frame = name.partition("@")
        if base == "head":
            head(int(frame) // len(FACES), FACES[int(frame) % len(FACES)])
            made = (150, 150), (0, 0, 0.08)
        else:
            made = THINGS[base]() or ((150, 150), (0, 0, 0.05))
        (w, h), target = made
        flat_camera(w, h, U, PITCH, target)
        if base not in ("meadow", "trees", "head") and not base.startswith("body"):
            catch_shadows()
        sky()
        sun = next(o for o in bpy.data.objects if o.type == "LIGHT")
        sun.rotation_euler = Vector((0.80, 0.42, -1.5)).to_track_quat("-Z", "Y").to_euler()
        cycles(int(SAMPLES), round(w * float(SCALE)), round(h * float(SCALE)))
        sc.view_settings.exposure = 0.42
        sc.render.film_transparent = True
        shoot(out)
        print("drawn", name, flush=True)
