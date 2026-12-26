"""The child's camp in four places along the river (`summer`, `autumn`, `winter`, `sea`): the empty scene, and each thing
the child picks alone, its shadow and its parts apart, to be laid over it. `full` draws the whole camp at once, to look at:
Blender -b --python art/camp.py -- PLACE OUT_DIR SAMPLES SCALE [PIECE...] (art/README.md)."""

import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import animals  # noqa: E402
from bank import H, OUT, PIECES, R, SCENE, W, at, fire, height, land, look_from, tent  # noqa: E402
from scenery import (  # noqa: E402
    bark,
    black,
    brass,
    crown,
    dark_wood,
    group,
    haze,
    pale,
    put_under,
    rope,
    sky,
    spruce,
    wood,
)
from kit import ball, box, cut, cyl, fin, glow, lamp, link, mat, sc, shoot, tube  # noqa: E402

# --- what a child picks for the camp: each function draws one thing where it stands

FIRE = (1.02, -0.5)
# The places a thing can have, the same in every camp, clear of the spots where the animals stand.
LEFT, RIGHT, FLANK, MIDDLE, WATER = (0.54, -0.98), (1.52, -0.95), (1.8, -0.42), (1.27, 0.16), (0.42, -1.4)


# Of the thing being drawn: where each of its parts stands, and what was there before the part. A part is a layer of its
# own, so that somebody can stand between two logs of one thing.
PARTS = []


def part(x, y):
    """what is made from here on stands at this point of the ground"""
    PARTS.append(((x, y), set(bpy.data.objects)))


def stand(x, y, turn=0.0, size=1.0):
    part(x, y)
    return group((x, y, height(x, y)), (0, 0, turn), size)


def m(colour, dull=0.55, coat=0.25):
    return mat(colour, dull, coat=coat)


RED, BLUE, SUN, WHITE = "c8323f", "2d5fae", "f2b632", "fbf4e4"


def log(o, length=0.42, r=0.055, z=0.055):
    cyl(bark, r, length, (0, 0, z), o, (0, math.pi / 2, 0), n=32, bevel=0.01)
    for s in (-1, 1):
        cyl(pale, r * 0.9, 0.006, (s * (length / 2 + 0.002), 0, z), o, (0, math.pi / 2, 0), n=32)


def strung(a, b, hang, n=9, sag=0.16):
    """a line between two posts, with `hang` at each of its points"""
    part(b[0], b[1] + 0.12)  # its right post stands behind the big thing
    ends = []
    for x, y, h in (a, b):
        cyl(dark_wood, 0.017, h, (x, y, height(x, y) + h / 2), None, n=16)
        ends.append((x, y, height(x, y) + h - 0.02))
    points = []
    for i in range(n + 1):
        t = i / n
        x, y, z = (ends[0][j] + (ends[1][j] - ends[0][j]) * t for j in range(3))
        points.append((x, y, z - sag * 4 * t * (1 - t)))
    tube(points, 0.004, dark_wood, None)
    for i, p in enumerate(points[1:-1]):
        hang(i, p)


BACK = ((0.12, 0.32, 0.72), (1.32, 0.42, 0.86))


def lights():
    strung(
        *BACK,
        lambda i, p: ball(
            glow(("ffd36b", "ff9d5c", "8fd6ff", "ffe9a8")[i % 4], 7), 0.028, (p[0], p[1], p[2] - 0.03), None
        ),
    )


def bunting():
    def flag(i, p):
        cut(
            [(-0.055, 0), (0.055, 0), (0, -0.13)],
            p[1],
            m((RED, SUN, BLUE, WHITE)[i % 4], 0.8, 0),
            None,
            th=0.002,
            loc=(p[0], p[2]),
        )

    strung(*BACK, flag, n=10)


def seats():
    for x, y, turn in ((1.42, -0.42, -0.7), (1.06, -0.14, 0.05)):
        log(stand(x, y, turn))


def swing():
    o = stand(1.0, 0.62, 0.15)
    for s in (-0.3, 0.3):
        for d in (-0.14, 0.14):
            tube([(s, 0, 0.62), (s * 1.12, d, -0.02)], 0.017, dark_wood, o, smooth=False)
    cyl(wood, 0.019, 0.68, (0, 0, 0.62), o, (0, math.pi / 2, 0), n=16)
    seat = -0.13  # clear of the bear, who stands before the middle
    for s in (-0.1, 0.1):
        tube([(seat + s, 0, 0.62), (seat + s, -0.05, 0.17)], 0.005, rope, o, smooth=False)
    box(m(RED), (0.26, 0.1, 0.02), (seat, -0.05, 0.165), o, bevel=0.006)


def telescope():
    o = stand(*FLANK, -0.35, 0.95)
    for a in (0.4, 2.5, 4.6):
        tube([(0, 0, 0.27), (0.15 * math.cos(a), 0.12 * math.sin(a), 0.005)], 0.014, dark_wood, o, smooth=False)
    q = group((0, 0, 0.32), (0, 0.95, 0), 1, o)
    navy = mat("2d4f9e", 0.35, coat=0.6)
    cyl(navy, 0.062, 0.26, (0, 0, 0.1), q, bevel=0.006)
    cyl(brass, 0.074, 0.045, (0, 0, 0.235), q, bevel=0.008)
    cyl(navy, 0.046, 0.13, (0, 0, -0.09), q, bevel=0.005)


