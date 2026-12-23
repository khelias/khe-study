"""Kujundite jooks in the lit world: a bog with a boardwalk, seen from the side by a camera without perspective, so its
strips repeat without a seam and slide past each other. Blender -b --python art/run.py -- OUT_DIR SAMPLES SCALE PIECE...
SCALE is the pixels per unit, the run's own pixels, 190 of them to one Blender unit (art/README.md)."""

import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenery import (  # noqa: E402
    bark,
    black,
    catch_shadows,
    clay,
    clear_air,
    cream,
    crown,
    dark_wood,
    flat_camera,
    group,
    haze,
    lerp,
    limb,
    painted,
    pale,
    put_under,
    rippled,
    rope,
    sheet,
    sky,
    smooth,
    spruce,
    squirrel,
    wood,
)
from kit import ball, box, clamp, cut, cyl, cycles, glow, lin, link, mat, sc, shoot, tube  # noqa: E402

OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
PER_UNIT, P = 190, math.pi
R = random.Random(11)
# What the squirrel runs on: the top of the boards.
BOARD = 0.135
TOP = BOARD + 0.016
# A strip repeats after this many units of the run.
STRIP = 1520
LONG = STRIP / PER_UNIT
moss = mat("8aa83c", 0.95, bump=0.8, scale=70)

# --- the bog, whose noise runs round a circle, so its left edge continues its right one


def rough(x, y, scale, seed):
    a, r = 2 * P * x / LONG, LONG / 2 / P * scale
    return noise.noise(Vector((r * math.cos(a) + seed * 3.1, r * math.sin(a) + seed, y * scale + seed)))


def shore(x, y):
    e = 0.75 * (rough(x, y * 1.7, 0.62, 14) + 0.35 * rough(x, y * 1.6, 1.7, 6)) + 0.06
    return e + smooth(6, 8, y) * 1.2


def height(x, y):
    e = shore(x, y)
    up = 0.045 + 0.07 * rough(x, y, 1.5, 3) + 0.035 * rough(x, y, 4, 9) + 0.10 * smooth(0.1, 0.5, e)
    return -0.12 + (max(up, 0.03) + 0.12) * smooth(-0.05, 0.09, e)


def ground(x, y):
    n = 0.5 + 0.5 * rough(x, y, 2.1, 5) + 0.14 * rough(x, y, 9, 5)
    k = 0.5 + 0.6 * rough(x, y, 3.3, 31)
    g = lerp(lerp(lin("6f8f35"), lin("9fae3f"), clamp(n * 1.6)), lin("d2bb55"), smooth(0.55, 0.9, n))
    g = lerp(g, lin("b4573a"), 0.75 * smooth(0.68, 0.95, k))
    return lerp(lin("7a6238"), g, smooth(0.015, 0.07, shore(x, y) + 0.02 * rough(x, y, 7, 0)))


def again(draw, x):
    """near a strip's edge a thing is drawn at the other edge too"""
    for at in (x, x + LONG, x - LONG):
        if abs(at) < LONG / 2 + 0.9:
            draw(at)


def bog(near, far):
    deep = lambda x, y: lerp(lin("5f9fae"), lin("1d5f86"), smooth(-0.02, -0.22, shore(x, y)))
    side, rows = LONG / 2 + 0.6, round((far - near) * 40)
    sheet(np.linspace(-side, side, 420), np.linspace(near, far, rows), height, ground, painted(0.95, bump=0.6, scale=90))
    sheet(np.linspace(-side, side, 300), np.linspace(near, far, rows), lambda x, y: 0, deep, rippled(painted(0.05)))


