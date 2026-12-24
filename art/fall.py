"""Sõnakosk's squirrel, which runs under the oak with a basket over its head, the leaves that fall with a letter each, and
the prickly chestnut. Blender -b --python art/fall.py -- OUT_DIR SAMPLES SCALE PIECE...
SCALE is the pixels per unit, 230 units to a Blender unit (art/README.md)."""

import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import alive  # noqa: E402
from scenery import SQUIRREL, catch_shadows, flat_camera, group, put_under, sky, squirrel  # noqa: E402
from kit import ball, cycles, fin, link, mat, sc, tube  # noqa: E402

PER_UNIT, PITCH, P = 230, 15, math.pi
R = random.Random(5)
LEAF = 0.15
COLOURS = {"leaf-gold": "f2a90f", "leaf-orange": "ea7a1c", "leaf-red": "e25a3c", "leaf-green": "8fb52c"}


def basket(par, at, tilt=0.0):
    """woven, wider at its mouth, with leaves in it"""
    o = link(bpy.data.objects.new("basket", None), par, at, (0, tilt, 0))
    light, dark = mat("d9a866", 0.75, bump=0.4, scale=40), mat("b57f45", 0.8, bump=0.4, scale=40)
    low, high, tall, rows, posts = 0.088, 0.128, 0.105, 8, 26
    for row in range(rows + 1):
        r, points = low + (high - low) * row / rows, []
        for i in range(posts * 2 + 1):
            a = i * P / posts
            k = r + 0.0035 * (1 if (i + row) % 2 else -1)
            points.append((k * math.cos(a), k * math.sin(a), tall * row / rows))
        tube(points, 0.0072, light if row % 2 else dark, o)
    for i in range(posts):
        a = (i + 0.5) * P * 2 / posts
        tube([(low * math.cos(a), low * math.sin(a), 0), (high * math.cos(a), high * math.sin(a), tall)], 0.004, dark, o, smooth=False)
    rim = [((high + 0.002) * math.cos(a), (high + 0.002) * math.sin(a), tall + 0.004) for a in (i * P / 24 for i in range(49))]
    tube(rim, 0.0115, light, o)
    ball(dark, 0.1, (0, 0, 0.055), o, (1, 1, 0.4))
    for i, colour in enumerate([*COLOURS.values()] * 5):
        a, far = i * 2.4, 0.024 * math.sqrt(i)
        one = ball(mat(colour, 0.6), 0.034, (far * math.cos(a), far * math.sin(a), tall - 0.012 + R.uniform(0, 0.02)), o, (1, 0.7, 0.2), n=16)
        one.rotation_euler = (R.uniform(-0.5, 0.5), R.uniform(-0.5, 0.5), a)


def catcher(pose):
    def draw():
        put_under(group(rot=(0, 0, 0), size=0.95), squirrel(pose))
        root = next(o for o in bpy.data.objects if o.name.startswith("squirrel"))
        if pose == "carry":
            basket(root, (0, -0.012, 0.292))
        else:
            basket(root, (0.012, -0.012, 0.262), 0.32)

    return draw


def leaf(name):
    """an aspen's: round, toothed, with its point down and its stalk up, facing the camera"""

    def draw():
        m, vein = mat(COLOURS[name], 0.55, bump=0.25, scale=30), mat(COLOURS[name], 0.4)
        shade = vein.node_tree.nodes["Principled BSDF"].inputs["Base Color"]
        shade.default_value = (*(c * 0.8 for c in shade.default_value[:3]), 1)
        o = group((0, 0, 0), (0.12, 0, 0.1))
        bm, teeth = bmesh.new(), 22
        middle, rings = bm.verts.new((0, 0.02, 0)), []
        for part in (0.35, 0.7, 1):
            ring = []
            for i in range(teeth * 4):
                a = i * 2 * P / (teeth * 4)
                point = max(0, math.cos(a - 1.5 * P)) ** 14 * 0.2 - max(0, math.cos(a - P / 2)) ** 10 * 0.12
                r = LEAF * part * (1 + part**3 * (point + 0.035 * math.sin(a * teeth)))
                ring.append(bm.verts.new((1.04 * r * math.cos(a), 0.02 - 0.03 * part**2 + 0.012 * part * math.sin(3 * a), r * math.sin(a))))
            rings.append(ring)
        n = teeth * 4
        for i in range(n):
            bm.faces.new((middle, rings[0][i], rings[0][(i + 1) % n]))
            for a, b in zip(rings, rings[1:]):
                bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
        blade = fin(bm, m, "leaf", o, (0, 0, 0), (0, 0, 0), smooth=True)
        blade.modifiers.new("thick", "SOLIDIFY").thickness = 0.012
        tube([(0, -0.012, -LEAF * 1.05), (0, 0.016, 0), (0, 0, LEAF * 0.86), (0.012, 0, LEAF * 1.12), (0.034, 0, LEAF * 1.3)], 0.0042, vein, o)
        for side in (-1, 1):
            for z in (-0.06, 0.0, 0.06):
                tube([(0, 0.004, z - 0.02), (side * LEAF * 0.4, 0.0, z + 0.02), (side * LEAF * 0.82, -0.012, z + 0.036)], 0.0016, vein, o)

    return draw


def chestnut():
    green, tip = mat("8fae3f", 0.6), mat("c9d774", 0.6)
    ball(green, 0.075, (0, 0, 0), None, n=32)
    count = 150
    for i in range(count):
        z = 1 - 2 * (i + 0.5) / count
        a, r = i * 2.39996, math.sqrt(1 - z * z)
        way = Vector((r * math.cos(a), r * math.sin(a), z))
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.0085, radius2=0.0012, depth=0.05, location=way * 0.095)
        spike = bpy.context.object
        spike.rotation_euler = way.to_track_quat("Z", "Y").to_euler()
        spike.data.materials.append(tip if i % 3 == 0 else green)


ALL = {
    "catcher": (catcher("carry"), alive.POSES, False),
    "catcher-walk": (catcher("carry"), alive.STEPS, False),
    "catcher-walk-right": (catcher("carry"), alive.STEPS, True),
    "catcher-oops": (catcher("oops"), alive.BLINK, False),
    **{name: (leaf(name), None, False) for name in COLOURS},
    "chestnut": (chestnut, None, False),
}

if __name__ == "__main__":
    OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
    for name in PIECES or ALL:
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o)
        R.seed(5)
        draw, frames, right = ALL[name]
        draw()
        pose = frames and alive.living("squirrel", frames, right)
        runs = "walk" in name
        if runs:  # the squirrel turns the way it runs, as the other animals do
            for o in sc.collection.objects:
                o.matrix_world = Matrix.Rotation(0.75 if right else -0.75, 4, "Z") @ o.matrix_world
        side = 190 if frames else 100
        flat_camera(side, side, PER_UNIT, PITCH, (0, 0, 0.27 if frames else 0))
        if frames:
            catch_shadows()
        sky()
        cycles(int(SAMPLES), round(side * float(SCALE)), round(side * float(SCALE)))
        sc.view_settings.exposure = 0.42
        sc.render.film_transparent = True
        alive.shoot_all(os.path.join(os.path.abspath(OUT), f"{name}.png"), frames, pose)
        print("drawn", name, flush=True)