def flowers():
    for x, y in ((0.55, -1.02), (0.68, -1.1), (1.98, -0.8)):
        part(x, y)
        for i in range(12):
            a, b = x + R.uniform(-0.15, 0.15), y + R.uniform(-0.08, 0.08)
            z, h = height(a, b), R.uniform(0.05, 0.08)
            cyl(mat("5f9f4a", 0.7), 0.004, h, (a, b, z + h / 2), None, n=8)
            petal = m(("f7a6c0", SUN, RED, WHITE)[i % 4], 0.6, 0)
            for k in range(5):
                t = k * math.tau / 5
                ball(petal, 0.012, (a + 0.013 * math.cos(t), b + 0.013 * math.sin(t), z + h), None, (1, 1, 0.7), n=10)
            ball(mat("e08a2e", 0.6), 0.008, (a, b, z + h + 0.005), None, n=10)


def picnic():
    o = stand(*RIGHT, -0.25)
    z = 0.012
    for i in range(6):
        for k in range(5):
            box(
                m(RED if (i + k) % 2 else WHITE, 0.9, 0),
                (0.08, 0.08, 0.01),
                (-0.2 + i * 0.08, -0.16 + k * 0.08, z),
                o,
                bevel=0.001,
            )
    basket = mat("c08a4a", 0.8, bump=0.8, scale=70)
    cyl(basket, 0.075, 0.09, (-0.09, 0.06, 0.06), o, r2=0.09, n=40, bevel=0.006)
    tube([(-0.17, 0.06, 0.1), (-0.17, 0.06, 0.2), (-0.01, 0.06, 0.2), (-0.01, 0.06, 0.1)], 0.008, basket, o)
    for i, (x, y) in enumerate(((-0.12, 0.05), (-0.07, 0.08), (-0.06, 0.03))):
        ball(m((RED, "7fae3f", RED)[i], 0.35, 0.5), 0.032, (x, y, 0.115), o)
    cyl(m(WHITE), 0.05, 0.008, (0.1, -0.05, 0.022), o, bevel=0.002)
    cyl(mat("e0a45a", 0.7), 0.034, 0.024, (0.1, -0.05, 0.036), o, bevel=0.006)
    ball(m(RED, 0.4, 0.5), 0.012, (0.1, -0.05, 0.055), o)


def boat():
    part(*WATER)
    o = group((*WATER, -0.005), (0, 0, 0.45), 0.75)
    ball(m(RED, 0.4, 0.5), 0.2, (0, 0, 0.06), o, (1.35, 0.62, 0.55))
    ball(mat("7a4a28", 0.8), 0.18, (0, 0, 0.115), o, (1.3, 0.56, 0.32))
    tube([(0, 0, 0.1), (0, 0, 0.6)], 0.009, dark_wood, o, smooth=False)
    cut([(0.02, 0.18), (0.26, 0.2), (0.02, 0.58)], 0, m(WHITE, 0.7, 0), o, th=0.004)
    cut([(-0.02, 0.2), (-0.16, 0.21), (-0.02, 0.5)], 0, m(SUN, 0.7, 0), o, th=0.004)


def treehouse():
    o = stand(1.68, 0.42)
    c = [crown(k, 30 + i) for i, k in enumerate(("8fae3f", "9dbb45", "7f9f3a"))]
    tube([(0, 0, -0.05), (0.02, 0, 0.5), (0, 0, 1.25)], 0.1, bark, o)
    for x, y, z, r in (
        (0, 0.12, 1.5, 0.46),
        (-0.36, 0.12, 1.28, 0.34),
        (0.38, 0.12, 1.3, 0.36),
        (0.05, 0.2, 1.75, 0.34),
    ):
        link(bpy.data.objects.new("leaves", c[int(r * 100) % 3]), o, (x, y, z), (0, 0, x * 5), (r, r, r * 0.85))
    box(wood, (0.82, 0.6, 0.04), (0, -0.2, 0.62), o, bevel=0.01)
    for sx in (-0.38, 0.38):
        tube([(sx, -0.46, 0.62), (sx * 0.2, -0.05, 0.3)], 0.018, dark_wood, o)
    put_under(group((0.02, -0.18, 0.64), (0, 0, 0), 0.98, o), animals.house)
    for s in (-0.05, 0.05):
        tube([(-0.32 + s, -0.55, 0.63), (-0.36 + s, -0.72, 0)], 0.01, pale, o, smooth=False)
    for k in range(8):
        t = (k + 0.5) / 8
        box(pale, (0.12, 0.012, 0.014), (-0.36 + 0.04 * t, -0.72 + 0.17 * t, 0.63 * t), o)


# autumn


def kettle():
    # A little before the fire, so that the pot hangs over the flame, and low, so that the bear sees over it.
    o = stand(FIRE[0], FIRE[1] - 0.06, 0, 0.85)
    top = (0, 0, 0.44)
    for a in (0.5, 2.6, 4.7):
        tube([top, (0.21 * math.cos(a), 0.19 * math.sin(a), 0)], 0.012, dark_wood, o, smooth=False)
    tube([top, (0, 0, 0.27)], 0.004, black, o, smooth=False)
    iron = mat("3a3f45", 0.45, coat=0.4)
    ball(iron, 0.09, (0, 0, 0.19), o, (1, 1, 0.8))
    cyl(iron, 0.088, 0.02, (0, 0, 0.235), o, bevel=0.004)
    cyl(mat("d97a2c", 0.5, coat=0.5), 0.078, 0.004, (0, 0, 0.246), o)
    tube([(-0.085, 0, 0.23), (0, 0, 0.32), (0.085, 0, 0.23)], 0.005, iron, o)


