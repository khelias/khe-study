"""The lit world behind the games, drawn piece by piece in Blender: every picture shares one camera, sun and water,
so the browser can put them together and move them (ADR 0008). Run it through art/render.sh.
PIECE OUT SAMPLES SCALE: PIECE is background or a name in PIECES, SCALE the pixels per stage unit."""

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
import alive  # noqa: E402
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
from kit import ball, box, clamp, cut, cyl, cycles, empty, fin, glow, lamp, lin, link, mat, sc, tube  # noqa: E402

PIECE, OUT, SAMPLES, SCALE = sys.argv[sys.argv.index("--") + 1 :][:4]
OUT = os.path.abspath(OUT)
SCALE = float(SCALE)
R = random.Random(7)

# The stage: 390 by 640 units, 300 of them to one Blender unit at the raft. The background adds sky above and is wide,
# since the raft crosses it.
STAGE_W, STAGE_H, PER_UNIT = 390, 640, 300
BACK_W, BACK_H = 1860, 844
CAMERA, TARGET = Vector((0, -4.5, 1.32)), Vector((0, 0, 0.33))

# --- the land: a lake across the front, a river into the hills, a bank on the right where the crossing ends


def river(y):
    return 0.35 + 0.75 * math.sin(0.9 * y - 0.5)


def shore(x, y):
    """how far inland the point is; negative is water"""
    far = y - (0.95 + 0.22 * rough(x, 0, 0.9, 4) + 0.10 * math.sin(x * 1.7))
    stream = abs(x - river(y)) - (0.30 + 0.25 * math.exp(-(((y - 1.0) / 0.7) ** 2)))
    right = x - (2.55 + 0.16 * rough(0, y, 1.3, 8) + 0.10 * y)
    return max(min(far, stream), right)


def height(x, y):
    e = shore(x, y)
    up = 0.09 + 0.15 * rough(x, y, 0.8, 3) + 0.03 * rough(x, y, 2.6, 9) + 0.2 * smooth(0.3, 2.4, e)
    up += 1.1 * smooth(4, 10, y) * (0.75 + rough(x, y, 0.45, 1))
    return -0.16 + (max(up, 0.05) + 0.16) * smooth(-0.12, 0.22, e)


def ground_colour(x, y):
    n = 0.5 + 0.5 * rough(x, y, 1.7, 5) + 0.12 * rough(x, y, 9, 5)
    grass = lerp(lerp(lin("558a35"), lin("7fae3f"), clamp(n * 1.6)), lin("a6c94c"), smooth(0.5, 0.85, n))
    return lerp(lin("e6cc92"), grass, smooth(0.05, 0.17, shore(x, y) + 0.03 * rough(x, y, 7, 0)))


def water_colour(x, y):
    return lerp(lin("7cc9b8"), lin("1f7f98"), smooth(-0.05, -0.5, shore(x, y)))


def background():
    sheet(np.linspace(-9, 9, 420), np.linspace(-3.6, 12, 420), height, ground_colour, painted(0.95, bump=0.5, scale=90))
    sheet(np.linspace(-9, 9, 300), np.linspace(-4, 9, 240), lambda x, y: 0, water_colour, rippled(painted(0.07)))
    spruces = [spruce(c, i) for i, c in enumerate(("2f6b4a", "3a7a4c", "245a45", "4b8a4e"))]
    crowns = [crown(c, i) for i, c in enumerate(("c9b23c", "e09a34", "8fae3f", "d97a2c"))]
    birch = mat("efe9dc", 0.7)
    planted = []
    while len(planted) < 1500:
        x, y = R.uniform(-8, 8), R.uniform(-1.5, 11.5)
        if shore(x, y) < 0.2 or abs(x) > 2.2 + 0.75 * (y + 2):
            continue
        if y < 4 and rough(x, y, 0.9, 20) < -0.05 or (x > 2.3 and y < 1.1):
            continue
        if any((x - a) ** 2 + (y - b) ** 2 < 0.03 for a, b in planted[-500:]):
            continue
        planted.append((x, y))
        s, z = R.uniform(0.7, 1.25), height(x, y)
        turn = (0, 0, R.random() * 6)
        if R.random() < 0.82 or y > 5:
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
    edge = []
    while len(edge) < 260:
        x, y = R.uniform(-4.5, 4.5), R.uniform(-1.5, 4)
        if abs(shore(x, y)) < 0.05:
            edge.append((x, y))
    for i, (x, y) in enumerate(edge):
        if i % 4:
            s = R.uniform(0.015, 0.055)
            z = max(height(x, y), -0.03) + s * 0.15
            ball(R.choice(stone), s, (x, y, z), None, (R.uniform(0.8, 1.3), 1, 0.62), n=14)
            continue
        for k in range(6):
            a, b = x + R.uniform(-0.06, 0.06), y - 0.04 + R.uniform(-0.05, 0.05)
            h, lean = R.uniform(0.1, 0.22), R.uniform(-0.03, 0.03)
            tube([(a, b, -0.03), (a + lean * 0.4, b, h * 0.6), (a + lean, b, h)], 0.003, reed, None)
            if k == 0:
                cyl(tail, 0.008, 0.04, (a + lean, b, h), None, n=10)
    pad, petal = mat("5f9f4a", 0.5, coat=0.3), mat("f7c6d4", 0.6)
    for i in range(60):
        x, y = R.uniform(-3.4, 2.6), R.choice((R.uniform(0.35, 0.8), R.uniform(-1.9, -1.2)))
        if shore(x, y) > -0.1:
            continue
        cyl(pad, R.uniform(0.03, 0.065), 0.006, (x, y, 0.008), None, n=26)
        for k in range(7 if i % 4 == 0 else 0):
            at = (x + 0.014 * math.cos(k * 0.9), y + 0.014 * math.sin(k * 0.9), 0.022)
            ball(petal, 0.016, at, None, (0.7, 0.7, 1.2), n=10)
    harbour()
    red = mat("c8323f", 0.4, coat=0.4)
    for _ in range(90):
        x, y = R.uniform(-4, 4.5), R.uniform(0.8, 3.5)
        if shore(x, y) < 0.15:
            continue
        s, z = R.uniform(0.7, 1.2), height(x, y)
        cyl(cream, 0.008 * s, 0.035 * s, (x, y, z + 0.015 * s), None, n=12)
        ball(red, 0.022 * s, (x, y, z + 0.034 * s), None, (1, 1, 0.65), n=18)


