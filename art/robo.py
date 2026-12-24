"""Roborada's robot, turned four ways, and what its path is laid of: slabs, ice, boulders, the charger, golden nuts, a key
and a gate. They lie on the snake's meadow. Blender -b --python art/robo.py -- OUT_DIR SAMPLES SCALE PIECE...
SCALE is the pixels per unit, 230 units to a Blender unit (art/README.md)."""

import math
import os
import random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenery import clay, dark_wood, flat_camera, group, sky, catch_shadows, wood  # noqa: E402
from kit import ball, box, cyl, cycles, glow, link, mat, sc, tube  # noqa: E402

P, U, PITCH = math.pi, 230, 50
R = random.Random(3)
# The way it looks, as the game counts them, and its frames each way; as in the game's pictures.ts.
WAYS, FRAMES = ("right", "down", "left", "up"), ("calm", "blink", "step-1", "step-2")
CELL = 64 / U
blue, red, yellow = (mat(c, 0.4, coat=0.4) for c in ("2d62b8", "c8323f", "f0a818"))
# Not a full metal, which mirrors the grass and turns green.
gold = mat("f2b134", 0.32, 0.25, coat=0.4)
ink, steel = mat("1b2b26", 0.5), mat("c3ced2", 0.35, 0.6)
light = glow("8ff0ff", 3)


def robot(way, look):
    step = {"step-1": 1, "step-2": -1}.get(look, 0)
    o = group(rot=(0, 0, {"right": P / 2, "down": 0, "left": -P / 2, "up": P}[way]), size=0.98)
    # Seen from above it leans back a little, so that its face shows.
    tip = link(bpy.data.objects.new("tip", None), o, (0, 0, 0.012 * abs(step)), (-0.16 if way == "down" else 0, 0.05 * step, 0))
    box(steel, (0.2, 0.15, 0.15), (0, 0, 0.13), tip, bevel=0.03)
    head = link(bpy.data.objects.new("head", None), tip, (0, 0, 0.3), (0, 0, 0.06 * step))
    box(blue, (0.24, 0.18, 0.15), (0, 0, 0), head, bevel=0.035)
    box(ink, (0.18, 0.02, 0.09), (0, -0.086, 0.005), head, bevel=0.02)
    for s in (-1, 1):
        x = s * 0.045
        if look == "blink":
            tube([(x - 0.02, -0.099, 0.004), (x + 0.02, -0.099, 0.004)], 0.004, light, head, smooth=False)
        elif look == "dizzy":
            for t in (-1, 1):
                tube([(x - 0.017, -0.099, 0.01 - 0.017 * t), (x + 0.017, -0.099, 0.01 + 0.017 * t)], 0.0045, light, head, smooth=False)
        elif look == "happy":
            tube([(x - 0.022, -0.099, -0.004), (x, -0.099, 0.02), (x + 0.022, -0.099, -0.004)], 0.0055, light, head)
        else:
            ball(light, 0.021, (x, -0.098, 0.008), head, (1, 0.5, 1.1))
        lift = 0.02 * max(0, s * step)
        cyl(ink, 0.045, 0.055, (s * 0.07, -0.02 * s * step, 0.045 + lift), o, (0, P / 2, 0), bevel=0.012)
        arm = -2.4 if look == "happy" else 0.45 * s * step
        up = 0.05 if look == "happy" else 0
        cyl(steel, 0.018, 0.12, (s * 0.135, -0.03 * s * step, 0.14 + up), tip, (arm, -s * 0.5 if look == "happy" else 0, 0), bevel=0.004)
        ball(blue, 0.026, (s * (0.165 if look == "happy" else 0.135), -0.045 * s * step, 0.215 if look == "happy" else 0.08), tip)
    cyl(steel, 0.007, 0.07, (0, 0, 0.11), head)
    ball(red, 0.026, (0, 0, 0.155), head)
    cyl(yellow, 0.028, 0.02, (0, -0.076, 0.14), tip, (P / 2, 0, 0), n=40, bevel=0.004)
    # Its back: two bottles, so that the way it goes is seen from behind too.
    for s in (-1, 1):
        cyl(yellow, 0.032, 0.11, (s * 0.04, 0.09, 0.15), tip, n=32, bevel=0.012)


def slab(colour, seed):
    def draw():
        local = random.Random(seed)
        side = CELL - 0.016
        box(mat(colour, 0.85, bump=0.5, scale=30), (side, side, 0.06), (0, 0, -0.03), None, bevel=0.014)
        for _ in range(3):
            x, y = local.uniform(-0.1, 0.1), local.choice((-1, 1)) * local.uniform(0.09, 0.115)
            ball(mat("86a63c", 0.95, bump=1.0, scale=90), local.uniform(0.012, 0.02), (x, y, 0), None, (1.4, 1, 0.3), n=14)

    return draw


def ice():
    side = CELL - 0.016
    box(mat("a9dcf0", 0.08, coat=1), (side, side, 0.06), (0, 0, -0.03), None, bevel=0.014)
    pale = mat("eefaff", 0.2)
    for x, y, long in ((-0.05, 0.04, 0.07), (-0.02, 0.0, 0.1), (0.05, -0.05, 0.06)):
        tube([(x - long / 2, y - long / 3, 0.001), (x + long / 2, y + long / 3, 0.001)], 0.0022, pale, None, smooth=False)


