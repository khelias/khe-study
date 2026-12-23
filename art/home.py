"""The two scenes around the games, in the lit world: `home`, a river through a wood with three empty standing places
for today's games, and `arrival`, the camp a round ends at. Both are drawn wide, with their middle 390 units for a phone:
Blender -b --python art/home.py -- SCENE OUT.png SAMPLES SCALE (art/README.md)."""

import json
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenery import (  # noqa: E402
    bark,
    brass,
    cream,
    crown,
    dark_wood,
    haze,
    lerp,
    painted,
    pale,
    rippled,
    rope,
    rough,
    sheet,
    sky,
    smooth,
    spruce,
    squirrel,
    wood,
)
from kit import ball, box, clamp, cut, cyl, cycles, empty, fin, glow, lamp, lin, link, mat, sc, shoot, tube  # noqa: E402

SCENE, OUT, SAMPLES, SCALE = sys.argv[sys.argv.index("--") + 1 :][:4]
OUT, SCALE = os.path.abspath(OUT), float(SCALE)
R = random.Random(7)
W, H = 1860, 844  # the picture in units of a 390 by 844 phone, whose screen is its middle
HOME = SCENE == "home"

# --- the land: a river from the hills to a lake in front, a path along it, a hill with an observatory

RAFT, WOOD, TOWER, HILL, CAMP = (-0.45, -1.2), (1.0, 0.12), (-1.16, 0.92), (-1.75, 3.9), (1.0, -0.95)
WAY = [(0.75, -0.75), (1.15, -0.3), (1.05, 0.5), (0.95, 1.15), (0.46, 1.5), (-0.3, 1.5), (-1.05, 1.15), (-1.5, 2.1)]
WAY += [(-1.25, 2.9), (-1.7, 3.7)]


def curve(points, n=14):
    p = [points[0], *points, points[-1]]
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for k in range(n):
            t = k / n
            out.append(
                [
                    0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t)
                    + 0.5 * (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t**3
                    for j in (0, 1)
                ]
            )
    return np.array(out)


PATH = curve(WAY)


def from_path(x, y):
    return float(np.hypot(PATH[:, 0] - x, PATH[:, 1] - y).min())


def river(y):
    return RAFT[0] + (0.55 * math.sin(1.25 * y + 0.4) - RAFT[0]) * smooth(-1.2, -0.2, y)


def half_width(y):
    return 0.34 + 0.42 * math.exp(-(((y + 1.2) / 0.75) ** 2)) + 1.9 * (1 - smooth(-2.6, -1.0, y))


def inland(x, y):
    return abs(x - river(y)) - half_width(y)


def height(x, y):
    e = inland(x, y)
    up = 0.10 + 0.16 * rough(x, y, 0.8, 3) + 0.035 * rough(x, y, 2.6, 9) + 0.16 * smooth(0.3, 2.2, e)
    up += 0.75 * smooth(3.8, 8, y) * (0.7 + rough(x, y, 0.45, 1))
    up += 0.55 * math.exp(-((x - HILL[0]) ** 2 + (y - HILL[1]) ** 2) / 0.4)
    return -0.16 + (max(up, 0.05) + 0.16) * smooth(-0.12, 0.22, e)


def ground_colour(x, y):
    n = 0.5 + 0.5 * rough(x, y, 1.7, 5) + 0.12 * rough(x, y, 9, 5)
    grass = lerp(lerp(lin("558a35"), lin("7fae3f"), clamp(n * 1.6)), lin("a6c94c"), smooth(0.5, 0.85, n))
    shore = lerp(lin("e6cc92"), grass, smooth(0.05, 0.16, inland(x, y) + 0.03 * rough(x, y, 7, 0)))
    return lerp(lin("f0d9a4"), shore, smooth(0.055, 0.085, from_path(x, y) + 0.012 * rough(x, y, 14, 0)))


def water_colour(x, y):
    return lerp(lin("7cc9b8"), lin("1f7f98"), smooth(-0.06, -0.42, inland(x, y)))


def at(x, y):
    return empty(None, (x, y, height(x, y)))