def scarecrow():
    o = stand(*FLANK, -0.1)
    straw, sack = mat("e3bf62", 0.9, bump=0.8, scale=90), mat("e9cf9c", 0.85, bump=0.4, scale=80)
    cyl(dark_wood, 0.018, 0.4, (0, 0, 0.2), o, n=16)
    shirt = m("3f7fb0", 0.85, 0)
    cyl(shirt, 0.105, 0.24, (0, 0, 0.4), o, r2=0.07, n=28, bevel=0.01)
    cyl(shirt, 0.034, 0.44, (0, 0, 0.47), o, (0, math.pi / 2, 0), n=20)
    for s in (-1, 1):
        for k in range(7):
            tube(
                [(s * 0.21, 0, 0.47), (s * 0.29, R.uniform(-0.03, 0.03), 0.47 + R.uniform(-0.05, 0.05))],
                0.004,
                straw,
                o,
                smooth=False,
            )
    box(m(RED, 0.9, 0), (0.05, 0.02, 0.05), (0.03, -0.095, 0.36), o)
    ball(sack, 0.082, (0, 0, 0.6), o)
    for s in (-0.03, 0.03):
        ball(black, 0.011, (s, -0.075, 0.615), o, n=14)
    tube([(-0.03, -0.074, 0.575), (0, -0.082, 0.565), (0.03, -0.074, 0.575)], 0.004, dark_wood, o)
    cyl(straw, 0.15, 0.012, (0, 0, 0.65), o, n=36)
    cyl(straw, 0.075, 0.09, (0, 0, 0.695), o, r2=0.05, n=30, bevel=0.01)
    cyl(m(RED, 0.8, 0), 0.077, 0.02, (0, 0, 0.665), o, n=30)


def pumpkin(o, x, y, r, colour="e0752a"):
    skin = mat(colour, 0.5, coat=0.3)
    for k in range(9):
        a = k * math.tau / 9
        ball(skin, r * 0.62, (x + r * 0.5 * math.cos(a), y + r * 0.5 * math.sin(a), r * 0.62), o, (1, 1, 1.12), n=20)
    tube([(x, y, r * 1.15), (x + r * 0.05, y, r * 1.45), (x + r * 0.2, y, r * 1.6)], r * 0.1, mat("6f7f3a", 0.8), o)


def pumpkins():
    o = stand(0.5, -0.92)
    pumpkin(o, 0, 0.02, 0.085)
    pumpkin(o, 0.17, -0.04, 0.06, "e89a35")
    pumpkin(o, -0.13, -0.06, 0.05, "d9622a")


def barrow():
    o = stand(*RIGHT, 0.35, 1.05)
    tin = m("3f8f6a", 0.45, 0.5)
    for x, y, w, d in (
        (0, -0.085, 0.26, 0.012),
        (0, 0.085, 0.26, 0.012),
        (-0.125, 0, 0.012, 0.17),
        (0.125, 0, 0.012, 0.17),
    ):
        box(tin, (w, d, 0.09), (x, y, 0.15), o, bevel=0.004)
    box(tin, (0.26, 0.17, 0.012), (0, 0, 0.11), o)
    for s in (-0.07, 0.07):
        tube([(-0.2, 0, 0.055), (0, s, 0.1), (0.3, s, 0.17)], 0.01, wood, o, smooth=False)
        tube([(0.1, s, 0.11), (0.12, s, 0)], 0.01, wood, o, smooth=False)
    cyl(black, 0.055, 0.03, (-0.2, 0, 0.055), o, (math.pi / 2, 0, 0), n=32, bevel=0.008)
    for i in range(16):
        x, y = R.uniform(-0.1, 0.1), R.uniform(-0.06, 0.06)
        ball(
            m((RED, "d9a02e", "8fae3f")[i % 3], 0.35, 0.5),
            0.034,
            (x, y, 0.185 + R.uniform(0, 0.03) + 0.04 * (1 - abs(x) * 9)),
            o,
            n=20,
        )


def leaf_pile():
    put_under(stand(*MIDDLE), animals.heap)
    x, y = MIDDLE[0] + 0.16, MIDDLE[1] + 0.1
    o = group((x, y, height(x, y)), (0, 0, 0.2))
    tube([(0, 0, 0.0), (-0.06, 0.02, 0.5)], 0.011, pale, o, smooth=False)
    for k in range(7):
        tube([(-0.06, 0.02, 0.49), (-0.13 + k * 0.022, 0.02, 0.58)], 0.004, mat("7f8583", 0.4, 0.8), o, smooth=False)


def fishing():
    o = stand(0.68, -1.16)
    tube([(0.02, 0, 0), (-0.08, -0.04, 0.34), (-0.3, -0.14, 0.56)], 0.008, wood, o)
    tube([(-0.3, -0.14, 0.56), (-0.32, -0.18, -0.1)], 0.002, mat("f4f4f0", 0.6), o, smooth=False)
    ball(m(RED, 0.4, 0.5), 0.026, (-0.32, -0.18, -0.09), o)
    cyl(mat("9fb0b8", 0.35, 0.7), 0.05, 0.09, (0.09, 0.03, 0.045), o, r2=0.06, n=36, bevel=0.003)
    fish = m("f08a3c", 0.35, 0.6)
    ball(fish, 0.03, (0.09, 0.03, 0.1), o, (0.55, 0.4, 1.3))
    cut([(0.09, 0.13), (0.12, 0.17), (0.06, 0.17)], 0.03, fish, o, th=0.004)


