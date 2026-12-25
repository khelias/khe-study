"""Oma mets: what the games that belong to one animal need: the hive and its bees, and the flying squirrel in the air.
Blender -b --python art/own.py -- OUT_DIR SAMPLES SCALE NAME...
SCALE is the pixels per unit, 230 units to a Blender unit (art/README.md)."""

import json
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animals import fur, limb  # noqa: E402
from foods import dark, eye  # noqa: E402
from forest import PER_UNIT, PITCH  # noqa: E402
from kit import ball, box, cyl, cycles, mat, sc, shoot, tube  # noqa: E402
from scenery import clay, flat_camera, group, sky  # noqa: E402

P = math.pi


def bee():
    """much larger than it is, flying to the left"""
    g = group((0, 0, 0.09), (0, 0.12, 0.35))
    gold, wing = mat("f3b62c", 0.55), mat("eaf4fb", 0.15, coat=1)
    for i, (x, r) in enumerate(((-0.03, 0.035), (0.0, 0.041), (0.03, 0.038), (0.056, 0.028))):
        ball(gold if i % 2 == 0 else dark, r, (x, 0, 0), g, (0.72, 1, 1), n=32)
    ball(dark, 0.0265, (-0.062, 0, 0.004), g, n=28)
    tube([(0.07, 0, 0), (0.092, 0, -0.004)], 0.004, dark, g)
    for s in (-1, 1):
        one = ball(wing, 0.05, (0.012, s * 0.03, 0.058), g, (0.55, 0.16, 1), n=28)
        one.rotation_euler = (-s * 0.6, 0.35, 0)
        ball(mat("ffffff", 0.2), 0.0098, (-0.078, s * 0.014 - 0.002, 0.01), g, n=14)
        ball(eye, 0.006, (-0.0855, s * 0.015 - 0.004, 0.0105), g, n=12)
        tube([(-0.075, s * 0.009, 0.026), (-0.098, s * 0.018, 0.048)], 0.0028, dark, g)


def hive():
    """a wooden box hive with its lid off to one side, so that the combs show"""
    wall, lid, wax = mat("d9a55c", 0.7), mat("7d9db0", 0.6), mat("e6b04a", 0.5)
    for s in (-1, 1):
        for z in (0.03, 0.17):
            box(mat("8a6a3c", 0.8), (0.022, 0.022, 0.06), (s * 0.13, -0.08, z - 0.03), None, bevel=0.003)
    box(wall, (0.34, 0.24, 0.15), (0, 0, 0.115), None, bevel=0.008)
    box(mat("c9914a", 0.7), (0.36, 0.26, 0.018), (0, 0, 0.2), None, bevel=0.005)
    box(wall, (0.32, 0.22, 0.11), (0, 0, 0.262), None, bevel=0.008)
    box(mat("8a6a3c", 0.8), (0.13, 0.012, 0.022), (0, -0.122, 0.062), None, bevel=0.004)
    box(dark, (0.12, 0.012, 0.014), (0, -0.124, 0.078), None, bevel=0.003)
    for i in range(6):
        box(wax, (0.026, 0.19, 0.045), (-0.115 + 0.046 * i, 0, 0.325), None, bevel=0.006)
    tilted = group((0.225, 0.03, 0.12), (0, 1.25, 0))
    box(lid, (0.3, 0.26, 0.026), (0, 0, 0), tilted, bevel=0.008)


def glider():
    """seen from above as it glides to the right, its skin spread between its legs"""
    g = group((0, 0, 0.14), (0.95, 0, 0))
    coat, skin, light = fur("a3a7ad"), fur("8b9097"), mat("fbf7ee", 0.8)
    clay([((x, y, 0), 0.03, (1, 1, 0.35)) for x in (-0.09, -0.06, -0.03, 0, 0.03, 0.06, 0.09) for y in (-0.09, -0.06, -0.03, 0, 0.03, 0.06, 0.09) if abs(y) < 0.1 - 0.25 * max(0, 0.05 - abs(x))], skin, g)
    clay([((-0.07, 0, 0.022), 0.04, (1.2, 0.9, 0.7)), ((0, 0, 0.028), 0.046, (1.5, 0.9, 0.7)), ((0.085, 0, 0.034), 0.042, (1, 0.98, 0.85))], coat, g)
    clay([((-0.12 - 0.02 * i, 0, 0.018), 0.031 - 0.0012 * i, (1, 1.05, 0.4)) for i in range(9)], coat, g)
    for s in (-1, 1):
        for x, dx in ((-0.085, -0.025), (0.085, 0.022)):
            clay(limb((x, s * 0.09, 0.006), (x + dx, s * 0.118, 0.01), 0.0145, 0.011, 5), light, g)
        ball(coat, 0.018, (0.072, s * 0.034, 0.062), g, (0.8, 0.8, 1), n=22)
        ball(eye, 0.0165, (0.106, s * 0.023, 0.056), g, n=26)
        ball(mat("ffffff", 0.2), 0.0045, (0.111, s * 0.024 - 0.004, 0.071), g, n=12)
    ball(mat("d98a86", 0.4, coat=0.6), 0.008, (0.127, 0, 0.044), g, n=16)


OWN = {"bee": bee, "hive": hive, "glider": glider}

if __name__ == "__main__":
    OUT, SAMPLES, SCALE, *NAMES = sys.argv[sys.argv.index("--") + 1 :]
    OUT = os.path.abspath(OUT)
    for name in NAMES or OWN:
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o)
        OWN[name]()
        up = 0.14
        flat_camera(150, 110, PER_UNIT, PITCH, (0, 0, up))
        sky()
        cycles(int(SAMPLES), round(150 * float(SCALE)), round(110 * float(SCALE)))
        sc.view_settings.exposure = 0.42
        sc.render.film_transparent = True
        shoot(os.path.join(OUT, f"{name}.png"))
        with open(os.path.join(OUT, f"{name}.json"), "w") as marks:
            json.dump({"ground": up * PER_UNIT * math.cos(math.radians(PITCH))}, marks)
        print("drawn", name, flush=True)
