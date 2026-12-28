"""The bank by the river that home, the end of a round and the child's camp stand on (home.py, camp.py): the land in the
look of a place, and what is put on it more than once. Drawn wide, with the middle 390 units for a phone."""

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
    cream,
    crown,
    lerp,
    painted,
    pale,
    rippled,
    rough,
    sheet,
    smooth,
    spruce,
    wood,
)
from kit import ball, clamp, cyl, cycles, empty, fin, glow, lamp, lin, link, mat, sc, tube  # noqa: E402

SCENE, OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
OUT, SAMPLES, SCALE = os.path.abspath(OUT), int(SAMPLES), float(SCALE)
R = random.Random(7)
W, H = 1860, 844  # the picture in units of a 390 by 844 phone, whose screen is its middle

# What the same bank wears in each place: grass from dark to light, the shore, the path, the water from its edge on,
# the spruces and the leafy trees.
LOOKS = {
    "summer": (
        ("558a35", "7fae3f", "a6c94c"),
        "e6cc92",
        "f0d9a4",
        ("7cc9b8", "1f7f98"),
        ("2f6b4a", "3a7a4c", "245a45", "4b8a4e"),
        ("c9b23c", "e09a34", "8fae3f", "d97a2c"),
    ),
    "autumn": (
        ("9a7a2f", "c99b3a", "e0bb52"),
        "e6cc92",
        "f0d9a4",
        ("8fc4b4", "2a748c"),
        ("2f6b4a", "3a7a4c", "245a45", "5b8a4a"),
        ("d98e2b", "c9552c", "e3b23c", "b8452a"),
    ),
    "winter": (
        ("dfeaf2", "eef4f8", "fbfdff"),
        "e4e8ea",
        "e9eef2",
        ("bfe2ea", "4f9dbb"),
        ("dbe8ee", "b7cfd6", "8fb3b2", "c9dde4"),
        ("e8f0f4", "d8e6ec", "eef4f8", "dfeaf0"),
    ),
    "sea": (
        ("c9b06a", "ead3a0", "f6e6bf"),
        "f3dcae",
        "f6e6bf",
        ("8fe0d2", "1c86b0"),
        ("3f7a52", "4d8a58", "35694a", "6b9a5a"),
        ("8fae3f", "9dbb45", "7f9f3a", "b9bf5a"),
    ),
}
PLACE = SCENE if SCENE in LOOKS else "summer"
GRASS, SHORE, TRACK, WATER, SPRUCES, CROWNS = LOOKS[PLACE]
SEA, SNOW = PLACE == "sea", PLACE == "winter"

# --- the land: a river from the hills to a lake in front, a path along it, a hill with an observatory

RAFT, HILL = (-0.45, -1.2), (-1.75, 3.9)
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
# In a camp it goes from the water to the fire only.
TRACK_SEEN = curve([(0.3, -1.02), (0.56, -0.84), (0.8, -0.64), (1.02, -0.52)]) if SCENE in LOOKS else PATH


def from_path(x, y, path=PATH):
    return float(np.hypot(path[:, 0] - x, path[:, 1] - y).min())


def river(y):
    return RAFT[0] + (0.55 * math.sin(1.25 * y + 0.4) - RAFT[0]) * smooth(-1.2, -0.2, y)


def half_width(y):
    # Behind the bank by the sea there is nothing but water.
    open_sea = 14 * smooth(1.0, 2.4, y) if SEA else 0
    return 0.34 + 0.42 * math.exp(-(((y + 1.2) / 0.75) ** 2)) + 1.9 * (1 - smooth(-2.6, -1.0, y)) + open_sea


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
    grass = lerp(lerp(lin(GRASS[0]), lin(GRASS[1]), clamp(n * 1.6)), lin(GRASS[2]), smooth(0.5, 0.85, n))
    shore = lerp(lin(SHORE), grass, smooth(0.05, 0.16, inland(x, y) + 0.03 * rough(x, y, 7, 0)))
    return lerp(lin(TRACK), shore, smooth(0.055, 0.085, from_path(x, y, TRACK_SEEN) + 0.012 * rough(x, y, 14, 0)))


def water_colour(x, y):
    return lerp(lin(WATER[0]), lin(WATER[1]), smooth(-0.06, -0.42, inland(x, y)))


def at(x, y):
    return empty(None, (x, y, height(x, y)))


def stump(x, y, r):
    """a round standing place, for whatever thing lies on it"""
    o = empty(None, (x, y, height(x, y)))
    cyl(bark, r, 0.16, (0, 0, 0), o, n=72, r2=r * 0.96, bevel=0.012)
    cyl(pale, r * 0.92, 0.012, (0, 0, 0.082), o, n=72, bevel=0.004)
    for k in (0.3, 0.52, 0.74):
        ring = [(k * r * math.cos(a), k * r * math.sin(a), 0.0885) for a in np.linspace(0, 2 * math.pi, 49)]
        tube(ring, 0.0025, wood, o)
    return (x, y, height(x, y) + 0.09), r