def harbour():
    """the bank the raft crosses to: a flag, a tent and a fire"""
    at = lambda x, y: empty(None, (x, y, height(x, y)))
    o = at(2.82, 0.15)
    cyl(pale, 0.013, 0.8, (0, 0, 0.4), o, n=16)
    cut([(0, 0), (0.27, -0.075), (0, -0.15)], 0, mat("f2b632", 0.7), o, th=0.003, loc=(0.013, 0.79))
    o = at(3.25, 0.75)
    bm = bmesh.new()
    v = [
        bm.verts.new(p)
        for p in ((-0.2, -0.16, 0), (0.2, -0.16, 0), (0, -0.16, 0.29), (-0.2, 0.2, 0), (0.2, 0.2, 0), (0, 0.2, 0.29))
    ]
    for f in ((0, 3, 5, 2), (1, 2, 5, 4), (3, 4, 5), (0, 1, 2)):
        bm.faces.new([v[i] for i in f])
    fin(bm, mat("e08a2e", 0.8), "tent", o, (0, 0, 0), (0, 0, 0.35))
    o = at(2.98, 0.5)
    for a in range(3):
        cyl(bark, 0.014, 0.15, (0, 0, 0.02), o, (math.pi / 2, 0, a * 1.05), n=10)
    ball(glow("ff9a2e", 14), 0.036, (0, 0, 0.065), o, (1, 1, 1.7))
    lamp("POINT", o, (0, -0.05, 0.15), 1.6, (1, 0.55, 0.2), 0.03)


# --- the pieces


def shadowed_water():
    o = box(mat("3f7f86", 0.6), (6, 6, 0.001), (0, 0, 0), None, bevel=0)
    o.is_shadow_catcher = True


def raft():
    shadowed_water()
    o = empty(None, (0, 0, 0))
    for i in range(7):
        size, shift = 1.12 + R.uniform(-0.04, 0.03), R.uniform(-0.015, 0.015)
        cyl(
            wood if i % 2 else dark_wood,
            0.05,
            size,
            (shift, -0.29 + i * 0.097, 0.03),
            o,
            (0, math.pi / 2, 0),
            n=32,
            bevel=0.009,
        )
    for x in (-0.43, 0.43):
        box(pale, (0.06, 0.66, 0.022), (x, 0, 0.088), o, bevel=0.007)
        for i in range(7):
            cyl(rope, 0.0545, 0.026, (x + 0.05, -0.29 + i * 0.097, 0.03), o, (0, math.pi / 2, 0), n=32)
    cyl(pale, 0.12, 0.032, (0, 0.05, 0.098), o, n=56, bevel=0.009)
    cyl(pale, 0.026, PIVOT.z - 0.1, (0, 0.05, (PIVOT.z + 0.1) / 2), o, n=36, r2=0.018)


def beam():
    box(dark_wood, (2 * ARM + 0.05, 0.034, 0.04), PIVOT, None, bevel=0.013)
    cyl(brass, 0.028, 0.055, PIVOT, None, (math.pi / 2, 0, 0), n=36, bevel=0.005)
    ball(brass, 0.03, PIVOT + Vector((0, 0.03, 0.045)), None)
    for x in (-ARM, ARM):
        cyl(brass, 0.013, 0.05, PIVOT + Vector((x, 0, 0)), None, (math.pi / 2, 0, 0), n=24, bevel=0.003)


