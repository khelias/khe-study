"""Laevade uputamine in the lit world: the lake and each piece on it, seen from above by a camera without perspective,
so a piece fits any square of the board. Blender -b --python art/ships.py -- OUT_DIR SAMPLES SCALE PIECE...
SCALE is the pixels per unit, 66 units to a square (art/README.md)."""

import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import alive  # noqa: E402
from scenery import (  # noqa: E402
    black,
    brass,
    catch_shadows,
    cream,
    crown,
    dark_wood,
    flat_camera,
    group,
    lerp,
    painted,
    pale,
    put_under,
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
from kit import ball, box, clamp, cut, cyl, cycles, fin, glow, lin, link, mat, sc, tube  # noqa: E402

OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
C, SQUARE, PITCH = 0.28, 66, 54
PER_UNIT = SQUARE / C
P = math.pi
R = random.Random(5)
red, blue, yellow, white = [mat(c, 0.4, coat=0.4) for c in ("c8323f", "2d62b8", "f0a818", "fbf4e4")]

# --- the lake: a shore with its forest across the top, open water below

LAKE_W, LAKE_H, SHORE = 1700, 1300, 1.18


def shore(x, y):
    """how far inland the point is; negative is water"""
    return y - (SHORE + 0.13 * rough(x, 0, 0.8, 4) + 0.06 * math.sin(x * 2.1))


def height(x, y):
    e = shore(x, y)
    up = 0.07 + 0.09 * rough(x, y, 1.2, 3) + 0.03 * rough(x, y, 3.4, 9) + 0.12 * smooth(0.2, 1.6, e)
    return -0.16 + (max(up, 0.04) + 0.16) * smooth(-0.1, 0.18, e)


def ground(x, y):
    n = 0.5 + 0.5 * rough(x, y, 1.7, 5) + 0.12 * rough(x, y, 9, 5)
    grass = lerp(lerp(lin("558a35"), lin("7fae3f"), clamp(n * 1.6)), lin("a6c94c"), smooth(0.5, 0.85, n))
    return lerp(lin("e6cc92"), grass, smooth(0.05, 0.15, shore(x, y) + 0.03 * rough(x, y, 7, 0)))


def lake():
    water = lambda x, y: lerp(lin("7cc9b8"), lin("1f7f98"), smooth(-0.03, -0.4, shore(x, y)))
    sheet(np.linspace(-5, 5, 420), np.linspace(-1, 6, 320), height, ground, painted(0.95, bump=0.5, scale=90))
    sheet(np.linspace(-5, 5, 300), np.linspace(-6, 5, 330), lambda x, y: 0, water, rippled(painted(0.07)))
    spruces = [spruce(c, i) for i, c in enumerate(("2f6b4a", "3a7a4c", "245a45", "4b8a4e"))]
    crowns = [crown(c, i) for i, c in enumerate(("c9b23c", "e09a34", "8fae3f", "d97a2c"))]
    birch, planted = mat("efe9dc", 0.7), []
    for _ in range(12000):
        x, y = R.uniform(-4.4, 4.4), R.uniform(1, 5)
        if shore(x, y) < 0.17 or any((x - a) ** 2 + (y - b) ** 2 < 0.022 for a, b in planted):
            continue
        planted.append((x, y))
        s, z, turn = R.uniform(0.7, 1.15), height(x, y), (0, 0, R.random() * 6)
        if R.random() < 0.8:
            link(bpy.data.objects.new("t", R.choice(spruces)), None, (x, y, z - 0.02), turn, (s, s, s * 1.1))
        else:
            h = 0.24 * s
            cyl(birch, 0.014 * s, h, (x, y, z + h / 2), None, n=10)
            size = (0.11 * s, 0.11 * s, 0.14 * s)
            link(bpy.data.objects.new("c", R.choice(crowns)), None, (x, y, z + h + 0.07 * s), turn, size)
    stone = [mat(c, 0.9, bump=0.5, scale=20) for c in ("9a9c98", "b3afa6", "7f8583")]
    laid = 0
    while laid < 90:
        x, y = R.uniform(-4, 4), R.uniform(0.8, 1.6)
        if abs(shore(x, y)) < 0.06:
            s, laid = R.uniform(0.015, 0.05), laid + 1
            at = (x, y, max(height(x, y), -0.03) + s * 0.15)
            ball(R.choice(stone), s, at, None, (R.uniform(0.8, 1.3), 1, 0.62), n=14)


# --- the board


def net(n):
    def draw():
        half = n * C / 2
        for i in range(n + 1):
            p = -half + i * C
            for a, b in (((p, -half, 0.012), (p, half, 0.012)), ((-half, p, 0.012), (half, p, 0.012))):
                tube([a, b], 0.0045, rope, None, smooth=False)
            for j in range(n + 1):
                edge = i in (0, n) or j in (0, n)
                ball(red if edge else cream, 0.021, (p, -half + j * C, 0.014), None, (1, 1, 0.8), n=18)

    return draw


def mist(seed):
    def draw():
        m = mat("f4f8fb", 0.9)
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Emission Color"].default_value = lin("dcebf5")
        b.inputs["Emission Strength"].default_value = 0.28
        q, bm = random.Random(seed), bmesh.new()
        reach = lambda v: max(-0.092, min(0.092, v))
        for i in range(16):
            a, r = i * 2.4 + seed, 0.036 * math.sqrt(i)
            one = bmesh.new()
            bmesh.ops.create_uvsphere(
                one, u_segments=20, v_segments=12, radius=(0.066 - 0.0016 * i) * q.uniform(0.9, 1.1)
            )
            bmesh.ops.scale(one, vec=(1, 1, 0.8), verts=one.verts)
            at = (reach(r * math.cos(a)), reach(r * math.sin(a)), 0.088 - 0.05 * (r / 0.14) ** 2 + 0.022 * q.random())
            bmesh.ops.translate(one, vec=at, verts=one.verts)
            me = bpy.data.meshes.new("puff")
            one.to_mesh(me)
            one.free()
            bm.from_mesh(me)
        o = fin(bm, m, "mist", None, (0, 0, 0), (0, 0, 0), smooth=True)
        melt = o.modifiers.new("melt", "REMESH")
        melt.mode, melt.voxel_size, melt.use_smooth_shade = "VOXEL", 0.006, True
        soft = o.modifiers.new("soft", "SMOOTH")
        soft.iterations, soft.factor = 60, 0.6

    return draw


def hull(o, n, m):
    length, wide = n * C * 0.92, 0.15
    bm, rings = bmesh.new(), []
    for z, kx, ky in (
        (-0.02, 0.84, 0.5),
        (0.03, 0.93, 0.84),
        (0.085, 1, 1),
        (0.098, 1, 1),
        (0.098, 0.955, 0.8),
        (0.07, 0.95, 0.78),
    ):
        ring = []
        for i in range(48):
            x, y = math.cos(i * P / 24), math.sin(i * P / 24)
            along = math.copysign(abs(x) ** 0.62, x)
            across = math.copysign(abs(y) ** 0.8, y) * (1 - 0.55 * max(0, along) ** 3)
            rise = (0.03 * max(0, x) ** 4 + 0.012 * max(0, -x) ** 4) * (z > 0.05)
            ring.append(bm.verts.new((along * length / 2 * kx, across * wide * 0.625 * ky, z + rise)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(48):
            bm.faces.new((a[i], a[(i + 1) % 48], b[(i + 1) % 48], b[i]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1]).material_index = 1
    h = fin(bm, m, "hull", o, (0, 0, 0), (0, 0, 0))
    h.data.materials.append(pale)
    for f in h.data.polygons:
        f.use_smooth = len(f.vertices) == 4


def ship(n, down):
    def draw():
        o = group(rot=(0, 0, -P / 2 if down else 0))
        mast = lambda x, h: cyl(dark_wood, 0.009, h, (x, 0, 0.07 + h / 2), o, n=14)
        # a sail stands across a boat seen from its bow, or it would be a line
        turn = group(rot=(0, 0, 0.95 if down else 0), par=o)
        sail = lambda p, m, x, z: cut(p, 0, m, turn if x == 0 else o, th=0.0025, loc=(x, z))
        if n == 2:
            hull(o, 2, yellow)
            mast(0, 0.27)
            sail([(-0.012, 0), (-0.012, 0.2), (-0.15, 0.01)], white, 0, 0.125)
            sail([(0.012, 0), (0.012, 0.165), (0.125, 0.01)], red, 0, 0.125)
        elif n == 3:
            hull(o, 3, red)
            box(white, (0.2, 0.10, 0.085), (-0.1, 0, 0.115), o, bevel=0.012)
            box(blue, (0.22, 0.12, 0.016), (-0.1, 0, 0.163), o, bevel=0.006)
            cyl(yellow, 0.026, 0.1, (-0.14, 0, 0.21), o, bevel=0.004)
            cyl(black, 0.027, 0.018, (-0.14, 0, 0.25), o)
            for i in range(3):
                cyl(blue, 0.013, 0.006, (-0.16 + i * 0.06, -0.052, 0.12), o, (P / 2, 0, 0), n=20)
            for i in range(2):
                cyl(blue, 0.013, 0.006, (0.001, -0.022 + i * 0.044, 0.12), o, (0, P / 2, 0), n=20)
            box(wood, (0.09, 0.07, 0.05), (0.13, 0, 0.095), o, bevel=0.008)
            mast(0.25, 0.14)
            cut([(0, 0), (0.07, -0.022), (0, -0.045)], 0, yellow, o, th=0.002, loc=(0.25, 0.21))
        else:
            hull(o, 4, blue)
            box(white, (0.22, 0.105, 0.075), (-0.33, 0, 0.11), o, bevel=0.012)
            box(red, (0.24, 0.125, 0.016), (-0.33, 0, 0.153), o, bevel=0.006)
            for x, h in ((-0.12, 0.27), (0.17, 0.23)):
                mast(x, h)
                w = 0.105
                for k in range(2):
                    m = white if k else red
                    bm = bmesh.new()
                    bmesh.ops.create_grid(bm, x_segments=10, y_segments=6, size=0.5)
                    for v in bm.verts:
                        a, b = v.co.x, v.co.y
                        v.co = (0.035 * (1 - (2 * a) ** 2), a * w * 2, b * 0.075)
                    s = fin(bm, m, "sail", o, (x + 0.012, 0, 0.13 + 0.075 * k + h * 0.12), (0, 0, 0.75), smooth=True)
                    s.modifiers.new("thick", "SOLIDIFY").thickness = 0.005
            cut([(0, 0), (-0.08, -0.022), (0, -0.045)], 0, yellow, o, th=0.002, loc=(-0.12, 0.37))

    return draw


def flame():
    ball(mat("3a2a22", 0.9), 0.04, (0, 0, 0.09), None, (1, 1, 0.25), n=20)
    for x, y, s in ((0, 0, 1.25), (0.024, 0.004, 0.8), (-0.024, 0.004, 0.86)):
        for colour, power, k in (("e8420a", 1.1, 1), ("ff9a10", 1.5, 0.62), ("ffe066", 1.7, 0.32)):
            r, front = 0.021 * s * k, y - 0.02 * (1 - k)
            drop = ball(glow(colour, power), r, (x, front, 0.095 + 1.5 * r), None, n=24)
            for v in drop.data.vertices:
                up = max(0, v.co.z / r)
                v.co.x, v.co.y = v.co.x * (1 - 0.75 * up), v.co.y * (1 - 0.75 * up)
                v.co.z *= 1.3 + 1.1 * up


def cone(o=None, at=(0, 0, 0), size=1, rot=(0, 0, 0)):
    g = group(at, rot, size, o)
    dark, light = mat("8a5a34", 0.7), mat("a8743f", 0.7)
    ball(dark, 0.045, (0, 0, 0.06), g, (1, 1, 1.35), n=20)
    for ring in range(7):
        z, r = 0.012 + ring * 0.0155, 0.05 * math.sin((ring + 1.4) / 8.6 * P) ** 0.7
        for i in range(9):
            a = (i + 0.5 * (ring % 2)) * 2 * P / 9
            at = (r * math.cos(a), r * math.sin(a), z)
            ball(light if ring % 2 else dark, 0.017, at, g, (1, 1, 0.6), n=10)


def ring():
    bpy.ops.mesh.primitive_torus_add(major_radius=0.062, minor_radius=0.0038, major_segments=64)
    o = bpy.context.object
    o.data.materials.append(mat("eaf7f8", 0.3))
    o.scale = (1, 1, 0.4)


def floating():
    cone(None, (-0.045, 0, 0.004), 0.78, (0.35, 1.3, 0))


# --- the pier


def pier(w, d):
    def draw():
        n = round(w / 0.11)
        for i in range(n):
            size, tilt = (w / n - 0.008, d, 0.034), R.uniform(-0.006, 0.006)
            at = (-w / 2 + (i + 0.5) * w / n, 0, 0.09 + R.uniform(-0.003, 0.003))
            box(pale if i % 3 else wood, size, at, None, (0, 0, tilt), bevel=0.007)
        for x in (-w / 2 + 0.07, w / 2 - 0.07):
            for y in (-d / 2 + 0.05, d / 2 - 0.05):
                cyl(dark_wood, 0.036, 0.34, (x, y, 0.02), None, n=24, bevel=0.006)

    return draw


def catapult(fired):
    def draw():
        g = group(rot=(0, 0, P * 0.93))
        for s in (-1, 1):
            box(dark_wood, (0.34, 0.03, 0.035), (0, s * 0.075, 0.02), g, bevel=0.007)
            for x in (-0.06, 0.11):
                tube([(x, s * 0.075, 0.03), (0.03, s * 0.075, 0.17)], 0.012, wood, g, smooth=False)
        cyl(brass, 0.012, 0.19, (0.03, 0, 0.17), g, (P / 2, 0, 0), n=20)
        arm = group((0.03, 0, 0.17), (0, 1.75 if fired else 0.5, 0), par=g)
        box(wood, (0.36, 0.028, 0.022), (-0.07, 0, 0), arm, bevel=0.006)
        cyl(pale, 0.032, 0.03, (-0.245, 0, 0.018), arm, r2=0.05, n=32, bevel=0.003)
        cyl(rope, 0.021, 0.09, (0, 0, 0), arm, (P / 2, 0, 0), n=20)

    return draw


def block(colour):
    return lambda: box(mat(colour, 0.38, coat=0.5), (0.29, 0.29, 0.14), (0, 0, 0.07), None, bevel=0.028)


def tray():
    cyl(dark_wood, 0.075, 0.012, (0, 0, 0.006), None, n=40, bevel=0.004)


def gunner(pose):
    return lambda: put_under(group(rot=(0, 0, 0.2), size=0.82), squirrel(pose))


ALL = {
    "lake": lake,
    **{f"net-{n}": net(n) for n in range(4, 8)},
    **{f"mist-{i}": mist(i) for i in range(1, 4)},
    **{f"ship-{n}": ship(n, False) for n in (2, 3, 4)},
    **{f"ship-{n}-down": ship(n, True) for n in (2, 3, 4)},
    "flame": flame,
    "ring": ring,
    "floating": floating,
    "cone": lambda: cone(size=1.45),
    "shot": lambda: cone(size=0.8, rot=(0.6, 0.5, 0)),
    "tray": tray,
    "pier-low": pier(1.52, 0.84),
    "pier-tall": pier(1.06, 1.42),
    "catapult": catapult(False),
    "catapult-fired": catapult(True),
    **{f"block-{i}": block(c) for i, c in enumerate(("e89a10", "2d62b8", "c8323f", "1f5a45"), 1)},
    **{f"squirrel-{pose}": gunner(pose) for pose in ("happy", "oops")},
}


LIVING = {"squirrel-happy": alive.POSES, "squirrel-oops": alive.BLINK}


def clear():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)


for name in PIECES or ALL:
    clear()
    R.seed(5)
    ALL[name]()
    frames = LIVING.get(name)
    pose = frames and alive.living("squirrel", frames)
    wide = name == "lake"
    size = 1040 if name.startswith(("net", "pier")) else 460 if name.startswith("ship") else 240
    w, h = (LAKE_W, LAKE_H) if wide else (size, size)
    flat_camera(w, h, PER_UNIT, PITCH, (0, -1.0, 0) if wide else (0, 0, 0))
    if not wide and name not in ("flame", "ring", "floating", "shot") and not name.startswith("net"):
        catch_shadows()
    if name in ("flame", "floating", "shot", "cone") or name.startswith("net"):
        below = box(mat("3f7f86", 0.6), (30, 30, 0.01), (0, 0, -0.04), None, bevel=0)
        below.visible_camera = False
    sky()
    scale = float(SCALE) * (0.4 if wide else 2.5 / 3 if frames else 1)
    cycles(int(SAMPLES), round(w * scale), round(h * scale))
    sc.view_settings.exposure = 0.42
    sc.render.film_transparent = not wide
    alive.shoot_all(os.path.join(os.path.abspath(OUT), f"{name}.png"), frames, pose)
    print("drawn", name, flush=True)