def windmill():
    o = stand(1.66, 0.46, -0.12, 1.1)
    wall, roof = mat("f2e6c8", 0.75, bump=0.3, scale=40), m("a8402e", 0.6, 0.2)
    cyl(mat("9a9c98", 0.9, bump=0.5, scale=20), 0.34, 0.16, (0, 0, 0.06), o, n=48, bevel=0.01)
    cyl(wall, 0.3, 0.86, (0, 0, 0.55), o, r2=0.2, n=8, bevel=0.012)
    cyl(wood, 0.25, 0.03, (0, 0, 0.985), o, n=40, bevel=0.005)
    ball(roof, 0.23, (0, 0, 0.99), o, (1, 1, 1.05))
    box(mat("3a7fa8", 0.6), (0.15, 0.02, 0.27), (0, -0.285, 0.26), o, bevel=0.01)
    for z in (0.62, 0.84):
        box(m(WHITE), (0.12, 0.03, 0.12), (0, -0.245 + (z - 0.62) * 0.12, z), o, bevel=0.006)
        box(mat("3a5f78", 0.15, coat=1), (0.09, 0.034, 0.09), (0, -0.246 + (z - 0.62) * 0.12, z), o, bevel=0.003)
    hub = group((0, -0.29, 1.03), (0, 0.42, 0), 1, o)
    cyl(dark_wood, 0.035, 0.16, (0, 0.05, 0), hub, (math.pi / 2, 0, 0), n=24, bevel=0.004)
    for k in range(4):
        sail = group((0, -0.03, 0), (0, k * math.pi / 2, 0), 1, hub)
        box(dark_wood, (0.02, 0.018, 0.6), (0, 0, 0.3), sail)
        box(m(WHITE, 0.8, 0), (0.12, 0.006, 0.42), (0.065, 0, 0.36), sail)
        for z in range(5):
            box(dark_wood, (0.13, 0.012, 0.008), (0.065, -0.004, 0.16 + z * 0.1), sail, bevel=0.001)


# winter


def snow():
    return mat("f6fafd", 0.8, bump=0.25, scale=50)


def snowman():
    o = stand(1.88, -0.4, -0.1, 0.85)
    for r, z in ((0.17, 0.14), (0.125, 0.36), (0.09, 0.53)):
        ball(snow(), r, (0, 0, z), o)
    cyl(mat("e08a2e", 0.6), 0.002, 0.09, (0, -0.12, 0.53), o, (math.pi / 2, 0, 0), r2=0.017, n=16)
    for s in (-0.032, 0.032):
        ball(black, 0.011, (s, -0.083, 0.56), o, n=14)
    for z in (0.32, 0.38, 0.44):
        ball(black, 0.012, (0, -0.125 + abs(z - 0.36) * 0.12, z), o, n=14)
    scarf = m(RED, 0.9, 0)
    ring = [(0.085 * math.cos(a), 0.085 * math.sin(a), 0.465) for a in np.linspace(0, math.tau, 17)]
    tube(ring, 0.024, scarf, o)
    tube([(0.05, -0.075, 0.46), (0.08, -0.12, 0.4), (0.07, -0.135, 0.3)], 0.021, scarf, o)
    for s in (-1, 1):
        tube([(s * 0.11, 0, 0.38), (s * 0.27, -0.02, 0.5)], 0.008, dark_wood, o)
    cyl(mat("2b3138", 0.6), 0.1, 0.012, (0, 0, 0.605), o, n=36)
    cyl(mat("2b3138", 0.6), 0.066, 0.1, (0, 0, 0.655), o, n=36, bevel=0.006)


def fir():
    o = stand(0.86, 0.46)
    link(bpy.data.objects.new("fir", spruce("2f7a4c", 3)), o, (0, 0, 0), (0, 0, 0.4), 1.35)
    for i in range(24):
        t = i / 24
        z, a = 0.14 + 0.52 * t, i * 2.4
        r = 0.2 * (1 - t) + 0.02
        ball(glow(("ffd36b", "ff6f5c", "8fd6ff")[i % 3], 6), 0.017, (r * math.cos(a), r * math.sin(a), z), o, n=16)
    star = [
        (
            0.075 * (1 if k % 2 == 0 else 0.45) * math.sin(k * math.pi / 5),
            0.075 * (1 if k % 2 == 0 else 0.45) * math.cos(k * math.pi / 5),
        )
        for k in range(10)
    ]
    cut(star, 0, glow("ffc83d", 2.2), o, th=0.012, loc=(0, 0.83))