def plants(near, far, grass, berries):
    cotton, stem, berry = mat("fffaf0", 0.95), mat("8aa24a", 0.8), mat("c8323f", 0.4, coat=0.5)
    while grass:
        x, y = R.uniform(-LONG / 2, LONG / 2), R.uniform(near, far)
        if not 0 < shore(x, y) < 0.2:
            continue
        grass -= 1
        for _ in range(3):
            dx, dy = R.uniform(-0.05, 0.05), R.uniform(-0.04, 0.04)
            h, lean, z = R.uniform(0.09, 0.17), R.uniform(-0.02, 0.02), height(x, y)

            def blade(at):
                a = at + dx
                tube(
                    [(a, y + dy, z), (a + lean * 0.4, y + dy, z + h * 0.6), (a + lean, y + dy, z + h)],
                    0.0024,
                    stem,
                    None,
                )
                ball(cotton, 0.0125, (a + lean, y + dy, z + h), None, (1, 1, 1.2), n=10)

            again(blade, x)
    while berries:
        x, y = R.uniform(-LONG / 2, LONG / 2), R.uniform(near, far)
        if shore(x, y) > 0.06:
            berries -= 1
            again(lambda at: ball(berry, 0.0085, (at, y, height(x, y) + 0.006), None, n=8), x)


def pine_maker():
    needles = [crown(c, i + 3) for i, c in enumerate(("4d7f45", "5d8f47", "3f7048"))]
    trunk = mat("b06a3c", 0.8, bump=0.4, scale=30)

    def pine(x, y, s):
        lean, h, z = R.uniform(-0.05, 0.05), 0.62 * s, height(x, y)
        boughs = []
        for i in range(R.choice((3, 4, 4))):
            a, out = R.random() * 6, 0.10 * s * (i > 0)
            at = (lean * (1 - 0.2 * i) + out * math.cos(a), out * math.sin(a), h * (1.02 - 0.17 * i))
            boughs.append((R.choice(needles), at, a, (0.125 * s * (1 + 0.1 * i), 0.11 * s, 0.062 * s)))

        def draw(at):
            tube([(at, y, z - 0.02), (at + lean * 0.3, y, z + h * 0.5), (at + lean, y, z + h)], 0.016 * s, trunk, None)
            for me, (dx, dy, dz), a, size in boughs:
                link(bpy.data.objects.new("n", me), None, (at + dx, y + dy, z + dz), (0, 0, a), size)

        again(draw, x)

    return pine


def far_strip():
    bog(5.5, 12)
    meshes = [spruce(c, i) for i, c in enumerate(("2f6b4a", "3a7a4c", "245a45", "4b8a4e"))]
    planted = []
    for _ in range(4000):
        x, y = R.uniform(-LONG / 2, LONG / 2), R.uniform(6.5, 10.5)
        if any((x - a) ** 2 + (y - b) ** 2 < 0.05 for a, b in planted):
            continue
        planted.append((x, y))
        s, me, turn, z = R.uniform(0.75, 1.3), R.choice(meshes), (0, 0, R.random() * 6), height(x, y) - 0.02
        again(lambda at: link(bpy.data.objects.new("t", me), None, (at, y, z), turn, (s, s, s * 1.15)), x)


def middle_strip():
    bog(-1.2, 7)  # its cut edge lies behind the near strip
    plants(0.45, 3, 60, 160)
    pine, planted = pine_maker(), []
    for _ in range(5000):
        x, y = R.uniform(-LONG / 2, LONG / 2), R.uniform(0.7, 6.5)
        if shore(x, y) < 0.13 or rough(x, y, 0.8, 40) < -0.02 or R.random() < 0.8:
            continue
        if any((x - a) ** 2 + (y - b) ** 2 < 0.2 for a, b in planted):
            continue
        planted.append((x, y))
        pine(x, y, R.uniform(0.75, 1.3) * (1 - 0.055 * y))  # what a camera with perspective would make of it


def near_strip():
    bog(-8, -0.26)
    plants(-1.6, -0.34, 46, 130)
    plants(-6, -1.6, 50, 160)


# --- the boardwalk and what lies on it


def plank(i):
    m = (pale, wood, pale, pale, wood)[i]
    return lambda: box(m, (0.112, 0.44, 0.03), (0, 0, BOARD), None, (0, 0, (-0.014, 0.01, 0.004, -0.008, 0.016)[i]), 0.007)


def beam():
    for y in (-0.14, 0.14):
        box(dark_wood, (0.6, 0.05, 0.05), (0, y, BOARD - 0.04), None, bevel=0)
    for y in (-0.17, 0.17):
        cyl(dark_wood, 0.022, 0.26, (0, y, BOARD - 0.11), None, n=16)


