"""The basket of food for the camp: low, so that what lies in it is seen, with a cloth hung over its rim.
Blender -b --python art/basket.py -- OUT_DIR SAMPLES SCALE (art/README.md)."""

import math
import os
import sys

import bmesh
import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenery import catch_shadows, fin, flat_camera, group, sky  # noqa: E402
from kit import ball, cycles, mat, sc, shoot, tube  # noqa: E402

TAU = 2 * math.pi
CANE = [mat(c, 0.6) for c in ("c98f4e", "b57b3c", "d9a566")]
LINEN, HEM, INSIDE = mat("fbf7ee", 0.85), mat("d4483b", 0.7), mat("5a3b20", 0.9)
DEEP = 0.66  # its other half axis
FOLDS = 13


def wide(z):
    return 0.155 + 0.5 * z


def wicker(o):
    ball(INSIDE, 1, (0, 0, 0.03), o, (0.16, 0.105, 0.02))
    for row in range(9):
        z = 0.008 + row * 0.0115
        a = wide(z)
        ring = []
        for k in range(121):
            t = k / 120 * TAU
            w = 0.0045 * math.sin(t * 14 + math.pi * (row % 2))
            ring.append(((a + w) * math.cos(t), (a * DEEP + w) * math.sin(t), z))
        tube(ring, 0.0068, CANE[row % 3], o)


def cloth(o):
    """it fills the inside and hangs over the rim, in deeper folds the further down"""
    ball(LINEN, 1, (0, 0, 0.074), o, (0.196, 0.129, 0.026), n=64)
    bm, around, rows, rim = bmesh.new(), 160, [], wide(0.114)
    for out, z, fold in ((0.84, 0.082, 0), (0.9, 0.106, 0.1), (0.965, 0.12, 0.25), (1.03, 0.121, 0.5), (1.075, 0.108, 0.9), (1.095, 0.086, 1.2)):
        ring = []
        for i in range(around):
            t = i / around * TAU
            f = 0.0075 * fold * math.sin(t * FOLDS + 0.6 * math.sin(t * 3))
            drop = -0.012 * (fold > 0.9) * (0.5 + 0.5 * math.sin(t * FOLDS + 1.2))
            ring.append(bm.verts.new(((rim * out + f) * math.cos(t), (rim * DEEP * out + f) * math.sin(t), z + drop)))
        rows.append(ring)
    for a, b in zip(rows, rows[1:]):
        for i in range(around):
            j = (i + 1) % around
            bm.faces.new((a[i], a[j], b[j], b[i]))
    hem = [tuple(v.co * 1.004) for v in rows[-1]]
    tube(hem + hem[:1], 0.0042, HEM, o)
    fin(bm, LINEN, "cloth", o, (0, 0, 0), (0, 0, 0), smooth=True).modifiers.new("thick", "SOLIDIFY").thickness = 0.003


out, samples, scale = sys.argv[sys.argv.index("--") + 1 :]
for old in list(bpy.data.objects):
    bpy.data.objects.remove(old)
basket = group(size=1)
wicker(basket)
cloth(basket)
catch_shadows()
flat_camera(120, 62, 230, 15, (0, 0, 0.062))
sky()
cycles(int(samples), round(120 * float(scale)), round(62 * float(scale)))
sc.view_settings.exposure = 0.42
sc.render.film_transparent = True
os.makedirs(out, exist_ok=True)
shoot(os.path.join(os.path.abspath(out), "basket.png"))
