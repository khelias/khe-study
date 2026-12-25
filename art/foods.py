"""Oma mets: what the animals eat, each as a small picture that comes up somewhere in the forest.
Blender -b --python art/foods.py -- OUT_DIR SAMPLES SCALE NAME...
SCALE is the pixels per unit, 230 units to a Blender unit (art/README.md)."""

import json
import math
import os
import random
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forest import PER_UNIT, PITCH, hole  # noqa: E402
from scenery import bark, clay, flat_camera, group, pale, sky  # noqa: E402
from signs import nut, whole_cone  # noqa: E402
from kit import ball, cyl, cycles, mat, sc, shoot, tube  # noqa: E402

P = math.pi
R = random.Random(6)
leaf = mat("6fae3a", 0.5)
fresh = mat("9ccc4a", 0.5)
stalk = mat("8a6a3c", 0.7)
dark = mat("2a2622", 0.3, coat=0.6)
eye = mat("151515", 0.1, coat=1)


def blade(at, to, m, wide=0.016, o=None):
    """a leaf of grass from the ground up, thinner towards its tip"""
    (x, y), (dx, tall) = at, to
    for i in range(56):
        t = i / 55
        ball(m, wide * (1 - 0.75 * t), (x + dx * t * t, y, tall * t), o, (0.7, 0.4, 1.7), n=12)


def grass():
    for i in range(11):
        x = (i - 5) * 0.017
        blade((x, 0.01 * (i % 3)), (x * 0.8 + R.uniform(-0.02, 0.02), R.uniform(0.15, 0.25)), (leaf, fresh)[i % 2])


def flat_leaf(at, turn, long, m, o=None, wide=0.62):
    g = group(at, (0, 0, 0), 1)
    g.rotation_euler = (0, turn, 0)
    if o:
        g.parent = o
    ball(m, long / 2, (0, 0, long / 2), g, (wide, 0.13, 1), n=36)
    tube([(0, -long * 0.075, 0.004), (0, -long * 0.085, long * 0.86)], 0.0028, fresh if m is leaf else leaf, g)


def leaves():
    tube([(-0.09, 0, 0.03), (0, 0, 0.08), (0.08, 0, 0.17)], 0.006, stalk, None)
    for x, z, a, k in ((-0.05, 0.05, -0.9, 0.11), (0.0, 0.08, 0.95, 0.12), (0.03, 0.11, -0.7, 0.12), (0.08, 0.16, 0.6, 0.12)):
        flat_leaf((x, -0.01, z), a, k, (leaf, fresh)[int(k * 100) % 2], wide=0.8)


def twig():
    tube([(-0.13, 0, 0.03), (-0.02, 0, 0.08), (0.13, 0, 0.15)], 0.012, bark, None)
    for x, z, dx, dz in ((-0.05, 0.065, -0.02, 0.08), (0.03, 0.1, 0.075, -0.045), (0.06, 0.115, 0.01, 0.085)):
        tube([(x, 0, z), (x + dx, -0.004, z + dz)], 0.007, bark, None)
        ball(mat("7a4a35", 0.5), 0.0115, (x + dx, -0.004, z + dz), None, (0.9, 0.9, 1.25))
    cyl(pale, 0.0125, 0.004, (-0.131, 0, 0.0296), None, (0, 1.15, 0), n=16)


def bark_strip():
    """a piece of bark with the light wood's side curling over"""
    g = group((0, 0, 0.06), (0, 0.5, 0.2))
    for i in range(15):
        a = P * (0.12 + 0.76 * i / 14)
        x, y = 0.06 * math.cos(a), 0.035 - 0.06 * math.sin(a)
        ball(mat("7b6248", 0.95, bump=1.8, scale=40), 0.013, (x, y, 0), g, (0.9, 0.6, 9.5 - 1.5 * (i % 3)), n=16)
        ball(pale, 0.012, (x * 0.84, y + 0.011, 0), g, (0.9, 0.5, 9.7 - 1.5 * (i % 3)), n=16)


def berries():
    tube([(-0.03, 0.01, 0.0), (-0.02, 0.01, 0.09), (0.03, 0.01, 0.16)], 0.005, stalk, None)
    for x, z, a, k in ((-0.02, 0.09, -1.0, 0.085), (0.02, 0.14, 0.9, 0.08), (0.03, 0.16, -0.2, 0.08)):
        flat_leaf((x, 0.012, z), a, k, leaf)
    blue = mat("3a4a86", 0.55)
    for x, z, r in ((-0.05, 0.045, 0.036), (0.022, 0.05, 0.039), (0.072, 0.09, 0.033), (-0.012, 0.1, 0.031)):
        ball(blue, r, (x, -0.035, z), None, n=32)
        ball(mat("232a55", 0.8), r * 0.3, (x + 0.004, -0.035 - r * 0.86, z + r * 0.34), None, (1, 0.4, 0.9), n=12)


