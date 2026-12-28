"""Öine metsakoor: a clearing by a lake at night, with a fire in front and places for those who call, as `tall` for a
phone held upright and `wide` for everything else. The sky is left open, since the game turns it from night to dawn.
Blender -b --python art/choir.py -- OUT_DIR SAMPLES SCALE [tall] [wide]
`marks.json` says where each place, the perches of the birds that were found, the fire and the horizon are on the picture, and how many of its pixels an animals'
unit is there (230 to a Blender unit, art/README.md)."""

import json
import math
import os
import random
import sys

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forest import dead, stones, stump  # noqa: E402
from kit import cycles, lin, link, mat, sc, shoot, tube  # noqa: E402
from scenery import clay, group, painted, put_under, rippled, sheet, spruce  # noqa: E402
from stars import clear, fire, grass, height, moonlight, night_haze  # noqa: E402

OUT, SAMPLES, SCALE, *NAMES = sys.argv[sys.argv.index("--") + 1 :]
OUT, SCALE = os.path.abspath(OUT), float(SCALE)
R = random.Random(5)

# Where one may be: up in a tree or on something, on the grass, or by the water. A height is over the ground.
LOOKS = {
    "tall": dict(
        size=(1000, 1500),
        eye=(0, -4.7, 2.25),
        looks=(0, 0, 0.5),
        lens=36,
        fire=(0, -1.35),
        trees=((-0.98, 0.7, 1, 0.68), (1.02, 0.9, -1, 0.77)),
        stump=(0.8, -0.3),
        stones=(-0.8, -0.4),
        open=1.4,
        long=1,
        spots=(
            ("tree", -0.5, 0.7, 1.15),
            ("tree", 0.5, 0.9, 1.24),
            ("tree", 0.8, -0.3, 0.25),
            ("tree", -0.68, -0.38, 0.2),
            ("ground", -0.26, -0.25, 0),
            ("ground", 0.3, -0.2, 0),
            ("ground", -0.72, -1.2, 0),
            ("ground", 0.74, -1.15, 0),
            ("water", -0.52, 1.2, 0),
            ("water", 0.04, 1.3, 0),
            ("water", 0.56, 1.2, 0),
        ),
    ),
    "wide": dict(
        size=(1900, 950),
        eye=(0, -3.8, 1.6),
        looks=(0, 0, 0.52),
        lens=40,
        fire=(0, -1.05),
        trees=((-1.62, 0.6, 1, 0.72), (1.6, 0.8, -1, 0.82)),
        stump=(1.2, -0.45),
        stones=(-1.3, -0.5),
        open=2.1,
        long=1.5,
        spots=(
            ("tree", -1.12, 0.6, 1.2),
            ("tree", 1.08, 0.8, 1.3),
            ("tree", 1.2, -0.45, 0.25),
            ("tree", -1.18, -0.48, 0.2),
            ("ground", -0.45, -0.1, 0),
            ("ground", 0.5, -0.05, 0),
            ("ground", -0.95, -1.2, 0),
            ("ground", 0.98, -1.15, 0),
            ("water", -0.9, 1.2, 0),
            ("water", 0.02, 1.3, 0),
            ("water", 0.92, 1.2, 0),
        ),
    ),
}


def bough(points, r0, r1, n=60):
    """balls so close along a bent line that they melt into one"""
    line = [Vector(p) for p in points]
    out = []
    for i in range(n):
        t = i / (n - 1) * (len(line) - 1)
        k = min(int(t), len(line) - 2)
        before, after = line[max(k - 1, 0)], line[min(k + 2, len(line) - 1)]
        f = t - k
        a, b = line[k], line[k + 1]
        at = 0.5 * (2 * a + (b - before) * f + (2 * before - 5 * a + 4 * b - after) * f**2 + (3 * a - before - 3 * b + after) * f**3)
        out.append((tuple(at), r0 + (r1 - r0) * i / (n - 1), (1, 1, 1)))
    return out


# How far out on a tree's lower branch birds sit, the first to come first, for one 1.1 long.
ALONG = (0.56, 0.86, 0.26)


def old_tree(x, y, way, perch, lower, far):
    """dead, with two long branches over the ground on the side of `way`: at `perch`, and at `lower` for those who come,
    `far` times as long"""
    o = group((x, y, height(x, y)))
    w, low = way, perch - 0.03
    parts = bough([(0, 0, -0.05), (0.04 * w, 0, 0.5), (0, 0, 1.0), (0.05 * w, 0, 1.6), (-0.04 * w, 0, 2.1), (0.03 * w, 0, 2.6)], 0.11, 0.022, 130)
    for a in (0.3, 1.7, 3.2, 4.5, 5.6):
        parts += bough([(0, 0, 0.16), (0.1 * math.cos(a), 0.08 * math.sin(a), 0.05), (0.2 * math.cos(a), 0.15 * math.sin(a), -0.02)], 0.06, 0.025, 16)
    parts += bough([(0.02 * w, 0, low - 0.26), (0.16 * w, -0.02, low - 0.08), (0.42 * w, -0.03, low), (0.68 * w, -0.02, low), (0.84 * w, -0.02, low + 0.12)], 0.046, 0.01, 70)
    parts += bough([(0.6 * w, -0.02, low), (0.72 * w, -0.05, low - 0.07), (0.84 * w, -0.06, low - 0.06)], 0.014, 0.005, 24)
    under = lower - 0.03
    parts += bough([(0.02 * w, 0, under - 0.24), (0.14 * w, -0.03, under - 0.06), (0.4 * w * far, -0.05, under), (0.72 * w * far, -0.05, under), (1.0 * w * far, -0.04, under + 0.02), (1.1 * w * far, -0.04, under + 0.12)], 0.046, 0.009, round(90 * far))
    parts += bough([(0.7 * w * far, -0.05, under), (0.7 * w * far + 0.12 * w, -0.08, under - 0.08), (0.7 * w * far + 0.25 * w, -0.09, under - 0.08)], 0.014, 0.005, 24)
    parts += bough([(0, 0, low - 0.5), (-0.14 * w, 0, low - 0.36), (-0.26 * w, 0, low - 0.16)], 0.036, 0.01, 34)
    parts += bough([(0.02 * w, 0, 1.85), (-0.2 * w, 0.03, 2.05), (-0.34 * w, 0.05, 2.32)], 0.032, 0.007, 40)
    parts += bough([(0, 0, 2.15), (0.14 * w, 0, 2.3), (0.24 * w, 0, 2.55)], 0.025, 0.006, 34)
    clay(parts, dead, o, voxel=0.008)