def sledge():
    o = stand(*RIGHT, 0.45, 1.05)
    for s in (-0.075, 0.075):
        tube([(-0.2, s, 0.12), (-0.24, s, 0.07), (-0.18, s, 0.015), (0.2, s, 0.015)], 0.009, m(RED, 0.4, 0.5), o)
        for x in (-0.12, 0.12):
            cyl(dark_wood, 0.009, 0.08, (x, s, 0.055), o, n=12)
    for i in range(4):
        box(wood if i % 2 else pale, (0.36, 0.036, 0.016), (0, -0.066 + i * 0.044, 0.1), o, bevel=0.004)
    tube([(-0.21, -0.07, 0.12), (-0.34, 0, 0.06), (-0.4, 0.02, 0.01)], 0.004, rope, o)
    box(m("7a5fae", 0.6, 0.3), (0.12, 0.12, 0.1), (0.04, 0, 0.158), o, bevel=0.006)
    box(m(SUN, 0.6, 0.3), (0.124, 0.022, 0.104), (0.04, 0, 0.158), o, bevel=0.004)
    box(m(SUN, 0.6, 0.3), (0.022, 0.124, 0.104), (0.04, 0, 0.158), o, bevel=0.004)


def lanterns():
    part(*LEFT)
    for x, y, size in ((0.54, -0.98, 1), (0.72, -1.05, 0.8), (0.38, -0.88, 0.7)):
        o = group((x, y, height(x, y)), (0, 0, 0), size)
        for ring, (r, n) in enumerate(((0.085, 9), (0.06, 6), (0.032, 3))):
            for k in range(n):
                a = k * math.tau / n + ring * 0.3
                ball(snow(), 0.034, (r * math.cos(a), r * math.sin(a), 0.03 + ring * 0.052), o, n=20)
        ball(snow(), 0.034, (0, 0, 0.18), o, n=20)
        ball(glow("ffb04a", 9), 0.032, (0, 0, 0.07), o)
        lamp("POINT", o, (0, -0.02, 0.09), 0.9, (1, 0.6, 0.25), 0.03)


def cocoa():
    """a bench by the fire with a rug and two mugs"""
    o = stand(1.42, -0.42, -0.7)
    log(o, 0.46)
    box(m("3f7fb0", 0.95, 0), (0.2, 0.13, 0.012), (-0.05, 0, 0.115), o, bevel=0.004)
    for y in (-0.03, 0.02):
        box(m(WHITE, 0.95, 0), (0.202, 0.016, 0.014), (-0.05, y, 0.115), o, bevel=0.002)
    log(stand(1.06, -0.14, 0.05))
    for i, (x, y) in enumerate(((0.9, -0.15), (1.23, -0.13))):
        cup = group((x, y, height(x, y) + 0.135), (0, 0, 0.4 * i), 1)
        cyl(m((RED, WHITE)[i]), 0.028, 0.05, (0, 0, 0), cup, n=28, bevel=0.003)
        cyl(mat("6b3f22", 0.5, coat=0.5), 0.024, 0.004, (0, 0, 0.025), cup)
        tube([(0.026, 0, 0.012), (0.05, 0, 0), (0.026, 0, -0.012)], 0.005, m((RED, WHITE)[i]), cup)


def igloo():
    o = stand(*MIDDLE, -0.1)
    for row in range(6):
        up = row * math.pi / 13
        r, z = 0.27 * math.cos(up), 0.27 * math.sin(up)
        n = max(4, round(12 * math.cos(up)))
        for k in range(n):
            a = (k + 0.5 * (row % 2)) * math.tau / n
            box(
                snow(),
                (0.05, math.tau * r / n * 0.95, 0.066),
                (r * math.cos(a), r * math.sin(a), z + 0.03),
                o,
                (0, -up, a),
                bevel=0.012,
            )
    ball(snow(), 0.262, (0, 0, 0.02), o)
    q = group((0, -0.27, 0), (0, 0, 0), 1, o)
    cyl(snow(), 0.12, 0.16, (0, 0, 0.03), q, (math.pi / 2, 0, 0), n=40, bevel=0.02)
    cyl(mat("24485c", 0.9), 0.085, 0.165, (0, -0.002, 0.03), q, (math.pi / 2, 0, 0), n=40)


def ice_hole():
    part(*WATER)
    x, y = WATER
    floe = [(0.27 * (1 + 0.1 * math.sin(3 * a)) * math.cos(a), 0.2 * math.sin(a)) for a in np.linspace(0, 6.1, 26)]
    cut(floe, 0, mat("eef8fc", 0.5, coat=0.6), group((x, y, 0.012), (math.pi / 2, 0, 0)), th=0.03)
    cyl(mat("12506e", 0.1, coat=1), 0.075, 0.004, (x, y, 0.047), None, n=40)
    o = stand(0.68, -1.16)
    tip = (x - 0.68, y + 1.16)
    tube([(0, 0, 0), (tip[0] * 0.4, tip[1] * 0.4, 0.3), (*tip, 0.42)], 0.008, wood, o)
    tube([(*tip, 0.42), (*tip, 0.03 - o.location.z)], 0.002, mat("30363c", 0.6), o, smooth=False)