def hazelnut():
    nut((0, 0, 0.085), 0.86, (0.05, 0.1, 0))


def cone():
    whole_cone(group((0.09, 0, 0.055), (0, -1.15, 0.12)), 0.92)


def mushroom():
    clay([((0, 0, 0.03), 0.042, (1, 1, 1.0)), ((0, 0, 0.08), 0.031, (1, 1, 1.5))], mat("efe2c8", 0.7), None, voxel=0.005)
    cap = ball(mat("a5602c", 0.35, coat=0.5), 0.092, (0, 0, 0.105), None, (1, 1, 0.68), n=56)
    for v in cap.data.vertices:
        v.co.z = max(v.co.z, -0.014)
    ball(mat("e3cc95", 0.8), 0.086, (0, 0, 0.096), None, (1, 1, 0.12), n=48)


def seeds():
    for i in range(17):
        a, k = i * 2.4, math.sqrt(i / 17)
        one = ball(mat(("d9b06a", "b9854a", "e6cc93")[i % 3], 0.5), 0.0185, (0.095 * k * math.cos(a), 0.05 * k * math.sin(a), 0.012 + 0.045 * (1 - k)), None, (1.65, 0.85, 0.75), n=18)
        one.rotation_euler = (0, R.uniform(-0.5, 0.5), R.uniform(-1.2, 1.2))


def catkins():
    tube([(-0.1, 0, 0.19), (0, 0, 0.21), (0.1, 0, 0.2)], 0.007, stalk, None)
    for x, long in ((-0.06, 0.13), (-0.005, 0.16), (0.055, 0.125)):
        for i in range(12):
            z = 0.2 - long * i / 11
            for k in range(6):
                a = k * P / 3 + i * 0.5
                ball((mat("c9b04a", 0.8), mat("a9863a", 0.8))[(i + k) % 2], 0.0088, (x + 0.0125 * math.cos(a), 0.0125 * math.sin(a), z), None, n=10)


def needles():
    tube([(-0.11, 0, 0.03), (0, 0, 0.075), (0.11, 0, 0.14)], 0.009, bark, None)
    green = [mat(c, 0.55) for c in ("3f7a45", "569455")]
    for i in range(44):
        t = i / 43
        x, z = -0.1 + 0.21 * t, 0.034 + 0.103 * t
        a = 0.46 + (1 if i % 2 else -1) * R.uniform(0.55, 1.0)
        long = R.uniform(0.07, 0.095)
        tube([(x, -0.006, z), (x + long * math.cos(a), -0.014 - 0.02 * R.random(), z + long * math.sin(a))], 0.0032, green[i % 2], None)


def waterweed():
    green = mat("3f8d63", 0.35, coat=0.4)
    for x, tall, bend in ((-0.045, 0.19, -0.025), (0.0, 0.23, 0.015), (0.05, 0.17, 0.035)):
        tube([(x, 0, 0), (x + bend * 0.3, 0, tall / 2), (x + bend, 0, tall)], 0.0045, green, None)
        for i in range(8):
            z = 0.025 + (tall - 0.02) * i / 8
            for s in (-1, 1):
                ball(green, 0.0165, (x + bend * z / tall + s * 0.018, -0.004, z + 0.006), None, (1.35, 0.35, 0.5), n=14).rotation_euler = (0, -s * 0.6, 0)


def worm():
    pink = mat("d58a80", 0.3, coat=0.7)
    points = [(-0.115 + 0.23 * i / 40, 0, 0.032 + 0.034 * math.sin(i / 40 * 7.4)) for i in range(41)]
    for i, (x, y, z) in enumerate(points):
        r = 0.0225 * min(1, 0.5 + i / 7, 0.45 + (40 - i) / 9) * (1.05 if i % 2 else 0.98)
        ball(pink if not 11 < i < 17 else mat("c26f67", 0.3, coat=0.7), r, (x, y, z), None, n=22)
    x, y, z = points[-1]
    for s in (-1, 1):
        ball(eye, 0.0042, (x + 0.004 + 0.007 * s, -0.013, z + 0.006), None, n=10)


def six(o, y, reach, m, r=0.0045, pairs=3, high=0.03):
    """legs on both sides of a small creature seen from the front above"""
    for i in range(pairs):
        for s in (-1, 1):
            x = (i - (pairs - 1) / 2) * 0.034
            tube([(x, y, high), (x + 0.012 * (i - 1), y - s * reach * 0.6, high + 0.012), (x + 0.02 * (i - 1), y - s * reach, 0.004)], r, m, o)