def stump(h, r):
    def draw():
        cyl(bark, r * 1.12, h, (0, 0, TOP + h / 2), None, n=32, r2=r, bevel=0.008)
        cyl(pale, r * 0.9, 0.006, (0, 0, TOP + h), None, n=32)
        for k in (0.62, 0.35):
            bpy.ops.mesh.primitive_torus_add(major_radius=r * k, minor_radius=0.0025, location=(0, 0, TOP + h + 0.003))
            bpy.context.object.data.materials.append(wood)
        for a in (0.3, 2.2, 4.4):
            ball(moss, 0.024, (r * 0.95 * math.cos(a), r * 0.95 * math.sin(a), TOP + 0.01), None, (1, 1, 0.7), n=14)

    return draw


def boulder():
    o = ball(mat("9a9c98", 0.9, bump=0.5, scale=20), 0.1, (0, 0, TOP + 0.09), None, (1.02, 0.95, 0.95), n=64)
    for v in o.data.vertices:
        v.co *= 1 + 0.16 * noise.noise(v.co * 14)
    ball(moss, 0.075, (-0.01, 0.01, TOP + 0.145), None, (1.05, 0.9, 0.42), n=24)


def branch():
    """a pine beside the walk with one bough over it: run under, do not jump"""
    trunk, needles = mat("b06a3c", 0.8, bump=0.4, scale=30), [crown(c, i + 3) for i, c in enumerate(("4d7f45", "5d8f47"))]
    tube([(0.2, 0.42, 0), (0.24, 0.42, 0.42), (0.2, 0.42, 0.85), (0.23, 0.42, 1.0)], 0.026, trunk, None)
    tube([(0.22, 0.42, 0.62), (0.14, 0.22, 0.60), (0.02, 0.0, 0.53)], 0.014, trunk, None)
    puffs = (
        ((0, 0, TOP + 0.37), (0.10, 0.10, 0.095), 0),
        ((0.24, 0.42, 1.05), (0.2, 0.16, 0.09), 1),
        ((0.12, 0.42, 0.9), (0.14, 0.12, 0.07), 0),
        ((0.34, 0.42, 0.8), (0.14, 0.12, 0.065), 1),
    )
    for at, size, i in puffs:
        link(bpy.data.objects.new("n", needles[i]), None, at, (0, 0, i), size)


def mushroom():
    red = mat("c8323f", 0.4, coat=0.4)
    cyl(cream, 0.034, 0.08, (0, 0, TOP + 0.04), None, r2=0.026, bevel=0.006)
    ball(red, 0.11, (0, 0, TOP + 0.085), None, (1, 1, 0.55), n=48)
    for a, b in ((-0.045, 0.045), (0.04, 0.05), (0, 0.022), (0.075, 0.018), (-0.085, 0.015)):
        d = -math.sqrt(max(0, 0.11**2 - a * a - (b / 0.55) ** 2))
        ball(cream, 0.015, (a, d, TOP + 0.085 + b), None, (1, 0.5, 1), n=16)


def nut():
    o = group((0, 0, TOP), (0, 0.25, 0.2))
    shell, husk = mat("c98235", 0.3, coat=0.8), mat("8a9f45", 0.8)
    ball(shell, 0.05, (0, 0, 0), o, (1, 1, 1.15), n=32)
    ball(husk, 0.051, (0, 0, 0.026), o, (1, 1, 0.68), n=24)
    for k in range(8):
        a = k * P / 4
        ball(husk, 0.012, (0.046 * math.cos(a), 0.046 * math.sin(a), 0.014), o, (1, 1, 1.5), n=8)


GATE_W, GATE_H, PLATE = 1.06, 0.98, 0.665


def gate():
    for s in (-1, 1):
        cyl(dark_wood, 0.034, GATE_H, (s * GATE_W / 2, 0.10, TOP + GATE_H / 2), None, n=28, bevel=0.008)
        ball(moss, 0.05, (s * GATE_W / 2, 0.09, TOP + 0.01), None, (1, 1, 0.6), n=16)
    cyl(wood, 0.036, GATE_W + 0.16, (0, 0.10, TOP + GATE_H - 0.03), None, (0, P / 2, 0), n=28, bevel=0.01)


COLOURS = {"circle": "f0a818", "triangle": "2d62b8", "square": "c8323f", "pentagon": "2f8a57", "hexagon": "73389a"}