def ice_slide():
    o = stand(1.66, 0.44, 0, 1.15)
    ice, edge = mat("a9d8ee", 0.12, coat=1, sub=0.2), mat("d9f0fa", 0.35, coat=0.6)
    for x, y, h, r in ((-0.26, 0.12, 0.72, 0.12), (0.26, 0.12, 0.72, 0.12), (0, 0.24, 1.02, 0.16)):
        cyl(ice, r, h, (x, y, h / 2), o, n=32, bevel=0.008)
        for k in range(8):
            a = k * math.tau / 8
            box(
                edge,
                (0.05, 0.05, 0.07),
                (x + r * 0.92 * math.cos(a), y + r * 0.92 * math.sin(a), h + 0.03),
                o,
                (0, 0, a),
                bevel=0.008,
            )
    for x, h, flag in ((-0.26, 0.72, RED), (0, 1.02, SUN), (0.26, 0.72, BLUE)):
        y = 0.24 if x == 0 else 0.12
        cyl(dark_wood, 0.008, 0.24, (x, y, h + 0.12), o, n=12)
        cut([(0, 0), (0.15, -0.045), (0, -0.09)], y, m(flag, 0.7, 0), o, th=0.002, loc=(x + 0.008, h + 0.24))
    box(ice, (0.52, 0.12, 0.5), (0, 0.12, 0.25), o, bevel=0.01)
    box(edge, (0.56, 0.16, 0.03), (0, 0.12, 0.51), o, bevel=0.008)
    path = [(0, 0.05 - 0.5 * t, 0.5 * (1 - t) ** 1.7 + 0.03) for t in np.linspace(0, 1, 14)]
    for (_, y0, z0), (_, y1, z1) in zip(path, path[1:]):
        length, tilt = math.hypot(y1 - y0, z1 - z0), math.atan2(z1 - z0, y1 - y0)
        box(ice, (0.2, length * 1.15, 0.03), (0, (y0 + y1) / 2, (z0 + z1) / 2), o, (tilt, 0, 0), bevel=0.002)
        for s in (-0.11, 0.11):
            box(
                edge, (0.03, length * 1.2, 0.09), (s, (y0 + y1) / 2, (z0 + z1) / 2 + 0.02), o, (tilt, 0, 0), bevel=0.008
            )


# the sea


def hut():
    o = stand(0.88, 0.5, -0.05, 1.1)
    w, d, h = 0.36, 0.3, 0.42
    for i in range(6):
        x = (i - 2.5) * w / 6
        stripe = m("3a9fc0" if i % 2 else WHITE, 0.7, 0)
        top = h + 0.17 * (1 - abs(x) / (w / 2))
        box(stripe, (w / 6, d, top), (x, 0, top / 2 + 0.03), o, bevel=0.003)
    box(wood, (w + 0.06, d + 0.12, 0.03), (0, -0.03, 0.02), o, bevel=0.005)
    lean = math.atan2(0.17, w / 2)
    for side in (-1, 1):
        at_x, long = side * w / 4, math.hypot(w / 2, 0.17) + 0.05
        box(m(RED, 0.6), (long, d + 0.08, 0.03), (at_x * 1.06, 0, h + 0.12), o, (0, side * lean, 0), bevel=0.006)
    box(m(SUN, 0.6), (0.14, 0.02, 0.27), (0, -d / 2 - 0.005, 0.17), o, bevel=0.008)
    ball(brass, 0.011, (0.045, -d / 2 - 0.02, 0.17), o)
    ball(m(WHITE), 0.036, (0, -d / 2 + 0.005, 0.43), o, (1, 0.4, 1))
    ball(mat("2b4a5c", 0.2, coat=1), 0.026, (0, -d / 2 - 0.004, 0.43), o, (1, 0.4, 1))


def boards():
    part(*MIDDLE)
    for i, (x, lean) in enumerate(((-0.14, 0.08), (0.02, 0), (0.18, -0.08))):
        o = group((MIDDLE[0] + x, MIDDLE[1], height(MIDDLE[0] + x, MIDDLE[1])), (0.12, lean, 0), 1)
        ball(m((SUN, "3a9fc0", "f07f5c")[i], 0.35, 0.7), 0.34, (0, 0, 0.32), o, (0.24, 0.055, 1))
        ball(m(WHITE, 0.35, 0.7), 0.34, (0, -0.0045, 0.32), o, (0.06, 0.052, 0.96))


def parasol():
    o = stand(*FLANK, 0.1)
    cyl(m(WHITE), 0.012, 0.66, (0, 0, 0.32), o, n=16)
    bm = bmesh.new()
    n, tip = 16, bm.verts.new((0, 0, 0.72))
    rim = [bm.verts.new((0.3 * math.cos(k * math.tau / n), 0.3 * math.sin(k * math.tau / n), 0.56)) for k in range(n)]
    faces = [bm.faces.new((tip, rim[k], rim[(k + 1) % n])) for k in range(n)]
    for k, f in enumerate(faces):
        f.material_index = (k // 2) % 2
    top = fin(bm, m(RED, 0.8, 0), "parasol", o, (0, 0, 0), (0.12, -0.1, 0))
    top.data.materials.append(m(WHITE, 0.8, 0))
    ball(m(SUN), 0.018, (0, 0, 0.73), o)
    box(m("3a9fc0", 0.95, 0), (0.17, 0.4, 0.012), (-0.2, -0.1, 0.012), o, (0, 0, 0.25), bevel=0.003)
    box(m(WHITE, 0.95, 0), (0.172, 0.05, 0.014), (-0.2, -0.1, 0.012), o, (0, 0, 0.25), bevel=0.003)


def sandcastle():
    o = stand(*LEFT, 0.1)
    sand = mat("e0bd7a", 0.95, bump=0.6, scale=90)
    box(sand, (0.26, 0.2, 0.09), (0, 0, 0.045), o, bevel=0.012)
    for x, y, h in (
        (-0.12, -0.08, 0.16),
        (0.12, -0.08, 0.16),
        (-0.12, 0.09, 0.16),
        (0.12, 0.09, 0.16),
        (0, 0.02, 0.25),
    ):
        cyl(sand, 0.048, h, (x, y, h / 2), o, r2=0.04, n=24, bevel=0.005)
        cyl(sand, 0.052, 0.05, (x, y, h + 0.02), o, r2=0.004, n=24)
    cut([(0, 0), (0.08, -0.025), (0, -0.05)], 0.02, m(RED, 0.8, 0), o, th=0.0015, loc=(0.003, 0.38))
    cyl(dark_wood, 0.003, 0.12, (0, 0.02, 0.32), o, n=8)
    cyl(sand, 0.03, 0.02, (0, -0.1, 0.03), o, (math.pi / 2, 0, 0), n=24)
    pail = group((0.23, -0.05, 0), (0, 0, 0), 1, o)
    cyl(m("3a9fc0", 0.4, 0.5), 0.034, 0.07, (0, 0, 0.035), pail, r2=0.045, n=28, bevel=0.003)
    tube([(-0.043, 0, 0.065), (0, 0, 0.12), (0.043, 0, 0.065)], 0.004, m(WHITE), pail)


def beach_ball():
    o = stand(*RIGHT)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=36, v_segments=18, radius=0.13)
    for f in bm.faces:
        c = f.calc_center_median()
        f.material_index = int((math.atan2(c.y, c.x) + math.pi) / math.tau * 6) % 6 if abs(c.z) < 0.122 else 5
    b = fin(bm, m(RED, 0.3, 0.8), "ball", o, (0, 0, 0.125), (0.7, 0.35, 0.4), smooth=True)
    for c in (WHITE, BLUE, WHITE, SUN, WHITE):
        b.data.materials.append(m(c, 0.3, 0.8))