def beetle():
    g = group((0, 0, 0.0), (0, 0, 0.45))
    ball(mat("3b7a5e", 0.15, coat=1, metal=0.4), 0.062, (0.012, 0, 0.045), g, (1.25, 0.95, 0.72), n=48)
    ball(dark, 0.04, (-0.062, 0, 0.041), g, (0.8, 1.05, 0.8), n=32)
    ball(dark, 0.024, (-0.096, 0, 0.037), g, n=24)
    tube([(-0.045, -0.002, 0.081), (0.02, 0, 0.0905), (0.085, 0, 0.06)], 0.0022, dark, g)
    six(g, 0, 0.09, dark)
    for s in (-1, 1):
        tube([(-0.11, s * 0.012, 0.045), (-0.14, s * 0.03, 0.065)], 0.0032, dark, g)
        ball(mat("ffffff", 0.2), 0.0085, (-0.112, s * 0.0135, 0.048), g, n=14)
        ball(eye, 0.0055, (-0.118, s * 0.0155, 0.0485), g, n=12)


def spider():
    brown = mat("6f5038", 0.6)
    ball(brown, 0.045, (0.0, 0.03, 0.062), None, (1, 1.1, 0.9), n=36)
    ball(mat("86654a", 0.6), 0.029, (0, -0.026, 0.05), None, n=30)
    for i in range(4):
        for s in (-1, 1):
            y = -0.035 + 0.018 * i
            out, high = 0.085 + 0.012 * (i % 2), 0.105 - 0.008 * i
            tube([(s * 0.018, y, 0.05), (s * out * 0.62, y - 0.012 + 0.012 * i, high), (s * (out + 0.022), y - 0.03 + 0.022 * i, 0.003)], 0.0042, brown, None)
    for s in (-1, 1):
        ball(mat("ffffff", 0.2), 0.0092, (s * 0.0115, -0.05, 0.057), None, n=14)
        ball(eye, 0.0058, (s * 0.012, -0.0565, 0.0575), None, n=12)


def caterpillar():
    """one of the hairy ones"""
    body = [mat(c, 0.6) for c in ("5a4636", "8a5a2c")]
    hair = mat("c98a3a", 0.8)
    for i in range(9):
        x, z = -0.1 + 0.025 * i, 0.034 + 0.016 * math.sin(i * 0.9)
        ball(body[i % 2], 0.0265, (x, 0, z), None, n=26)
        for k in range(9):
            a = P * (0.05 + 0.9 * k / 8)
            tube([(x, -0.008, z), (x + R.uniform(-0.01, 0.01) + 0.012 * math.cos(a), -0.012 - 0.03 * R.random(), z + 0.047 * math.sin(a))], 0.0017, hair, None)
    ball(dark, 0.025, (0.122, -0.004, 0.038), None, n=26)
    for s in (-1, 1):
        ball(mat("ffffff", 0.2), 0.0075, (0.127 + 0.0095 * s, -0.026, 0.044), None, n=12)
        ball(eye, 0.0046, (0.128 + 0.0095 * s, -0.0315, 0.044), None, n=12)


def aphid():
    """lice on a stem, much larger than they are"""
    tube([(-0.12, 0, 0.02), (0, 0, 0.06), (0.12, 0, 0.13)], 0.012, leaf, None)
    green = mat("b4d66a", 0.35, coat=0.4)
    for x, z, k in ((-0.068, 0.068, 1.0), (0.0, 0.092, 1.15), (0.066, 0.128, 0.9)):
        g = group((x, -0.006, z), (0, -0.45, 0), k)
        ball(green, 0.028, (0, 0, 0), g, (1.2, 1, 0.95), n=30)
        ball(green, 0.0145, (0.034, -0.004, -0.001), g, n=22)
        for i in (-1, 0, 1):
            tube([(i * 0.013, -0.018, -0.008), (i * 0.02, -0.026, -0.032)], 0.0023, stalk, g)
        for s in (-1, 1):
            tube([(0.042, -0.006 + 0.005 * s, 0.008), (0.062, -0.012 + 0.012 * s, 0.027)], 0.0016, stalk, g)
        ball(eye, 0.0036, (0.041, -0.0155, 0.003), g, n=10)


def flower():
    tube([(0, 0.01, 0), (0.006, 0.01, 0.07), (0, 0.01, 0.13)], 0.006, leaf, None)
    flat_leaf((0.002, 0.012, 0.03), 0.95, 0.075, leaf)
    for i in range(9):
        a = 2 * P * i / 9
        one = ball(mat("c77bd0", 0.5), 0.033, (0.05 * math.cos(a), -0.002, 0.155 + 0.05 * math.sin(a)), None, (1.15, 0.3, 0.62), n=24)
        one.rotation_euler = (0, -a, 0)
    ball(mat("f2c440", 0.7, bump=1, scale=120), 0.027, (0, -0.012, 0.155), None, (1, 0.6, 1), n=30)