def pan():
    o = empty(None, PIVOT)
    for a in (0.35, 1.571, 2.79):
        tube([(0, 0, 0), (0.2 * math.cos(a), 0.2 * math.sin(a), 0.014 - DROP)], 0.0035, rope, o, smooth=False)
    ball(brass, 0.014, (0, 0, 0), o)
    cyl(brass, 0.15, 0.03, (0, 0, -DROP), o, r2=0.215, n=80, bevel=0.005)
    cyl(mat("b9832c", 0.35, 1), 0.2, 0.002, (0, 0, 0.0152 - DROP), o, n=80)


def pier():
    shadowed_water()
    for i in range(9):
        size = (0.102, 0.36, 0.034)
        box(
            pale if i % 3 else wood,
            size,
            (-0.436 + i * 0.109, -0.98, 0.09 + R.uniform(-0.003, 0.003)),
            None,
            (0, 0, R.uniform(-0.012, 0.012)),
            bevel=0.007,
        )
    for x in (-0.40, 0.40):
        cyl(dark_wood, 0.034, 0.3, (x, -1.13, 0.0), None, n=24, bevel=0.006)


def weight(colour, size):
    def draw():
        m = mat(colour, 0.38, coat=0.5)
        o = link(bpy.data.objects.new("weight", None), None, (0, 0, 0), (0, 0, 0), size)
        cyl(m, 0.12, 0.17, (0, 0, 0.085), o, n=72, r2=0.098, bevel=0.016)
        cyl(m, 0.034, 0.035, (0, 0, 0.183), o, n=36)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.036, minor_radius=0.0105, major_segments=48, minor_segments=16)
        ring = bpy.context.object
        ring.data.materials.append(brass)
        ring.parent = o
        ring.location = (0, 0, 0.228)
        ring.rotation_euler = (math.pi / 2, 0, 0)
        for p in ring.data.polygons:
            p.use_smooth = True

    return draw


PIVOT, ARM, DROP = Vector((0, 0.0, 0.87)), 0.4, 0.5
PIECES = {
    "raft": raft,
    "beam": beam,
    "pan": pan,
    "pier": pier,
    "weight-1": weight("e89a10", 0.74),
    "weight-2": weight("2d62b8", 0.84),
    "weight-5": weight("c8323f", 0.96),
    "weight-10": weight("73389a", 1.08),
    "weight-known": weight("1f5a45", 1.0),
    "squirrel-hold": squirrel("hold"),
    "squirrel-happy": squirrel("happy"),
    "squirrel-oops": squirrel("oops"),
}


wide = PIECE == "background"
w, h = (BACK_W, BACK_H) if wide else (STAGE_W, STAGE_H)
cam = bpy.data.cameras.new("camera")
eye = link(bpy.data.objects.new("camera", cam), None, CAMERA)
eye.rotation_euler = (TARGET - CAMERA).to_track_quat("-Z", "Y").to_euler()
sc.camera = eye
cam.sensor_fit, cam.sensor_height = "VERTICAL", 36
cam.lens = 36 * (TARGET - CAMERA).length * PER_UNIT / h
cam.shift_y = (h - STAGE_H) / 2 / h  # the background's extra height is all sky

(background if wide else PIECES[PIECE])()
# With the rope in its paw the squirrel only blinks, or the rope would bend with its head.
FRAMES = {"squirrel-hold": alive.BLINK, "squirrel-happy": alive.POSES, "squirrel-oops": alive.POSES}.get(PIECE)
pose = FRAMES and alive.living("squirrel", FRAMES)
if PIECE not in ("background", "raft", "pier"):  # what surrounds a piece lights it from below, unseen
    below = box(mat("3f7f86", 0.6), (30, 30, 0.01), (0, 0, -0.02), None, bevel=0)
    below.visible_camera = False
sky()
if wide:
    haze(6.2, 14, 0.78)
    cam.dof.use_dof = True
    cam.dof.focus_distance = 5.2
    cam.dof.aperture_fstop = 0.9
cycles(int(SAMPLES), round(w * SCALE), round(h * SCALE))
sc.view_settings.exposure = 0.42
sc.render.film_transparent = not wide
bpy.context.view_layer.update()


def on_stage(p):
    q = world_to_camera_view(sc, eye, Vector(p))
    return [round(q.x * w, 1), round((1 - q.y) * h, 1)]


if PIECE == "beam":
    marks = {
        "pivot": on_stage(PIVOT),
        "arm": round(on_stage(PIVOT + Vector((ARM, 0, 0)))[0] - on_stage(PIVOT)[0], 1),
        "plate": round(on_stage(PIVOT - Vector((0, 0.03, DROP - 0.016)))[1] - on_stage(PIVOT)[1], 1),
        "pier": on_stage((0, -1.0, 0.107))[1],
        "foot": on_stage((0, 0, 0)),
    }
    with open(os.path.join(os.path.dirname(OUT), "marks.json"), "w") as f:
        json.dump(marks, f)
alive.shoot_all(OUT, FRAMES, pose)