def leafy(m, x, y, h, size, k):
    o = at(x, y)
    tube([(0, 0, -0.03), (0.01, 0, h * 0.5), (-0.01, 0, h)], 0.045, bark, o)
    for a, b, c, r in ((0, 0, 0.13, 1), (-0.19, 0.03, 0.05, 0.75), (0.2, 0.02, 0.07, 0.8), (0.03, -0.08, 0.24, 0.7)):
        r *= size
        link(bpy.data.objects.new("leaves", m), o, (a, b, h + c), (0, 0, a * 9 + k), (r, r, r * 0.85))


def stump(x, y, r):
    """a round standing place, for whatever game is on today's path"""
    o = empty(None, (x, y, height(x, y)))
    cyl(bark, r, 0.16, (0, 0, 0), o, n=72, r2=r * 0.96, bevel=0.012)
    cyl(pale, r * 0.92, 0.012, (0, 0, 0.082), o, n=72, bevel=0.004)
    for k in (0.3, 0.52, 0.74):
        ring = [(k * r * math.cos(a), k * r * math.sin(a), 0.0885) for a in np.linspace(0, 2 * math.pi, 49)]
        tube(ring, 0.0025, wood, o)
    return (x, y, height(x, y) + 0.09), r


def tent(x, y, turn=0.35, s=1):
    o = at(x, y)
    bm = bmesh.new()
    corners = ((-0.2, -0.16, 0), (0.2, -0.16, 0), (0, -0.16, 0.29), (-0.2, 0.2, 0), (0.2, 0.2, 0), (0, 0.2, 0.29))
    v = [bm.verts.new([c * s for c in p]) for p in corners]
    for f in ((0, 3, 5, 2), (1, 2, 5, 4), (3, 4, 5), (0, 1, 2)):
        bm.faces.new([v[i] for i in f])
    fin(bm, mat("e08a2e", 0.8), "tent", o, (0, 0, -0.01), (0, 0, turn))


def fire(x, y):
    o = at(x, y)
    for a in range(3):
        cyl(bark, 0.014, 0.15, (0, 0, 0.02), o, (math.pi / 2, 0, a * 1.05), n=10)
    ball(glow("ff9a2e", 14), 0.036, (0, 0, 0.065), o, (1, 1, 1.7))
    lamp("POINT", o, (0, -0.05, 0.15), 1.6, (1, 0.55, 0.2), 0.03)