def honey():
    """a piece of the comb with honey running over it"""
    wax, gold = mat("e6b04a", 0.5), mat("f0a020", 0.08, coat=1)
    for row in range(4):
        for col in range(5 - row % 2):
            x, z = (col - 2 + 0.5 * (row % 2)) * 0.044, 0.032 + row * 0.038
            cyl(wax, 0.0245, 0.045, (x, 0, z), None, (P / 2, 0, 0), n=6)
            cyl(gold if (row + col) % 3 else mat("a86f1c", 0.5), 0.0185, 0.047, (x, -0.001, z), None, (P / 2, 0, 0), n=6)
    clay([((-0.045, -0.026, 0.15), 0.02, (1.6, 0.6, 0.9)), ((-0.05, -0.028, 0.125), 0.013, (1, 0.7, 1.7)), ((-0.05, -0.029, 0.095), 0.0145, (1, 0.8, 1.1)), ((-0.012, -0.027, 0.137), 0.012, (1, 0.7, 1.3))], gold, None, voxel=0.003)


def fish():
    silver, fin = mat("9fb7c4", 0.18, coat=1, metal=0.25), mat("d2683c", 0.4)
    g = group((0.0, 0, 0.075), (0, -0.12, 0))
    ball(silver, 0.058, (0, 0, 0), g, (1.85, 0.55, 0.95), n=56)
    ball(mat("dfe8ea", 0.25, coat=0.6), 0.048, (-0.004, -0.004, -0.018), g, (1.8, 0.55, 0.72), n=48)
    for s in (-1, 1):
        ball(fin, 0.034, (0.125, 0, s * 0.026), g, (1.05, 0.14, 0.55), n=24).rotation_euler = (0, -s * 0.75, 0)
    ball(fin, 0.03, (0.012, 0, 0.057), g, (1.25, 0.14, 0.62), n=24)
    ball(fin, 0.019, (-0.03, -0.034, -0.014), g, (1.2, 0.3, 0.7), n=18).rotation_euler = (0, 0.5, 0)
    ball(mat("ffffff", 0.2), 0.0125, (-0.069, -0.022, 0.014), g, n=20)
    ball(eye, 0.0078, (-0.071, -0.0305, 0.0145), g, n=16)


def root():
    pale_root = mat("c79a66", 0.75, bump=0.8, scale=40)
    for i, (dx, long) in enumerate(((-0.06, 0.13), (0.004, 0.17), (0.058, 0.12))):
        for k in range(12):
            t = k / 11
            ball(pale_root, 0.021 * (1 - 0.8 * t) + 0.002, (dx * t + 0.008 * math.sin(6 * t + i), 0, 0.17 - long * t), None, n=16)
    ball(pale_root, 0.032, (0, 0, 0.175), None, (1.2, 0.9, 0.75), n=28)
    for x in (-0.018, 0.0, 0.02):
        blade((x, 0), (x, 0.06), fresh, 0.0085, group((0, 0, 0.185)))


FOODS = {
    "grass": grass, "leaves": leaves, "twig": twig, "bark": bark_strip, "berries": berries, "nut": hazelnut,
    "cone": cone, "mushroom": mushroom, "seeds": seeds, "catkins": catkins, "needles": needles,
    "waterweed": waterweed, "worm": worm, "beetle": beetle, "spider": spider, "caterpillar": caterpillar,
    "aphid": aphid, "flower": flower, "honey": honey, "fish": fish, "root": root,
}  # fmt: skip

if __name__ == "__main__":
    OUT, SAMPLES, SCALE, *NAMES = sys.argv[sys.argv.index("--") + 1 :]
    OUT, UP = os.path.abspath(OUT), 0.1
    for name in NAMES or FOODS:
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o)
        R.seed(6)
        FOODS[name]()
        flat_camera(100, 80, PER_UNIT, PITCH, (0, 0, UP))
        sky()
        cycles(int(SAMPLES), round(100 * float(SCALE)), round(80 * float(SCALE)))
        sc.view_settings.exposure = 0.42
        sc.render.film_transparent = True
        shoot(os.path.join(OUT, f"food-{name}.png"))
        with open(os.path.join(OUT, f"food-{name}.json"), "w") as marks:
            json.dump({"ground": UP * PER_UNIT * math.cos(math.radians(PITCH))}, marks)
        print("drawn", name, flush=True)
