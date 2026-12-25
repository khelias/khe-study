"""What Oma mets' animals leave behind, but for their tracks, which the page draws itself.
Blender -b --python art/signs.py -- OUT_DIR SAMPLES SCALE NAME...  SCALE is the pixels per unit, 230 units to a Blender unit."""

import json
import math
import os
import random
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forest import PER_UNIT, PITCH, hole, moss  # noqa: E402
from scenery import catch_shadows, flat_camera, group, sky  # noqa: E402
from kit import ball, cyl, cycles, mat, shoot, tube  # noqa: E402

P = math.pi
R = random.Random(4)
wood = mat("e2b77c", 0.75, bump=0.8, scale=30)
scale_brown = mat("b0672f", 0.6, bump=0.6, scale=60)
aspen = mat("cfd0b4", 0.7, bump=0.5, scale=26)


def nut(loc, s=1, rot=(0, 0, 0), holed=False):
    """a hazelnut, its tip up and its pale foot down"""
    g = group(loc, rot, s)
    shell = mat("b0672a", 0.4, bump=0.3, scale=26)
    body = ball(shell, 0.1, (0, 0, 0), g, (1, 0.92, 1), n=64)
    for v in body.data.vertices:
        if v.co.z > 0.04:
            k = (v.co.z - 0.04) / 0.06
            v.co.x, v.co.y, v.co.z = v.co.x * (1 - 0.35 * k), v.co.y * (1 - 0.35 * k), v.co.z + 0.032 * k * k
    ball(mat("e0c092", 0.85, bump=0.6, scale=60), 0.072, (0, 0, -0.046), g, (1.06, 0.98, 0.8))
    if holed:
        rim = mat("f0d3a2", 0.75, bump=0.8, scale=50)
        ball(rim, 0.05, (0.012, -0.066, 0.026), g, (1, 0.62, 1), n=40)
        ball(hole, 0.037, (0.012, -0.0835, 0.027), g, (1, 0.5, 1), n=40)


def nut_with_a_hole():
    nut((-0.035, 0, 0.098), 1.12, (0.06, 0.12, 0), holed=True)
    nut((0.16, 0.06, 0.066), 0.8, (0.3, 1.35, 0.5))
    crumb = mat("dcb98a", 0.8)
    for i in range(12):
        ball(crumb, 0.008, (R.uniform(-0.18, 0.1), R.uniform(-0.17, -0.09), 0.004), None, (1.4, 0.9, 0.5), n=8)


def cone_scale(o, x, y, turn):
    ball(scale_brown, 0.026, (x, y, 0.007), o, (1.3, 0.85, 0.22), n=14).rotation_euler = (0.2, 0, turn)


def whole_cone(o=None, s=1):
    """a spruce cone standing on its thick end"""
    for ringed in range(9):
        z, r = 0.02 + ringed * 0.026, 0.047 * math.sin(P * (0.24 + 0.72 * ringed / 9))
        for i in range(8):
            a = i * P / 4 + ringed * 0.39
            one = ball(scale_brown, 0.023 * s, (r * s * math.cos(a), r * s * math.sin(a), z * s), o, (0.95, 0.42, 1.1), n=10)
            one.rotation_euler = (0.5, 0, a + P / 2)


def gnawed_cone():
    """the core, its fibres torn, and the last scales left at its tip"""
    g = group((0.0, 0, 0.035), (0, 1.32, -0.35), 1.35)
    core = mat("c98a4a", 0.8, bump=1.2, scale=60)
    cyl(core, 0.017, 0.2, (0, 0, 0), g, n=16, r2=0.013)
    for i in range(70):
        a, z = i * 2.4, -0.1 + 0.17 * i / 70
        tip = (0.031 * math.cos(a), 0.031 * math.sin(a), z + R.uniform(-0.006, 0.014))
        tube([(0.013 * math.cos(a), 0.013 * math.sin(a), z), tip], 0.0028, core, g, smooth=False)
    for i in range(15):
        a, z = i * 2.4, 0.082 + 0.003 * i
        one = ball(scale_brown, 0.021, (0.018 * math.cos(a), 0.018 * math.sin(a), z), g, (0.95, 0.42, 1.2), n=10)
        one.rotation_euler = (0.45, 0, a + P / 2)
    for x, y, turn in ((-0.13, -0.09, 0.3), (-0.05, -0.12, 1.7), (0.04, -0.13, 2.6), (0.13, -0.08, 0.9), (0.17, 0.05, 2.0), (-0.17, 0.02, 1.2)):
        cone_scale(None, x, y, turn)