def plate(name):
    def draw():
        z = TOP + PLATE
        for s in (-1, 1):
            tube([(s * 0.10, 0.10, TOP + GATE_H - 0.05), (s * 0.10, 0.07, z + 0.11)], 0.005, rope, None, smooth=False)
        cyl(pale, 0.150, 0.04, (0, 0.06, z), None, (P / 2, 0, 0), n=64, bevel=0.01)
        bpy.ops.mesh.primitive_torus_add(
            major_radius=0.150, minor_radius=0.013, major_segments=64, location=(0, 0.055, z), rotation=(P / 2, 0, 0)
        )
        rim = bpy.context.object
        rim.data.materials.append(bark)
        for f in rim.data.polygons:
            f.use_smooth = True
        m = mat(COLOURS[name], 0.38, coat=0.5)
        n = {"triangle": 3, "square": 4, "pentagon": 5, "hexagon": 6}.get(name)
        if n is None:
            cyl(m, 0.088, 0.04, (0, 0.03, z), None, (P / 2, 0, 0), n=64, bevel=0.009)
            return
        r = {3: 0.104, 4: 0.106, 5: 0.092, 6: 0.09}[n]
        first = P / 2 + (P / 4 if n == 4 else 0)
        points = [(r * math.cos(first + i * 2 * P / n), r * math.sin(first + i * 2 * P / n)) for i in range(n)]
        cut(points, 0.03, m, None, th=0.012, bevel=0.011, loc=(0, z - (0.02 if n == 3 else 0)))

    return draw


def boom():
    """the bar across the walk, turning up round its left end"""
    red = mat("c8323f", 0.45, coat=0.3)
    for i in range(5):
        cyl(red if i % 2 == 0 else cream, 0.02, 0.066, (0.033 + i * 0.066, -0.1, TOP + 0.17), None, (0, P / 2, 0), n=24)


def boom_post():
    cyl(dark_wood, 0.03, 0.26, (0, -0.06, TOP + 0.13), None, n=24, bevel=0.006)


# --- the squirrel on the run


def runner(front, knee, hind, high, pitch=0.0, arch=0.0, tail=0.0):
    """a bounding squirrel facing right: where its front and hind paws and its knee are from the body's middle, how
    high that is over the boards, and how the back bends"""

    def draw():
        fur, light = mat("cf6a2c", 0.75, bump=0.3, scale=120), mat("fbe6c6", 0.8)
        o = group((0, 0, TOP + high), (0, -pitch, -0.16))
        hip, chest = (-0.075 + 0.035 * arch, 0, -0.012 * arch), (0.065 - 0.02 * arch, 0, 0.022 - 0.006 * arch)
        body = [
            (hip, 0.062, (1.15, 0.92, 1)),
            ((0, 0, 0.008 + 0.034 * arch), 0.054, (1.25, 0.9, 1)),
            (chest, 0.05, (1.1, 0.95, 1)),
            ((0.135, -0.004, 0.078), 0.066, (1.05, 1.02, 0.95)),
            ((0.196, -0.004, 0.062), 0.032, (1.05, 0.95, 0.8)),
        ]
        for s in (-1, 1):
            # the far pair runs a little ahead of the near one
            ahead = 0.016 * s
            y = s * 0.036
            body += limb((chest[0] + 0.02, y, -0.012), (front[0] + ahead, y, front[1]), 0.019, 0.0145)
            body += limb((hip[0], y, -0.012), (knee[0] + ahead, s * 0.046, knee[1]), 0.036, 0.021)
            body += limb((knee[0] + ahead, s * 0.046, knee[1]), (hind[0] + ahead, s * 0.046, hind[1]), 0.02, 0.0145)
            body += limb((0.118, s * 0.034, 0.125), (0.088, s * 0.046, 0.172), 0.02, 0.0075, 5)
        clay(body, fur, o)
        size = (0.03, 0.045, 0.057, 0.064, 0.066, 0.06, 0.047)
        bush = []
        for i in np.linspace(0, 6, 34):
            z = 0.022 + 0.052 * math.sin(i * 0.62 + tail) + 0.012 * i - 0.052 * math.sin(tail)
            bush.append(((hip[0] - 0.055 - 0.052 * i, 0, z), float(np.interp(i, range(7), size)), (1.05, 0.95, 1)))
        clay(bush, fur, o)
        x, _, z = bush[-1][0]
        clay([((x - 0.02, 0, z + 0.004), 0.033, (1.2, 0.95, 1)), ((x - 0.05, 0, z + 0.016), 0.02, (1.3, 1, 1))], light, o)
        clay([((0.02, -0.006, -0.024 + 0.03 * arch), 0.036, (1.8, 1, 0.6))], light, o)
        clay([((0.207, -0.006, 0.052), 0.025, (1, 1.05, 0.72))], light, o)
        for s in (-1, 1):
            ball(black, 0.0142, (0.166, s * 0.0565 - 0.003, 0.094), o, (0.9, 0.62, 1.18))
            ball(glow("ffffff", 2), 0.0045, (0.169, s * 0.0655 - 0.003, 0.1), o, n=12)
            ball(mat("f2a07a", 0.8), 0.013, (0.158, s * 0.060 - 0.003, 0.062), o, (0.9, 0.45, 0.6))
        ball(mat("4a2417", 0.3, coat=0.8), 0.0098, (0.231, -0.004, 0.072), o, (0.85, 1.15, 0.85))

    return draw