def boulder(seed):
    def draw():
        local = random.Random(seed)
        parts = [((local.uniform(-0.035, 0.035), local.uniform(-0.03, 0.03), local.uniform(0.03, 0.07)), local.uniform(0.055, 0.072), (1.1, 1, 0.95)) for _ in range(5)]
        clay(parts, mat("8f9490", 0.9, bump=0.8, scale=36), group(rot=(0, 0, seed), size=1.35), voxel=0.01)
        moss = [((local.uniform(-0.04, 0.02), local.uniform(-0.02, 0.03), 0.125), 0.032, (1.2, 1, 0.35)) for _ in range(2)]
        clay(moss, mat("86a63c", 0.95, bump=1.0, scale=90), group(rot=(0, 0, seed), size=1.35), voxel=0.008)

    return draw


def bolt(o, at, size, turn=(P / 2, 0, 0)):
    """the lightning of the charger"""
    points = [(0.02, 0.1), (-0.05, -0.012), (-0.008, -0.012), (-0.02, -0.1), (0.05, 0.02), (0.008, 0.02)]
    me = bpy.data.meshes.new("bolt")
    front = [(x * size, y * size, 0.006) for x, y in points]
    back = [(x * size, y * size, -0.006) for x, y in points]
    n = len(points)
    me.from_pydata(front + back, [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)])
    me.materials.append(glow("fff3a0", 2.4))
    link(bpy.data.objects.new("bolt", me), o, at, turn)


def charger():
    o = group()
    green = mat("3f9a54", 0.4, coat=0.5)
    cyl(mat("2f5d43", 0.6), 0.115, 0.03, (0, 0, 0.015), o, n=64, bevel=0.01)
    cyl(green, 0.092, 0.03, (0, 0, 0.035), o, n=64, bevel=0.01)
    box(green, (0.15, 0.05, 0.2), (0, 0.075, 0.14), o, bevel=0.02)
    box(ink, (0.11, 0.01, 0.13), (0, 0.047, 0.15), o, bevel=0.004)
    bolt(o, (0, 0.038, 0.15), 0.55)


def nut():
    o = group((0, 0, 0.095), (P / 2 - 0.35, 0, 0.35), 1.35)
    cyl(gold, 0.062, 0.036, (0, 0, 0), o, n=6, bevel=0.008)
    cyl(mat("5a3d12", 0.7), 0.028, 0.0365, (0, 0, 0), o, n=32, bevel=0.002)


def key():
    o = group((0, 0, 0.13), (0.25, 0, -0.45), 1.45)
    ring = [(0.036 * math.cos(a), 0, 0.045 + 0.036 * math.sin(a)) for a in (i * P / 16 for i in range(33))]
    tube(ring, 0.013, gold, o)
    tube([(0, 0, 0.01), (0, 0, -0.085)], 0.012, gold, o, smooth=False)
    for z in (-0.08, -0.05):
        box(gold, (0.04, 0.018, 0.016), (0.026, 0, z), o, bevel=0.003)


def gate(opened):
    def draw():
        o = group()
        for s in (-1, 1):
            cyl(dark_wood, 0.018, 0.2, (s * 0.12, 0, 0.1), o, n=20, bevel=0.004)
            ball(yellow, 0.022, (s * 0.12, 0, 0.207), o)
        leaf = link(bpy.data.objects.new("leaf", None), o, (-0.12, 0, 0), (0, 0, 1.35 if opened else 0))
        for z in (0.06, 0.14):
            box(wood, (0.2, 0.014, 0.03), (0.12, 0, z), leaf, bevel=0.004)
        for x in (0.045, 0.095, 0.145, 0.195):
            box(wood, (0.03, 0.016, 0.16), (x, -0.012, 0.1), leaf, bevel=0.006)
        if not opened:
            box(yellow, (0.045, 0.02, 0.045), (0.12, -0.03, 0.1), leaf, bevel=0.008)
            ball(ink, 0.009, (0.12, -0.042, 0.102), leaf)

    return draw


THINGS = {
    "slab-1": slab("d9c7a2", 2),
    "slab-2": slab("cdb98f", 5),
    "ice": ice,
    "boulder-1": boulder(3),
    "boulder-2": boulder(8),
    "charger": charger,
    "nut": nut,
    "key": key,
    "gate": gate(False),
    "gate-open": gate(True),
    "robot-dizzy": lambda: robot("down", "dizzy"),
    "robot-happy": lambda: robot("down", "happy"),
}
ROBOTS = [f"robot@{i * len(FRAMES) + k}" for i in range(len(WAYS)) for k in range(len(FRAMES))]

if __name__ == "__main__":
    OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
    for name in PIECES or [*THINGS, *ROBOTS]:
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o)
        base, _, frame = name.partition("@")
        if base == "robot":
            robot(WAYS[int(frame) // len(FRAMES)], FRAMES[int(frame) % len(FRAMES)])
        else:
            THINGS[base]()
        side = 150
        flat_camera(side, side, U, PITCH, (0, 0, 0.12))
        if not base.startswith(("slab", "ice")):
            catch_shadows()
        sky()
        sun = next(o for o in bpy.data.objects if o.type == "LIGHT")
        sun.rotation_euler = Vector((0.80, 0.42, -1.5)).to_track_quat("-Z", "Y").to_euler()
        cycles(int(SAMPLES), round(side * float(SCALE)), round(side * float(SCALE)))
        sc.view_settings.exposure = 0.42
        sc.render.film_transparent = True
        sc.render.filepath = os.path.join(os.path.abspath(OUT), f"{name}.png")
        bpy.ops.render.render(write_still=True)
        print("drawn", name, flush=True)