def trunk(m, r, tall, at=(0, 0), ribs=0):
    cyl(m, r, tall, (at[0], at[1], tall / 2), None, n=40, r2=r * 0.94)
    for i in range(ribs):
        a = -P * (0.03 + 0.94 * i / ribs)
        x, y = at[0] + r * 0.985 * math.cos(a), at[1] + r * 0.985 * math.sin(a)
        for low in (0, 0.34, 0.68):
            points = [(x + R.uniform(-0.01, 0.01), y, tall * (low + k * R.uniform(0.9, 1.05))) for k in (0, 0.15, 0.3)]
            tube(points, R.uniform(0.007, 0.012), m, None)


def wedged_cone():
    """a cone in a crack of the bark, and those done with under it"""
    trunk(mat("7a5a44", 0.9, bump=1.8, scale=16), 0.13, 0.52, (0.0, 0.1), 17)
    ball(hole, 0.05, (0, -0.02, 0.33), None, (0.72, 0.5, 2.1))
    g = group((0, -0.105, 0.29), (-0.42, 0, 0))
    whole_cone(g, 0.62)
    for x, y, turn, s in ((-0.13, -0.12, 1.2, 0.5), (0.03, -0.17, -1.3, 0.55), (0.17, -0.09, 0.8, 0.5)):
        whole_cone(group((x, y, 0.025), (0, P / 2, turn)), s)
    for i in range(9):
        cone_scale(None, R.uniform(-0.22, 0.24), R.uniform(-0.23, -0.1), i)


def gnawed_tree():
    """the stump sharp as a pencil, and the chips round it"""
    cyl(aspen, 0.085, 0.15, (0, 0, 0.075), None, n=36)
    cyl(wood, 0.084, 0.15, (0, 0, 0.225), None, n=36, r2=0.008)
    dark = mat("b98449", 0.8)
    for i in range(20):
        a = i * 2.4
        z = 0.16 + 0.11 * (i % 5) / 5
        r = 0.084 * (1 - (z - 0.15) / 0.166)
        tube([(r * math.cos(a), r * math.sin(a), z), (r * 0.62 * math.cos(a + 0.12), r * 0.62 * math.sin(a + 0.12), z + 0.045)], 0.0042, dark, None, smooth=False)
    for i in range(26):
        a, far = i * 2.4, R.uniform(0.11, 0.24)
        chip = ball(wood, 0.02, (far * math.cos(a), far * math.sin(a), 0.006), None, (1.5, 0.7, 0.22), n=10)
        chip.rotation_euler = (0, R.uniform(-0.2, 0.2), R.random() * 6)


def pellet():
    """of an owl: grey fur pressed together, with a mouse's small bones in it"""
    fur = mat("8a7f70", 1, bump=2.4, scale=70)
    bone = mat("f3ead6", 0.6)
    g = group((0, 0, 0.055), (0, 0, 0.35))
    ball(fur, 0.062, (0, 0, 0), g, (2.05, 1, 0.9))
    ball(fur, 0.05, (0.075, 0.01, 0.004), g, (1.3, 1, 0.95))
    ball(fur, 0.046, (-0.08, -0.006, -0.002), g, (1.3, 1, 0.95))
    for x, z, dx, dz in ((-0.07, 0.02, 0.05, 0.022), (0.02, 0.035, 0.06, -0.012), (0.055, -0.004, 0.045, 0.026), (-0.03, -0.012, 0.035, -0.014)):
        tube([(x, -0.056, z), (x + dx / 2, -0.066, z + dz / 2 + 0.004), (x + dx, -0.056, z + dz)], 0.0045, bone, g)
        for end in ((x, -0.056, z), (x + dx, -0.056, z + dz)):
            ball(bone, 0.0068, end, g, n=10)
    # One bone and a small skull have come out of it.
    skull = group((0.13, -0.12, 0.022), (0, 0, -0.5))
    ball(bone, 0.024, (0, 0, 0), skull, (1.35, 0.95, 0.85))
    ball(bone, 0.013, (-0.034, -0.002, -0.006), skull, (1.4, 0.8, 0.7))
    ball(hole, 0.0068, (-0.012, -0.0195, 0.006), skull)
    tube([(-0.14, -0.11, 0.006), (-0.1, -0.115, 0.009), (-0.06, -0.125, 0.006)], 0.0045, bone, None)