RUN = [
    runner((0.19, -0.055), (-0.15, -0.045), (-0.225, -0.062), 0.115, 0.04, 0, 0.0),
    runner((0.15, -0.098), (-0.14, -0.05), (-0.20, -0.028), 0.108, -0.12, 0.2, 0.35),
    runner((0.075, -0.098), (-0.09, -0.07), (-0.115, -0.05), 0.112, -0.10, 0.8, 0.6),
    runner((0.05, -0.085), (-0.01, -0.062), (0.0, -0.106), 0.12, 0.02, 1, 0.4),
    runner((0.12, -0.05), (-0.055, -0.065), (-0.075, -0.108), 0.112, 0.16, 0.6, 0.1),
    runner((0.18, -0.02), (-0.13, -0.06), (-0.175, -0.095), 0.112, 0.18, 0.15, -0.2),
]
standing = lambda pose, turn: lambda: put_under(group((0, 0, TOP), (0, 0, turn), 1.02), squirrel(pose))

ALL = {
    "far": far_strip,
    "middle": middle_strip,
    "near": near_strip,
    **{f"plank-{i + 1}": plank(i) for i in range(5)},
    "beam": beam,
    "stump": stump(0.12, 0.066),
    "stump-tall": stump(0.205, 0.07),
    "boulder": boulder,
    "branch": branch,
    "mushroom": mushroom,
    "nut": nut,
    "gate": gate,
    **{f"plate-{name}": plate(name) for name in COLOURS},
    "boom": boom,
    "boom-post": boom_post,
    **{f"run-{i + 1}": draw for i, draw in enumerate(RUN)},
    "wait": standing("happy", 0.55),
    "oops": standing("oops", 0.3),
}
# Half its height, the camera's pitch, its share of the scale, and where the mist begins, ends and how thick it gets.
STRIPS = {
    "far": (420, 5, 0.5, 31, 40.5, 0.84),
    "middle": (420, 7, 1, 29.9, 37, 0.8),
    "near": (420, 12, 1, 60, 80, 0),
}

for name in PIECES or ALL:
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    R.seed(11)
    ALL[name]()
    strip = STRIPS.get(name)
    if strip:
        tall, pitch, part, mist_from, mist_to, most = strip
        w, h = STRIP, 2 * tall
    else:
        w = h = 460 if name in ("gate", "branch") or name.startswith("plate") else 240
        pitch, part = 12, 1
        if name.startswith(("stump", "boulder", "mushroom")):
            catch_shadows(TOP)
    flat_camera(w, h, PER_UNIT, pitch, (0, 0, TOP))
    sky()
    if strip:
        haze(mist_from, mist_to, most)
    scale = float(SCALE) * part
    cycles(int(SAMPLES), round(w * scale), round(h * scale))
    sc.view_settings.exposure = 0.6 if name == "near" else 0.42
    sc.render.film_transparent = True
    shoot(os.path.join(os.path.abspath(OUT), f"{name}.png"))
    clear_air()
    print("drawn", name, flush=True)
