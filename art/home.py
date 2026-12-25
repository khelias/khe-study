"""The two scenes around the games, in the lit world: `home`, a river through a wood with three empty standing places
for today's games, and `arrival`, the camp a round ends at. Both are drawn wide, with their middle 390 units for a phone:
Blender -b --python art/home.py -- SCENE OUT.png SAMPLES SCALE (art/README.md)."""

import json
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bank import HILL, OUT, R, RAFT, SCENE, at, fire, height, land, look_from, stump, tent  # noqa: E402
from scenery import bark, brass, cream, crown, dark_wood, haze, pale, rope, sky, squirrel, wood  # noqa: E402
from kit import ball, box, cut, cyl, empty, link, mat, shoot, tube  # noqa: E402

WOOD, TOWER, CAMP = (1.0, 0.12), (-1.16, 0.92), (1.0, -0.95)
HOME = SCENE == "home"


def leafy(m, x, y, h, size, k):
    o = at(x, y)
    tube([(0, 0, -0.03), (0.01, 0, h * 0.5), (-0.01, 0, h)], 0.045, bark, o)
    for a, b, c, r in ((0, 0, 0.13, 1), (-0.19, 0.03, 0.05, 0.75), (0.2, 0.02, 0.07, 0.8), (0.03, -0.08, 0.24, 0.7)):
        r *= size
        link(bpy.data.objects.new("leaves", m), o, (a, b, h + c), (0, 0, a * 9 + k), (r, r, r * 0.85))


def bridge():
    y = 1.5
    for i in range(12):
        t = i / 11
        turn = (0, -0.25 * math.cos(t * math.pi), 0)
        box(pale, (0.07, 0.2, 0.018), (t * 0.92, y, 0.13 + 0.07 * math.sin(t * math.pi)), None, turn, bevel=0.004)
    for d in (-0.1, 0.1):
        tube([(0.0, y + d, 0.20), (0.46, y + d, 0.31), (0.92, y + d, 0.20)], 0.008, dark_wood, None)


def home():
    places = [(*RAFT, 0.95), (*WOOD, 0.42), (*TOWER, 0.42)]
    keep = [*places, (1.12, 2.25, 0.4), (*HILL, 0.42), (*CAMP, 0.36), (0.46, 1.5, 0.3)]
    # nothing stands between a place and the eye
    land(keep, lambda x, y: any(abs(x - a) < r + 0.02 and b - 1.0 < y < b for a, b, r in keep))
    o = empty(None, (*RAFT, 0))
    for i in range(7):
        size, shift = 0.98 + R.uniform(-0.05, 0.05), R.uniform(-0.015, 0.015)
        turn = (0, math.pi / 2, 0)
        cyl(wood if i % 2 else dark_wood, 0.043, size, (shift, -0.25 + i * 0.083, 0.028), o, turn, n=28, bevel=0.008)
    for x in (-0.36, 0.36):
        box(pale, (0.05, 0.56, 0.02), (x, 0, 0.078), o, bevel=0.006)
        for i in range(7):
            cyl(rope, 0.047, 0.022, (x + 0.045, -0.25 + i * 0.083, 0.028), o, (0, math.pi / 2, 0), n=28)
    tube([(-0.44, 0.18, 0.05), (-0.44, 0.18, 0.5)], 0.007, dark_wood, o, smooth=False)
    cut([(0, 0), (0.17, -0.045), (0, -0.095)], 0.18, mat("f2b632", 0.7), o, th=0.002, loc=(-0.437, 0.5))
    crowns = [crown(c, 20 + i) for i, c in enumerate(("8fae3f", "9dbb45"))]
    leafy(crowns[0], WOOD[0] + 0.42, WOOD[1] + 0.32, 0.42, 0.23, 1)
    leafy(crowns[1], TOWER[0] - 0.42, TOWER[1] + 0.3, 0.36, 0.19, 4)
    bridge()
    o = at(*HILL)
    cyl(cream, 0.17, 0.16, (0, 0, 0.07), o, n=48)
    ball(mat("3a5fa8", 0.35, coat=0.5), 0.17, (0, 0, 0.15), o)
    cyl(brass, 0.034, 0.22, (0.07, -0.11, 0.28), o, (0.9, 0.35, 0), n=24)
    tent(CAMP[0] + 0.14, CAMP[1] + 0.1, s=0.75)
    fire(CAMP[0] - 0.2, CAMP[1] - 0.05)
    stump(*WOOD, 0.27)
    stump(*TOWER, 0.27)
    return []


def arrival():
    """the bank of the raft's place in `home`, seen from the water"""
    stump_at, tent_at, fire_at = (0.95, -1.0), (1.62, -0.45), (1.42, -0.98)
    keep = [(*stump_at, 0.62), (*tent_at, 0.5), (0.3, -0.9, 0.5)]
    land(keep, lambda x, y: y < -1.0 or abs(x - stump_at[0]) < 0.9 and y < -0.2)
    tent(*tent_at)
    fire(*fire_at)
    o = at(0.52, -0.72)
    cyl(pale, 0.013, 0.95, (0, 0, 0.45), o, n=16)
    cut([(0, 0), (0.27, -0.075), (0, -0.15)], 0, mat("f2b632", 0.7), o, th=0.003, loc=(0.013, 0.92))
    place = stump(*stump_at, 0.3)
    squirrel("happy")()
    o = bpy.data.objects["squirrel"]
    o.location = (stump_at[0] + 0.42, stump_at[1] - 0.22, height(stump_at[0] + 0.42, stump_at[1] - 0.22))
    return [place]


places = home() if HOME else arrival()
sky()
if HOME:
    haze(8.2, 16.5, 0.86)
    on_screen = look_from(Vector((0.10, -7.4, 5.0)), Vector((0.02, 1.42, 0)), 47)
else:
    haze(6.0, 13, 0.8)
    on_screen = look_from(Vector((1.0, -5.2, 1.45)), Vector((1.0, -0.6, 0.42)), 47)

marks = []
for (x, y, z), r in places:
    (a, b), (c, _) = on_screen((x, y, z)), on_screen((x + r, y, z))
    marks.append({"x": round(a, 1), "y": round(b, 1), "half": round(c - a, 1)})
with open(os.path.splitext(OUT)[0] + ".json", "w") as f:
    json.dump(marks, f)
if os.path.exists(OUT):  # shoot() keeps a picture that is there
    os.remove(OUT)
shoot(OUT)