def scene(name):
    look = LOOKS[name]
    sheet(np.linspace(-14, 14, 420), np.linspace(-3.6, 16, 440), height, grass, painted(0.95, bump=0.5, scale=90))
    sheet(np.linspace(-16, 16, 200), np.linspace(1, 9, 120), lambda x, y: -0.16, lambda x, y: lin("2c6f92"), rippled(painted(0.06)))
    spruces = [spruce(c, i) for i, c in enumerate(("2f6b4a", "3a7a4c", "245a45", "4b8a4e"))]
    done = []
    while len(done) < 1500:
        x, y = R.uniform(-13, 13), R.uniform(-1.4, 14)
        near = y < 1.5
        if near and (abs(x) < look["open"] + 0.25 * y or R.random() < 0.55) or 1.5 <= y < 8.3:
            continue
        if any((x - a) ** 2 + (y - b) ** 2 < 0.05 for a, b in done[-400:]):
            continue
        done.append((x, y))
        s = R.uniform(0.7, 1.2) * (1.55 if near else 1.9)
        link(bpy.data.objects.new("t", R.choice(spruces)), None, (x, y, height(x, y) - 0.03), (0, 0, R.random() * 6), (s, s, s * R.uniform(1, 1.25)))
    for _ in range(1800):
        x, y = R.uniform(-2.6, 2.6), R.uniform(-1.9, 1.3)
        z, h = height(x, y), R.uniform(0.025, 0.06)
        blade = [(x, y, z - 0.01), (x + R.uniform(-0.01, 0.01), y, z + h * 0.6), (x + R.uniform(-0.03, 0.03), y, z + h)]
        tube(blade, 0.0022, mat(R.choice(("6f9f3f", "86ad49", "5c8c3a")), 0.9), None)
    for (x, y, way, lower), (_, _, _, perch) in zip(look["trees"], look["spots"]):
        old_tree(x, y, way, perch, lower, look["long"])
    for draw, key in ((stump, "stump"), (stones, "stones")):
        x, y = look[key]
        put_under(group((x, y, height(x, y))), lambda draw=draw: draw("summer"))
    fire(*look["fire"])
    moonlight()
    night_haze()
    eye_at = Vector(look["eye"])
    cam = bpy.data.cameras.new("camera")
    eye = link(bpy.data.objects.new("camera", cam), None, eye_at)
    eye.rotation_euler = (Vector(look["looks"]) - eye_at).to_track_quat("-Z", "Y").to_euler()
    sc.camera = eye
    w, h = look["size"]
    cam.sensor_fit, cam.sensor_height, cam.lens = "VERTICAL", 36, look["lens"]
    cycles(int(SAMPLES), round(w * SCALE), round(h * SCALE))
    sc.view_settings.exposure = 0.55
    sc.render.film_transparent = True
    bpy.context.view_layer.update()

    def on_screen(at):
        q = world_to_camera_view(sc, eye, Vector(at))
        return round(q.x * w, 1), round((1 - q.y) * h, 1)

    def place(x, y, up):
        z = height(x, y) + up
        (left, top), (_, crown) = on_screen((x, y, z)), on_screen((x, y, z + 0.3))
        return {"x": left, "y": top, "size": round((top - crown) / 0.3 / 230, 3)}

    x, y = look["fire"]
    return {
        "width": w,
        "height": h,
        "spots": [{"haunt": haunt, **place(*at)} for haunt, *at in look["spots"]],
        # One on each tree in turn; a branch is measured from the ground its tree stands on.
        "perches": [place(a + far * look["long"] * way, b - 0.05, lower + height(a, b) - height(a + far * look["long"] * way, b - 0.05)) for far in ALONG for a, b, way, lower in look["trees"]],
        "fire": place(x, y, 0),
        "horizon": on_screen((0, 1e4, eye_at.z))[1],
    }


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    marks = {}
    for name in NAMES or LOOKS:
        clear()
        R.seed(5)
        marks[name] = scene(name)
        shoot(os.path.join(OUT, f"{name}.png"))
    with open(os.path.join(OUT, "marks.json"), "w") as f:
        json.dump(marks, f, indent=2)