def land(keep, open_view):
    sheet(
        np.linspace(-17, 17, 700), np.linspace(-4.6, 12, 430), height, ground_colour, painted(0.95, bump=0.5, scale=90)
    )
    sheet(np.linspace(-17, 17, 460), np.linspace(-4.6, 12, 300), lambda x, y: 0, water_colour, rippled(painted(0.07)))
    spruces = [spruce(c, i) for i, c in enumerate(("2f6b4a", "3a7a4c", "245a45", "4b8a4e"))]
    crowns = [crown(c, i) for i, c in enumerate(("c9b23c", "e09a34", "8fae3f", "d97a2c"))]
    birch = mat("efe9dc", 0.7)
    planted = []
    while len(planted) < 5200:
        x, y = R.uniform(-15, 15), R.uniform(-4.4, 11.5)
        if abs(x) > 5.4 + 0.95 * (y + 3.6) or inland(x, y) < 0.17 or from_path(x, y) < 0.2:
            continue
        if any(math.hypot(x - a, y - b) < r for a, b, r in keep) or open_view(x, y):
            continue
        if rough(x, y, 0.9, 20) < -0.12 and y < 4:
            continue
        if any((x - a) ** 2 + (y - b) ** 2 < 0.03 for a, b in planted[-900:]):
            continue
        planted.append((x, y))
        s, z = R.uniform(0.62, 1.15), height(x, y)
        turn = (0, 0, R.random() * 6)
        if R.random() < 0.82 or y > 4:
            link(
                bpy.data.objects.new("t", R.choice(spruces)),
                None,
                (x, y, z - 0.02),
                turn,
                (s, s, s * R.uniform(0.95, 1.2)),
            )
        else:
            h = 0.3 * s
            cyl(birch, 0.014 * s, h, (x, y, z + h / 2), None, n=10)
            size = (0.12 * s, 0.12 * s, 0.155 * s)
            link(bpy.data.objects.new("c", R.choice(crowns)), None, (x, y, z + h + 0.07 * s), turn, size)
    stone = [mat(c, 0.9, bump=0.5, scale=20) for c in ("9a9c98", "b3afa6", "7f8583")]
    reed, tail = mat("8aa24a", 0.8), mat("6b4226", 0.8)
    for i in range(330):
        y, side = R.uniform(-3.4, 5), R.choice((-1, 1))
        x = river(y) + side * (half_width(y) + R.uniform(-0.07, 0.1))
        if i % 4:
            s = R.uniform(0.015, 0.055)
            z = max(height(x, y), -0.03) + s * 0.15
            ball(R.choice(stone), s, (x, y, z), None, (R.uniform(0.8, 1.3), 1, 0.62), n=14)
            continue
        for k in range(5):
            a, b = x + R.uniform(-0.05, 0.05), y + R.uniform(-0.05, 0.05)
            h, lean = R.uniform(0.09, 0.19), R.uniform(-0.03, 0.03)
            tube([(a, b, -0.03), (a + lean * 0.4, b, h * 0.6), (a + lean, b, h)], 0.0028, reed, None)
            if k == 0:
                cyl(tail, 0.007, 0.035, (a + lean, b, h), None, n=10)
    pad, petal = mat("5f9f4a", 0.5, coat=0.3), mat("f7c6d4", 0.6)
    for i in range(44):
        x, y = R.uniform(-2.8, 2.2), R.uniform(-3.5, -1.7)
        if inland(x, y) > -0.08 or math.hypot(x - RAFT[0], y - RAFT[1]) < 0.8:
            continue
        cyl(pad, R.uniform(0.03, 0.06), 0.006, (x, y, 0.008), None, n=26)
        for k in range(7 if i % 4 == 0 else 0):
            p = (x + 0.014 * math.cos(k * 0.9), y + 0.014 * math.sin(k * 0.9), 0.022)
            ball(petal, 0.016, p, None, (0.7, 0.7, 1.2), n=10)
    red = mat("c8323f", 0.4, coat=0.4)
    for _ in range(150):
        x, y = R.uniform(-5, 5), R.uniform(-2.6, 3.2)
        if inland(x, y) < 0.12 or from_path(x, y) < 0.09 or any(math.hypot(x - a, y - b) < r * 0.6 for a, b, r in keep):
            continue
        s, z = R.uniform(0.6, 1.1), height(x, y)
        cyl(cream, 0.008 * s, 0.035 * s, (x, y, z + 0.015 * s), None, n=12)
        ball(red, 0.022 * s, (x, y, z + 0.034 * s), None, (1, 1, 0.65), n=18)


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
    return [((*RAFT, 0.09), 0.36), stump(*WOOD, 0.27), stump(*TOWER, 0.27)]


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
    eye_at, looks, lens = Vector((0.10, -7.4, 5.0)), Vector((0.02, 1.42, 0)), 47
    haze(8.2, 16.5, 0.86)
else:
    eye_at, looks, lens = Vector((1.0, -5.2, 1.45)), Vector((1.0, -0.6, 0.42)), 47
    haze(6.0, 13, 0.8)
cam = bpy.data.cameras.new("camera")
eye = link(bpy.data.objects.new("camera", cam), None, eye_at)
eye.rotation_euler = (looks - eye_at).to_track_quat("-Z", "Y").to_euler()
sc.camera = eye
cam.sensor_fit, cam.sensor_height, cam.lens = "VERTICAL", 36, lens
cam.dof.use_dof = True
cam.dof.focus_distance = (looks - eye_at).length
cam.dof.aperture_fstop = 1.0
cycles(int(SAMPLES), round(W * SCALE), round(H * SCALE))
sc.view_settings.exposure = 0.5
bpy.context.view_layer.update()


def on_screen(p):
    q = world_to_camera_view(sc, eye, Vector(p))
    return (q.x - 0.5) * W + 195, (1 - q.y) * H


marks = []
for (x, y, z), r in places:
    (a, b), (c, _) = on_screen((x, y, z)), on_screen((x + r, y, z))
    marks.append({"x": round(a, 1), "y": round(b, 1), "half": round(c - a, 1)})
with open(os.path.splitext(OUT)[0] + ".json", "w") as f:
    json.dump(marks, f)
if os.path.exists(OUT):  # shoot() keeps a picture that is there
    os.remove(OUT)
shoot(OUT)