def tent(x, y, turn=0.35, s=1, colour="e08a2e"):
    o = at(x, y)
    bm = bmesh.new()
    corners = ((-0.2, -0.16, 0), (0.2, -0.16, 0), (0, -0.16, 0.29), (-0.2, 0.2, 0), (0.2, 0.2, 0), (0, 0.2, 0.29))
    v = [bm.verts.new([c * s for c in p]) for p in corners]
    for f in ((0, 3, 5, 2), (1, 2, 5, 4), (3, 4, 5), (0, 1, 2)):
        bm.faces.new([v[i] for i in f])
    fin(bm, mat(colour, 0.8), "tent", o, (0, 0, -0.01), (0, 0, turn))


def fire(x, y):
    o = at(x, y)
    for a in range(3):
        cyl(bark, 0.014, 0.15, (0, 0, 0.02), o, (math.pi / 2, 0, a * 1.05), n=10)
    ball(glow("ff9a2e", 14), 0.036, (0, 0, 0.065), o, (1, 1, 1.7))
    lamp("POINT", o, (0, -0.05, 0.15), 1.6, (1, 0.55, 0.2), 0.03)


def land(keep, open_view):
    across, along = np.linspace(-17, 17, 700), np.linspace(-4.6, 12, 430)
    if SCENE in LOOKS:  # a camp is seen from near, where the path's edge needs a finer sheet
        across = np.unique(np.concatenate([across, np.linspace(-0.6, 3, 420)]))
        along = np.unique(np.concatenate([along, np.linspace(-2.6, 1.6, 420)]))
    sheet(across, along, height, ground_colour, painted(0.95, bump=0.5, scale=90))
    sheet(np.linspace(-17, 17, 460), np.linspace(-4.6, 12, 300), lambda x, y: 0, water_colour, rippled(painted(0.07)))
    spruces = [spruce(c, i) for i, c in enumerate(SPRUCES)]
    crowns = [crown(c, i) for i, c in enumerate(CROWNS)]
    birch = mat("efe9dc", 0.7)
    planted = []
    for _ in range(26000):  # by the sea there is not room for them all
        if len(planted) == 5200:
            break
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
        if R.random() < (0.45 if PLACE == "autumn" else 0.82) or y > 4:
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
    for i in range(60 if SNOW else 330):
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
    for i in range(0 if SNOW or SEA else 44):
        x, y = R.uniform(-2.8, 2.2), R.uniform(-3.5, -1.7)
        if inland(x, y) > -0.08 or math.hypot(x - RAFT[0], y - RAFT[1]) < 0.8:
            continue
        cyl(pad, R.uniform(0.03, 0.06), 0.006, (x, y, 0.008), None, n=26)
        for k in range(7 if i % 4 == 0 else 0):
            p = (x + 0.014 * math.cos(k * 0.9), y + 0.014 * math.sin(k * 0.9), 0.022)
            ball(petal, 0.016, p, None, (0.7, 0.7, 1.2), n=10)
    red = mat("c8323f", 0.4, coat=0.4)
    for _ in range(0 if SNOW or SEA else 150):
        x, y = R.uniform(-5, 5), R.uniform(-2.6, 3.2)
        if inland(x, y) < 0.12 or from_path(x, y) < 0.09 or any(math.hypot(x - a, y - b) < r * 0.6 for a, b, r in keep):
            continue
        s, z = R.uniform(0.6, 1.1), height(x, y)
        cyl(cream, 0.008 * s, 0.035 * s, (x, y, z + 0.015 * s), None, n=12)
        ball(red, 0.022 * s, (x, y, z + 0.034 * s), None, (1, 1, 0.65), n=18)


def look_from(eye_at, looks, lens):
    cam = bpy.data.cameras.new("camera")
    eye = link(bpy.data.objects.new("camera", cam), None, eye_at)
    eye.rotation_euler = (looks - eye_at).to_track_quat("-Z", "Y").to_euler()
    sc.camera = eye
    cam.sensor_fit, cam.sensor_height, cam.lens = "VERTICAL", 36, lens
    cam.dof.use_dof = True
    cam.dof.focus_distance = (looks - eye_at).length
    cam.dof.aperture_fstop = 1.0
    cycles(SAMPLES, round(W * SCALE), round(H * SCALE))
    sc.view_settings.exposure = 0.5
    bpy.context.view_layer.update()

    def on_screen(p):
        q = world_to_camera_view(sc, eye, Vector(p))
        return (q.x - 0.5) * W + 195, (1 - q.y) * H

    return on_screen