def treasure():
    o = stand(1.34, -0.21, -0.3)
    chest, gold = mat("8a4f26", 0.6, bump=0.3, scale=30), mat("f2b632", 0.3, coat=0.8)
    box(chest, (0.3, 0.18, 0.13), (0, 0, 0.065), o, bevel=0.01)
    lid = group((0, 0.09, 0.13), (-1.0, 0, 0), 1, o)
    cyl(chest, 0.09, 0.3, (0, -0.09, 0), lid, (0, math.pi / 2, 0), n=40, bevel=0.01)
    for x in (-0.11, 0.11):
        box(brass, (0.03, 0.186, 0.136), (x, 0, 0.065), o, bevel=0.004)
        cyl(brass, 0.094, 0.03, (x, -0.09, 0), lid, (0, math.pi / 2, 0), n=40)
    box(brass, (0.05, 0.02, 0.05), (0, -0.092, 0.105), o, bevel=0.006)
    for i in range(46):
        x, y = R.uniform(-0.125, 0.125), R.uniform(-0.07, 0.07)
        turn = (R.uniform(-0.6, 0.6), R.uniform(-0.6, 0.6), 0)
        cyl(
            gold,
            0.024,
            0.007,
            (x, y, 0.135 + 0.03 * (1 - abs(x) * 7) + R.uniform(0, 0.012)),
            o,
            turn,
            n=24,
            bevel=0.002,
        )
    for x, y, c in ((-0.07, -0.05, RED), (0.06, -0.04, "3a9fc0"), (0, -0.06, "4fae6a")):
        ball(m(c, 0.15, 1), 0.02, (x, y, 0.165), o)


def lighthouse():
    o = stand(1.68, 0.44, 0, 1.12)
    ball(mat("8f8a82", 0.95, bump=0.6, scale=16), 0.4, (0, 0.02, 0), o, (1, 0.85, 0.35))
    z, r = 0.1, 0.2
    for k in range(6):
        cyl(m(RED if k % 2 else WHITE, 0.5, 0.3), r, 0.17, (0, 0, z + 0.085), o, r2=r - 0.014, n=48)
        z, r = z + 0.17, r - 0.014
    cyl(m("3a4248", 0.5), 0.17, 0.025, (0, 0, z + 0.012), o, n=48, bevel=0.004)
    for k in range(12):
        a = k * math.tau / 12
        cyl(m("3a4248", 0.5), 0.005, 0.08, (0.155 * math.cos(a), 0.155 * math.sin(a), z + 0.06), o, n=8)
    ring = [(0.155 * math.cos(a), 0.155 * math.sin(a), z + 0.1) for a in np.linspace(0, math.tau, 33)]
    tube(ring, 0.006, m("3a4248", 0.5), o)
    cyl(glow("ffd879", 5), 0.075, 0.13, (0, 0, z + 0.09), o, n=32)
    cyl(m(RED, 0.5, 0.3), 0.12, 0.1, (0, 0, z + 0.205), o, r2=0.015, n=40, bevel=0.004)
    ball(brass, 0.02, (0, 0, z + 0.265), o)
    box(mat("2f6f94", 0.6), (0.1, 0.03, 0.18), (0, -0.2, 0.22), o, bevel=0.01)
    for h in (0.52, 0.86):
        box(mat("2b4a5c", 0.2, coat=1), (0.05, 0.03, 0.07), (0, -0.185 + (h - 0.4) * 0.07, h), o, bevel=0.006)


# In the order of the places along the river; the last of each is the big one.
THINGS = {
    "summer": [seats, flowers, lights, telescope, picnic, swing, boat, treehouse],
    "autumn": [kettle, pumpkins, bunting, scarecrow, barrow, leaf_pile, fishing, windmill],
    "winter": [cocoa, lanterns, fir, snowman, sledge, igloo, ice_hole, ice_slide],
    "sea": [treasure, sandcastle, hut, parasol, beach_ball, boards, boat, lighthouse],
}