def droppings():
    """yellow grains in a heap at the foot of an aspen"""
    trunk(aspen, 0.1, 0.34, (0.02, 0.1))
    for x, z in ((-0.03, 0.2), (0.06, 0.13), (0.02, 0.28)):
        ball(mat("55574a", 0.8), 0.014, (x + 0.02, 0.1 - math.sqrt(0.1**2 - x**2) + 0.004, z), None, (1.7, 0.4, 0.7), n=12)
    grain = [mat(c, 0.55) for c in ("e0a82a", "d99a1f", "ecbb45")]
    for i in range(150):
        a, k = i * 2.4, math.sqrt(i / 150)
        x, y = 0.15 * k * math.cos(a), 0.09 * k * math.sin(a) - 0.07
        one = ball(R.choice(grain), 0.0105, (x, y, 0.006 + 0.046 * (1 - k)), None, (1.75, 0.85, 0.85), n=10)
        one.rotation_euler = (0, R.uniform(-0.5, 0.5), R.random() * 6)


def spawn():
    """a clump of frog's eggs in a puddle"""
    ball(mat("3f7ea6", 0.12), 0.24, (0, 0, 0.0), None, (1, 0.62, 0.035), n=48)
    jelly = mat("cfe6ee", 0.08, coat=1)
    for i in range(46):
        a, k = i * 2.4, math.sqrt(i / 46)
        x, y, z = 0.14 * k * math.cos(a), 0.09 * k * math.sin(a), 0.022 + 0.04 * (1 - k * k)
        ball(jelly, 0.0235, (x, y, z), None, n=16)
        ball(hole, 0.0105, (x + 0.002, y - 0.016, z + 0.0125), None, n=12)


def slime():
    """a shining trail over a mossy stone"""
    stone = mat("8d8a86", 0.85, bump=0.8, scale=22)
    ball(stone, 0.2, (0, 0.04, 0.0), None, (1.15, 0.75, 0.62))
    ball(moss, 0.1, (0.14, 0.09, 0.05), None, (1, 0.8, 0.6))
    shine = mat("eef8fb", 0.05, coat=1, emit=0.25)
    points = []
    for i in range(26):
        k = i / 25
        x = -0.2 + 0.36 * k
        y = -0.105 + 0.075 * k + 0.022 * math.sin(k * 9)
        inside = 1 - (x / 0.23) ** 2 - ((y - 0.04) / 0.15) ** 2
        points.append((x, y, 0.124 * math.sqrt(max(0.0, inside)) + 0.002))
    for dx in (-0.006, 0, 0.006):
        tube([(x, y - dx, z + 0.0005) for x, y, z in points], 0.0075, shine, None)


SIGNS = {
    "mouse": (nut_with_a_hole, 0.08),
    "squirrel": (gnawed_cone, 0.03),
    "woodpecker": (wedged_cone, 0.24),
    "beaver": (gnawed_tree, 0.13),
    "owl": (pellet, 0.03),
    "flying-squirrel": (droppings, 0.13),
    "frog": (spawn, 0.02),
    "snail": (slime, 0.06),
}

if __name__ == "__main__":
    OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
    OUT = os.path.abspath(OUT)
    for name in PIECES or SIGNS:
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o)
        R.seed(4)
        make, up = SIGNS[name]
        make()
        flat_camera(150, 150, PER_UNIT, PITCH, (0, 0, up))
        catch_shadows()
        sky()
        cycles(int(SAMPLES), round(150 * float(SCALE)), round(150 * float(SCALE)))
        sc = bpy.context.scene
        sc.view_settings.exposure = 0.42
        sc.render.film_transparent = True
        shoot(os.path.join(OUT, f"sign-{name}.png"))
        with open(os.path.join(OUT, f"sign-{name}.json"), "w") as marks:
            json.dump({"ground": up * PER_UNIT * math.cos(math.radians(PITCH))}, marks)
        print("drawn", name, flush=True)