def camp():
    """the bank with nothing on it yet but the tent, the fire and the flag"""
    land(
        [(1.05, -0.35, 1.15), (1.7, 0.3, 0.75), (0.4, 0.1, 0.55)],
        lambda x, y: y < -1.0 or (abs(x - 1.0) < 0.95 and y < 0.75),
    )
    fire(*FIRE)
    tent(0.64, -0.02, turn=0.25, s=1.2, colour="2d5fae")  # not in the squirrel's colour, who stands before it
    o = at(0.28, -0.42)
    cyl(pale, 0.013, 0.95, (0, 0, 0.45), o, n=16)
    cut([(0, 0), (0.27, -0.075), (0, -0.15)], 0, m(SUN, 0.7, 0), o, th=0.003, loc=(0.013, 0.92))


def draw(name):
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, f"{name}.png")
    if os.path.exists(path):  # shoot() keeps a picture that is there
        os.remove(path)
    shoot(path)
    print("drew", name, flush=True)


def only_round(objects, on_screen):
    """draws no more of the picture than these things and their shadows can reach"""
    corners = [
        on_screen(o.matrix_world @ Vector(c)) for o in objects if o.type in ("MESH", "CURVE") for c in o.bound_box
    ]
    left, right = min(x for x, _ in corners), max(x for x, _ in corners)
    top, bottom = min(y for _, y in corners), max(y for _, y in corners)
    render, tall = sc.render, bottom - top
    render.use_border = True
    render.border_min_x, render.border_max_x = (left - tall + 735) / W, (right + 1.6 * tall + 735) / W
    render.border_min_y, render.border_max_y = 1 - (bottom + 0.4 * tall + 20) / H, 1 - (top - 0.1 * tall - 12) / H


def alone(everything, ground):
    """from here on only new things show: what stood already cuts away the part of one behind it, and has its shadow"""
    for o in everything:
        if o not in ground and o.type not in ("LIGHT", "CAMERA"):
            o.is_holdout, o.visible_shadow = True, False
    for o in ground:
        o.is_shadow_catcher = True
    sc.render.film_transparent = True


def draw_parts(name, everything, on_screen):
    """draws what is new since `everything`: the shadow of it all on the ground, each part without one, and in NAME.json
    how far down the picture each part stands; and takes it away again"""
    bpy.context.view_layer.update()
    new = set(bpy.data.objects) - everything
    marks = [there for _, there in PARTS] + [set(bpy.data.objects)]
    parts = [after - before for before, after in zip(marks, marks[1:])]
    assert set().union(*parts) == new, f"{name} has something outside its parts"
    with open(os.path.join(OUT, f"{name}.json"), "w") as f:
        # What floats stands on the water, not on its bed.
        json.dump([round(on_screen((x, y, max(0, height(x, y))))[1], 1) for (x, y), _ in PARTS], f)
    only_round(new, on_screen)
    ground = [o for o in everything if o.is_shadow_catcher]
    for o in new:
        o.visible_camera = False
    draw(f"{name}@shade")
    for o in ground:
        o.is_shadow_catcher, o.is_holdout = False, True
    for i, objects in enumerate(parts):
        for o in new:
            o.visible_camera = o in objects
        draw(f"{name}@{i}")
    for o in ground:
        o.is_shadow_catcher, o.is_holdout = True, False
    for o in new:
        bpy.data.objects.remove(o)


def draw_round(name, everything, on_screen):
    """draws what is new since `everything`, and takes it away again"""
    bpy.context.view_layer.update()
    new = set(bpy.data.objects) - everything
    only_round(new, on_screen)
    draw(name)
    for o in new:
        bpy.data.objects.remove(o)


# Where the squirrel and the animals that move in stand, on the ground.
SPOTS = {
    "squirrel": (0.72, -0.7),
    "bear": (1.08, -0.2),
    "owl": (1.6, -0.3),
    "hare": (1.31, -0.66),
    "hedgehog": (1.14, -0.96),
    "fox": (1.76, -1.24),
    "frog": (0.94, -1.3),
}

if __name__ == "__main__":
    camp()
    sky()
    haze(6.4, 13, 0.8)
    on_screen = look_from(Vector((1.12, -6.3, 2.9)), Vector((1.12, -0.02, 0.42)), 50)
    with open(os.path.join(OUT, f"{SCENE}.json") if os.path.isdir(OUT) else os.devnull, "w") as f:
        json.dump({k: [round(n, 1) for n in on_screen((x, y, height(x, y)))] for k, (x, y) in SPOTS.items()}, f)
    if not PIECES or SCENE in PIECES:
        draw(SCENE)
    ground = [o for o in bpy.data.objects if o.name.startswith("sheet")]
    everything = set(bpy.data.objects)
    if "full" in PIECES:  # the whole camp at once, to look at
        for thing in THINGS[SCENE]:
            thing()
        draw(f"{SCENE}-full")
        PIECES.remove("full")
        if not PIECES:
            sys.exit()
    alone(everything, ground)
    draw(f"{SCENE}-nothing")  # how the land shades itself, which pack.py takes off every thing
    for thing in THINGS[SCENE]:
        name = thing.__name__.replace("_", "-")
        if PIECES and name not in PIECES:
            continue
        PARTS.clear()
        thing()
        draw_parts(f"{SCENE}-{name}", everything, on_screen)
