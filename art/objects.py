"""One drawn object per game, and the star, hearts, bell, gift, flame and acorn of the shell, in the lit world's materials and light:
Blender -b --python art/objects.py -- OUT_DIR SAMPLES PIXELS [NAME...] (art/README.md)."""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animals import fox, frog, heap, hedgehog, magpie, sign  # noqa: E402
from scenery import bark, black, brass, cream, dark_wood, pale, put_under, rope, sky, spruce, wood  # noqa: E402
from kit import ball, box, cut, cyl, cycles, fin, glow, link, mat, sc, shoot, text, tube  # noqa: E402

OUT, SAMPLES, PIXELS, *ONLY = sys.argv[sys.argv.index("--") + 1 :]
P = math.pi
red, blue, green, yellow, purple, white = [
    mat(c, 0.4, coat=0.4) for c in ("c8323f", "2d62b8", "1f5a45", "f0a818", "73389a", "fbf4e4")
]
leaf = mat("6fae3a", 0.5, coat=0.3)
ink = mat("1b2b26", 0.5)
steel = mat("b9c4c8", 0.25, 1)


def grp(loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    return link(bpy.data.objects.new("g", None), None, loc, rot, s)


def block(m, ch, x, z=0, o=None, size=0.2, tilt=0, y=0, col=None):
    g = link(bpy.data.objects.new("b", None), o, (x, y, z + size / 2), (0, tilt, 0))
    box(m, (size, size, size), (0, 0, 0), g, bevel=0.022)
    text(ch, size * (0.78 if len(ch) == 1 else 0.52), col or white, g, (0, -size / 2 - 0.001, 0), ex=0.004)
    return g


def disc(m, r, h, loc, o, bevel=0.012):
    return cyl(m, r, h, loc, o, (P / 2, 0, 0), n=72, bevel=bevel)


def star(r, m, o, loc, th=0.035):
    p = [
        ((r if i % 2 == 0 else r * 0.52) * math.sin(i * P / 5), (r if i % 2 == 0 else r * 0.52) * math.cos(i * P / 5))
        for i in range(10)
    ]
    return cut(p, loc[1], m, o, th=th, bevel=0.022, loc=(loc[0], loc[2]))


def heart(m, o):
    p = []
    for i in [*range(3, 28), *range(33, 58)]:
        a = i * 2 * P / 60
        p.append(
            (
                0.0112 * 16 * math.sin(a) ** 3,
                0.0112 * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)),
            )
        )
    c = cut(p, 0, m, o, th=0.03, bevel=0.035, loc=(0, 0.25))
    c.data.bevel_resolution = 6


def mush(o, x, s, y=0):
    g = link(bpy.data.objects.new("m", None), o, (x, y, 0), (0, 0, 0), s)
    cyl(cream, 0.055, 0.2, (0, 0, 0.1), g, r2=0.042, bevel=0.01)
    ball(red, 0.15, (0, 0, 0.2), g, (1, 1, 0.72))
    for a, b in ((-0.06, 0.27), (0.05, 0.285), (0.0, 0.235), (0.1, 0.225), (-0.115, 0.215)):
        d = -math.sqrt(max(0, 0.15**2 - a * a - ((b - 0.2) / 0.72) ** 2))
        ball(cream, 0.02, (a, d, b), g, (1, 0.5, 1), n=16)


def balance_scale():
    o = grp(rot=(0, 0, -0.25))
    cyl(pale, 0.12, 0.03, (0, 0, 0.015), o, bevel=0.008)
    cyl(pale, 0.02, 0.42, (0, 0, 0.23), o, r2=0.014)
    b = link(bpy.data.objects.new("t", None), o, (0, 0, 0.44), (0, 0.16, 0))
    box(dark_wood, (0.5, 0.03, 0.034), (0, 0, 0), b, bevel=0.01)
    ball(brass, 0.028, (0, -0.005, 0.03), b)
    for s, m in ((-1, blue), (1, red)):
        z = 0.44 - s * 0.235 * 0.16
        x = s * 0.235
        for a in (0.5, 1.57, 2.65, -1.57):
            tube([(x, 0, z), (x + 0.09 * math.cos(a), 0.09 * math.sin(a), z - 0.23)], 0.003, rope, o, smooth=False)
        cyl(brass, 0.07, 0.022, (x, 0, z - 0.235), o, r2=0.105, bevel=0.004)
        k = 0.5 if s < 0 else 0.72
        cyl(m, 0.1 * k, 0.15 * k, (x, 0, z - 0.222 + 0.075 * k), o, r2=0.08 * k, bevel=0.012)
        ball(brass, 0.03 * k, (x, 0, z - 0.222 + 0.17 * k), o)


def battlelearn():
    o = grp(rot=(0, 0, -0.35))
    bm = bmesh.new()
    top = [(-0.24, 0.1), (0.12, 0.1), (0.29, 0), (0.12, -0.1), (-0.24, -0.1)]
    bot = [(-0.17, 0.055), (0.08, 0.055), (0.18, 0), (0.08, -0.055), (-0.17, -0.055)]
    a = [bm.verts.new((x, y, 0)) for x, y in bot]
    b = [bm.verts.new((x, y, 0.13)) for x, y in top]
    bm.faces.new(a[::-1])
    bm.faces.new(b)
    for i in range(5):
        bm.faces.new((a[i], a[(i + 1) % 5], b[(i + 1) % 5], b[i]))
    fin(bm, red, "hull", o, (0, 0, 0), (0, 0, 0), bevel=0.012)
    box(white, (0.16, 0.12, 0.08), (-0.1, 0, 0.17), o, bevel=0.012)
    cyl(yellow, 0.03, 0.12, (-0.1, 0, 0.26), o, bevel=0.006)
    cyl(ink, 0.031, 0.02, (-0.1, 0, 0.31), o)
    for x in (-0.14, -0.06):
        disc(blue, 0.016, 0.01, (x, -0.062, 0.175), o, 0)


def hazelnut(o, x, y, z=0.0):
    ball(mat("c98d5c", 0.45, coat=0.4), 0.068, (x, y, z + 0.066), o, (1, 1, 1.12))
    ball(leaf, 0.066, (x, y, z + 0.092), o, (1.07, 1.07, 0.85))


def compare_sizes():
    put_under(grp((0.045, 0, 0.15), s=0.95), magpie(True))
    o = grp((0.01, 0, 0), s=0.86)
    for x, y, z in ((-0.14, 0, 0), (0, -0.02, 0), (0.14, 0, 0), (-0.07, 0, 0.105), (0.07, 0, 0.105)):
        hazelnut(o, x, y, z)


def fact_drill():
    o = grp(rot=(0, 0, -0.35))
    disc(brass, 0.2, 0.07, (0, 0, 0.22), o)
    disc(white, 0.165, 0.074, (0, -0.002, 0.22), o, 0.004)
    cyl(brass, 0.026, 0.06, (0, 0, 0.44), o, bevel=0.006)
    cyl(red, 0.04, 0.03, (0, 0, 0.475), o, bevel=0.008)
    for i in range(12):
        a = i * P / 6
        box(
            ink,
            (0.009, 0.006, 0.026 if i % 3 else 0.04),
            (0.137 * math.sin(a), -0.04, 0.22 + 0.137 * math.cos(a)),
            o,
            (0, a, 0),
            bevel=0,
        )
    box(red, (0.014, 0.008, 0.13), (0.04, -0.045, 0.26), o, (0, 0.8, 0), bevel=0.002)
    disc(ink, 0.016, 0.02, (0, -0.045, 0.22), o, 0.003)


def letter_match():
    o = grp(rot=(0, 0, -0.3))
    block(blue, "A", -0.13, 0, o, 0.23)
    block(yellow, "a", 0.13, 0, o, 0.23, col=ink)


def math_snake():
    o = grp()
    pts = [(-0.27, 0.1), (-0.22, 0.03), (-0.15, 0.0), (-0.08, 0.04), (-0.01, 0.09), (0.06, 0.07), (0.11, 0.01)]
    for i, (x, y) in enumerate(pts):
        ball(leaf if i % 2 else green, 0.05 + 0.004 * i, (x, y, 0.055), o)
    ball(leaf, 0.09, (0.17, -0.05, 0.12), o, (1, 1.05, 0.95))
    for s in (-1, 1):
        ball(white, 0.03, (0.17 + s * 0.04, -0.125, 0.165), o)
        ball(black, 0.015, (0.17 + s * 0.04, -0.152, 0.168), o)
    ball(red, 0.065, (0.0, -0.14, 0.065), o)
    tube([(0, -0.14, 0.12), (0.008, -0.14, 0.16)], 0.006, bark, o)


def memory_math():
    o = grp((0, 0.08, 0), s=0.78)
    put_under(o, sign)
    text("2+3", 0.2, ink, o, (0, -0.045, 0.44))
    put_under(grp((-0.02, -0.06, 0), s=0.8), heap)


def picture_pairs():
    put_under(grp((0.06, 0.16, 0.06), s=1.5), frog)
    put_under(grp((-0.05, -0.08, 0), s=1.12), heap)


def pattern():
    o = grp(rot=(0, 0, -0.45))

    def wheels(x):
        for y in (-0.085, 0.085):
            for d in (-0.05, 0.05):
                cyl(ink, 0.036, 0.025, (x + d, y, 0.036), o, (P / 2, 0, 0), bevel=0.005)

    for x, m in ((-0.29, yellow), (-0.08, blue)):
        wheels(x)
        box(m, (0.18, 0.15, 0.14), (x, 0, 0.125), o, bevel=0.016)
    wheels(0.15)
    box(red, (0.22, 0.15, 0.09), (0.16, 0, 0.1), o, bevel=0.014)
    cyl(red, 0.06, 0.13, (0.2, 0, 0.185), o, (0, P / 2, 0), bevel=0.01)
    box(green, (0.09, 0.15, 0.2), (0.085, 0, 0.2), o, bevel=0.014)
    box(ink, (0.11, 0.17, 0.02), (0.085, 0, 0.31), o, bevel=0.006)
    cyl(ink, 0.022, 0.08, (0.23, 0, 0.27), o, r2=0.03, bevel=0.004)
    ball(brass, 0.022, (0.272, 0, 0.19), o)


def robo_path():
    o = grp(rot=(0, 0, -0.35))
    box(steel, (0.2, 0.15, 0.17), (0, 0, 0.14), o, bevel=0.03)
    box(blue, (0.24, 0.18, 0.16), (0, 0, 0.33), o, bevel=0.035)
    box(ink, (0.18, 0.02, 0.09), (0, -0.088, 0.335), o, bevel=0.02)
    for s in (-1, 1):
        ball(glow("8ff0ff", 3), 0.02, (s * 0.045, -0.1, 0.34), o)
        cyl(ink, 0.045, 0.05, (s * 0.07, 0, 0.045), o, (0, P / 2, 0), bevel=0.01)
        cyl(steel, 0.018, 0.12, (s * 0.135, -0.02, 0.15), o, (0.5, 0, 0), bevel=0.004)
    cyl(steel, 0.007, 0.07, (0, 0, 0.44), o)
    ball(red, 0.024, (0, 0, 0.485), o)
    disc(yellow, 0.026, 0.02, (0, -0.075, 0.15), o, 0.004)


def sentence_logic():
    put_under(grp((-0.05, 0.16, 0), s=1.8), hedgehog)
    put_under(grp((0.12, -0.08, 0), s=1.12), heap)


def magnifier():
    o = grp(rot=(0, 0, -0.25))
    g = link(bpy.data.objects.new("l", None), o, (-0.03, 0, 0.29), (0, -0.7, 0))
    bpy.ops.mesh.primitive_torus_add(major_radius=0.15, minor_radius=0.022, major_segments=72, minor_segments=20)
    t0 = bpy.context.object
    t0.data.materials.append(brass)
    t0.parent = g
    t0.rotation_euler = (P / 2, 0, 0)
    for p in t0.data.polygons:
        p.use_smooth = True
    disc(mat("cfeaf2", 0.05, coat=1), 0.142, 0.012, (0, 0, 0), g, 0.002)
    cyl(dark_wood, 0.026, 0.24, (0, 0, -0.29), g, bevel=0.01)
    cyl(brass, 0.022, 0.04, (0, 0, -0.175), g)


def own_forest():
    for x, y, s, i in ((-0.15, 0.2, 1.55, 0), (0.17, 0.26, 1.25, 1)):
        link(bpy.data.objects.new("t", spruce(("2f6b4a", "3a7a4c")[i], i)), None, (x, y, 0), (0, 0, i), (s, s, s))
    put_under(grp((0.05, -0.08, 0), s=1.25), fox)


def shape_dash():
    o = grp(rot=(0, 0, -0.2))
    box(dark_wood, (0.66, 0.2, 0.05), (0, 0, 0.025), o, bevel=0.012)
    g = link(bpy.data.objects.new("q", None), o, (-0.05, 0, 0.33), (0, 0.35, 0))
    box(yellow, (0.17, 0.17, 0.17), (0, 0, 0), g, bevel=0.022)
    for s in (-1, 1):
        ball(black, 0.014, (s * 0.035, -0.088, 0.02), g)
    cyl(red, 0.09, 0.15, (0.12, 0, 0.125), o, r2=0.004, n=4)


def shape_shift():
    o = grp(rot=(0, 0, -0.2))
    box(blue, (0.13, 0.1, 0.2), (-0.1, 0, 0.1), o, bevel=0.008)
    box(yellow, (0.17, 0.1, 0.2), (0.075, 0, 0.1), o, bevel=0.008)
    cut([(-0.22, 0.21), (0.21, 0.21), (0, 0.4)], 0, red, o, th=0.045, bevel=0.007)


def star_mapper():
    o = grp(rot=(0, 0, -0.35))
    for a in (0.4, 2.5, 4.6):
        tube([(0, 0, 0.27), (0.15 * math.cos(a), 0.12 * math.sin(a), 0.005)], 0.014, dark_wood, o, smooth=False)
    ball(brass, 0.032, (0, 0, 0.28), o)
    g = link(bpy.data.objects.new("telescope", None), o, (0, 0, 0.32), (0, 0.95, 0))
    navy = mat("2d4f9e", 0.35, coat=0.6)
    cyl(navy, 0.062, 0.26, (0, 0, 0.1), g, bevel=0.006)
    cyl(brass, 0.074, 0.045, (0, 0, 0.235), g, bevel=0.008)
    cyl(mat("cfeaf2", 0.05, coat=1), 0.06, 0.006, (0, 0, 0.258), g)
    cyl(navy, 0.046, 0.13, (0, 0, -0.09), g, bevel=0.005)
    cyl(brass, 0.052, 0.03, (0, 0, -0.16), g, bevel=0.006)


def syllable_builder():
    o = grp(rot=(0, 0, -0.3))
    block(red, "KA", -0.13, 0, o, 0.23)
    block(green, "LA", 0.13, 0, o, 0.23)


def time_match():
    o = grp(rot=(0, 0, -0.3))
    disc(red, 0.21, 0.09, (0, 0, 0.24), o)
    disc(white, 0.17, 0.094, (0, -0.002, 0.24), o, 0.004)
    for i in range(12):
        a = i * P / 6
        box(
            ink,
            (0.011, 0.006, 0.02 if i % 3 else 0.036),
            (0.14 * math.sin(a), -0.05, 0.24 + 0.14 * math.cos(a)),
            o,
            (0, a, 0),
            bevel=0,
        )
    box(ink, (0.018, 0.008, 0.09), (-0.028, -0.052, 0.267), o, (0, -0.8, 0), bevel=0.003)
    box(ink, (0.013, 0.008, 0.13), (0.03, -0.056, 0.295), o, (0, 0.5, 0), bevel=0.003)
    disc(red, 0.017, 0.02, (0, -0.056, 0.24), o, 0.003)
    for s in (-1, 1):
        cyl(brass, 0.014, 0.09, (s * 0.12, 0, 0.035), o, (0, s * -0.4, 0))
        ball(brass, 0.05, (s * 0.13, 0, 0.44), o, (1, 1, 0.75))


def unit_conversion():
    """a small bridge of logs over a river, with a post at each corner"""
    o = grp(rot=(0, 0, -0.32))
    water, bank = mat("4d9fc4", 0.15, coat=1), mat("6f9f3a", 0.85, bump=0.4, scale=40)
    box(water, (0.4, 0.42, 0.03), (0, 0, 0.015), o, bevel=0.006)
    for s in (-1, 1):
        box(bank, (0.17, 0.42, 0.12), (s * 0.265, 0, 0.06), o, bevel=0.04)
    arch = lambda x: 0.13 + 0.1 * (1 - (x / 0.31) ** 2)  # noqa: E731
    for y in (-0.1, 0.1):
        tube([(x / 100, y, arch(x / 100) - 0.02) for x in range(-31, 32, 2)], 0.018, dark_wood, o)
    for i in range(9):
        x = -0.28 + i * 0.07
        cyl(bark, 0.033, 0.28, (x, 0, arch(x) + 0.018), o, (P / 2, 0, 0), n=32, bevel=0.005)
        for y in (-0.141, 0.141):
            cyl(pale, 0.028, 0.004, (x, y, arch(x) + 0.018), o, (P / 2, 0, 0), n=32, bevel=0.001)
    for y in (-0.12, 0.12):
        for x in (-0.28, 0.28):
            cyl(bark, 0.02, 0.2, (x, y, arch(x) + 0.12), o, n=24, bevel=0.005)
        tube([(x / 100, y, arch(x / 100) + 0.19 - 0.04 * (1 - (x / 28) ** 2)) for x in range(-28, 29, 2)], 0.009, rope, o)


def word_builder():
    o = grp(rot=(0, 0, -0.2))
    [
        block(m, c, x, 0, o, 0.19, col=k)
        for m, c, x, k in ((green, "K", -0.2, None), (yellow, "A", 0, ink), (red, "S", 0.2, None))
    ]


def word_cascade():
    o = grp(rot=(0, 0, -0.25))
    cyl(wood, 0.17, 0.17, (0, 0, 0.085), o, r2=0.2, bevel=0.008)
    for z in (0.04, 0.13):
        cyl(brass, 0.178 + (z - 0.04) * 0.2, 0.02, (0, 0, z), o, r2=0.182 + (z - 0.04) * 0.2)
    cyl(mat("3f97b8", 0.08), 0.185, 0.01, (0, 0, 0.165), o)
    block(blue, "S", -0.07, 0.17, o, 0.13, 0.3, -0.02)
    block(red, "Õ", 0.08, 0.24, o, 0.13, -0.35)
    block(yellow, "N", -0.02, 0.39, o, 0.13, 0.2, col=ink)


def star_gold():
    o = grp(rot=(0, 0, -0.2))
    star(0.23, mat("ffb400", 0.32, coat=0.6), o, (0, 0, 0.24))


def heart_full():
    o = grp(rot=(0, 0, -0.2))
    heart(red, o)


def heart_empty():
    o = grp(rot=(0, 0, -0.2))
    heart(mat("cfd8d6", 0.7), o)


def bell():
    o = grp(rot=(0, 0, -0.2))
    cyl(brass, 0.17, 0.06, (0, 0, 0.09), o, r2=0.135, bevel=0.012)
    cyl(brass, 0.135, 0.19, (0, 0, 0.21), o, r2=0.09, bevel=0.01)
    ball(brass, 0.09, (0, 0, 0.3), o, (1, 1, 0.7))
    ball(dark_wood, 0.045, (0, -0.02, 0.05), o)
    cyl(dark_wood, 0.02, 0.09, (0, 0, 0.4), o, bevel=0.006)


def gift():
    o = grp(rot=(0, 0, 0.42), s=1.06)
    box(red, (0.36, 0.36, 0.24), (0, 0, 0.12), o, bevel=0.018)
    box(red, (0.41, 0.41, 0.085), (0, 0, 0.275), o, bevel=0.018)
    for size, z in ((0.366, 0.12), (0.416, 0.275)):
        h = 0.236 if z < 0.2 else 0.09
        box(yellow, (0.075, size, h), (0, 0, z), o, bevel=0.006)
        box(yellow, (size, 0.075, h), (0, 0, z), o, bevel=0.006)
    for side in (-1, 1):
        loop = [
            (side * 0.15 * math.sin(a) * (1 - 0.25 * math.cos(a)), 0, 0.325 + 0.075 * (1 - math.cos(a)))
            for a in [i * P / 12 for i in range(13)]
        ]
        tube([*loop, (0, 0, 0.335)], 0.024, yellow, o)
        tube([(0, 0, 0.33), (side * 0.07, -0.05, 0.335), (side * 0.13, -0.1, 0.33)], 0.022, yellow, o)
    ball(yellow, 0.042, (0, 0, 0.345), o)


def flame():
    """over the fire in a scene, whose own glowing ember is too bright to have a shape"""
    o = grp()
    for m, size, y in ((mat("ff7a1a", 0.35, coat=0.5), 1, 0), (mat("ffc62e", 0.35, coat=0.5), 0.6, -0.05)):
        side = [(0.0, 0.0), (0.09, 0.012), (0.145, 0.07), (0.15, 0.14), (0.125, 0.2), (0.105, 0.27), (0.085, 0.21)]
        tip = [(0.045, 0.31), (0.012, 0.42), (-0.012, 0.33), (-0.06, 0.24), (-0.085, 0.29), (-0.13, 0.2)]
        back = [(-0.155, 0.12), (-0.135, 0.05), (-0.08, 0.01)]
        cut([(a * size, b * size) for a, b in [*side, *tip, *back]], y, m, o, th=0.03, bevel=0.03, loc=(0, 0.02))


def acorn():
    o = grp((-0.02, 0, 0.06), (0, 0.3, -0.2), 0.94)
    nut = ball(mat("d98f36", 0.3, coat=0.8), 0.155, (0, 0, 0.175), o, (1, 1, 1.32), n=64)
    for v in nut.data.vertices:
        v.co.z -= 0.05 * math.exp(-((math.hypot(v.co.x, v.co.y) / 0.03) ** 2)) if v.co.z < 0 else 0
    cap = mat("7a4a28", 0.7)
    for ring in range(6):
        a = 0.12 + ring * 0.265
        n = max(1, round(22 * math.sin(a)))
        for i in range(n):
            t = (i + 0.5 * (ring % 2)) * 2 * P / n
            r = 0.178
            ball(
                cap,
                0.036,
                (r * math.sin(a) * math.cos(t), r * math.sin(a) * math.sin(t), 0.262 + r * 0.72 * math.cos(a)),
                o,
                (1, 1, 0.7),
                n=16,
            )
    ball(cap, 0.165, (0, 0, 0.262), o, (1, 1, 0.72))
    tube([(0, 0, 0.38), (0.01, 0, 0.43), (0.035, 0, 0.465)], 0.016, bark, o)


def shell(m, r, keeps, o, rot=(0, 0, 0)):
    """The part of a ball whose points `keeps` lets stay."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=48, radius=r)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keeps(v.co / r)], context="VERTS")
    return fin(bm, m, "shell", o, (0, 0, 0), rot, smooth=True)


def lallipall():
    """He flies over a crate he has tipped, as `src/games/lallipall/stage/scene/ball.ts` draws him."""
    crate = grp((0.15, 0.08, 0.096), (0.1, 0.34, 0.35))
    board, slat = mat("d7994f", 0.6), mat("a8682c", 0.6)
    box(board, (0.17, 0.17, 0.17), (0, 0, 0), crate, bevel=0.006)
    for a in (-1, 1):
        box(slat, (0.186, 0.012, 0.03), (0, -0.087, a * 0.078), crate, bevel=0.004)
        box(slat, (0.03, 0.012, 0.186), (a * 0.078, -0.087, 0), crate, bevel=0.004)
        box(slat, (0.03, 0.186, 0.012), (a * 0.078, 0, 0.087), crate, bevel=0.004)
        box(slat, (0.186, 0.03, 0.012), (0, a * 0.078, 0.087), crate, bevel=0.004)
    box(slat, (0.026, 0.01, 0.2), (0, -0.086, 0), crate, (0, P / 4, 0), bevel=0.003)

    r = 0.165
    o = grp((-0.05, -0.04, 0.262), (0.06, -0.2, 0.12))

    def on(lon, lat, k=1.0):
        return (r * k * math.sin(lon) * math.cos(lat), -r * k * math.cos(lon) * math.cos(lat), r * k * math.sin(lat))

    skin, blush, hair, light = mat("eda57c", 0.6), mat("ea8463", 0.6), mat("6b3d20", 0.5), mat("87502a", 0.5)
    ball(skin, r, (0, 0, 0), o, n=64)
    jumper = mat("a5935f", 0.9)
    shell(jumper, r * 1.035, lambda v: v.z < -0.6, o)
    for i in range(48):
        a = i * 2 * P / 48
        ball(jumper, 0.0135, (r * 0.85 * math.cos(a), r * 0.85 * math.sin(a), -r * 0.56), o, (1, 1, 1.9), n=12)
    shell(hair, r * 1.045, lambda v: v.z > 0, o, (-0.62, 0, 0))
    for i in range(19):
        k = i / 18
        lift = 1.09 + 0.07 * math.sin(k * P)
        a, b = 0.62 - k * 0.32, 0.8 + k * 0.62
        way = [
            on(a, b, 1.02),
            on(a - 0.34, b + 0.1 - k * 0.05, lift + 0.05),
            on(a - 0.85, b - 0.02 - k * 0.03, lift + 0.03),
            on(a - 1.42 - k * 0.2, b - 0.26 - k * 0.06, 1.05),
        ]
        tube(way, 0.0175 - k * 0.0025, light if i % 3 == 1 else hair, o)
    for x, long in ((-0.008, 0.042), (0.006, 0.053), (0.021, 0.038)):
        tube([(x, 0, r * 1.05), (x + 0.004, 0, r * 1.05 + long * 0.6), (x + 0.025, 0, r * 1.05 + long)], 0.006, light, o)
    eye_white, iris, pupil = mat("fffaf2", 0.2, coat=0.5), mat("77805f", 0.25), mat("1d1512", 0.2)
    for side in (-1, 1):
        ball(skin, 0.032, on(side * 1.5, 0.02, 1.03), o, (0.6, 0.85, 1.15))
        x, y, z = on(side * 0.36, 0.17, 0.92)
        ball(eye_white, 0.038, (x, y, z), o)
        ball(iris, 0.0185, (x + 0.004, y - 0.032, z - 0.004), o, (1, 0.4, 1))
        ball(pupil, 0.0112, (x + 0.005, y - 0.0365, z - 0.004), o, (1, 0.4, 1))
        ball(eye_white, 0.0038, (x + 0.01, y - 0.041, z + 0.003), o, n=12)
        tube([on(side * 0.13, 0.58, 1.04), on(side * 0.36, 0.64, 1.06), on(side * 0.64, 0.48, 1.03)], 0.0085, mat("8f5930", 0.6), o)
        ball(blush, 0.032, on(side * 0.6, -0.12, 0.92), o)
    ball(mat("e8936c", 0.5), 0.0225, on(0, -0.04, 1.05), o)
    ball(mat("5a1d1c", 0.5), 0.038, on(0, -0.36, 0.975), o, (1.15, 0.45, 1))
    ball(mat("d9675d", 0.4), 0.022, on(0, -0.45, 0.99), o, (1.15, 0.6, 0.7))
    ball(eye_white, 0.022, on(0, -0.2, 0.985), o, (1.2, 0.5, 0.42))


OBJECTS = [
    balance_scale,
    battlelearn,
    compare_sizes,
    fact_drill,
    lallipall,
    letter_match,
    magnifier,
    math_snake,
    memory_math,
    picture_pairs,
    pattern,
    own_forest,
    robo_path,
    sentence_logic,
    shape_dash,
    shape_shift,
    star_mapper,
    syllable_builder,
    time_match,
    unit_conversion,
    word_builder,
    word_cascade,
    star_gold,
    heart_full,
    heart_empty,
    bell,
    gift,
    flame,
    acorn,
]

sky()
sun = next(
    o for o in bpy.data.objects if o.type == "LIGHT"
)  # higher than over the land, so a shadow stays in the picture
sun.rotation_euler = Vector((0.34, 0.36, -0.87)).to_track_quat("-Z", "Y").to_euler()
sun.data.angle = 0.22
UNSHADED = {"star-gold", "heart-full", "heart-empty", "acorn", "flame"}  # drawn small, on a pill or as the mark
cam = bpy.data.cameras.new("camera")
at, to = Vector((0, -3, 1.15)), Vector((0, 0, 0.235))
eye = link(bpy.data.objects.new("camera", cam), None, at)
eye.rotation_euler = (to - at).to_track_quat("-Z", "Y").to_euler()
sc.camera = eye
cam.lens = 138
cycles(int(SAMPLES), int(PIXELS), int(PIXELS))
sc.view_settings.exposure = 0.42
sc.render.film_transparent = True
os.makedirs(OUT, exist_ok=True)
stays = set(bpy.data.objects)
for draw in OBJECTS:
    name = draw.__name__.replace("_", "-")
    if ONLY and name not in ONLY:
        continue
    ground = box(mat("9fc0a0", 0.8), (30, 30, 0.01), (0, 0, -0.006), None, bevel=0)
    ground.is_shadow_catcher = name not in UNSHADED
    sc.view_settings.view_transform = "Standard" if name in UNSHADED else "AgX"  # AgX pales a small bright thing
    sc.view_settings.exposure = -0.35 if name in UNSHADED else 0.42
    ground.visible_camera = name not in UNSHADED
    ground.hide_render = name == "acorn"  # the mark hangs free, with no ground to colour or cut it
    draw()
    to_file = os.path.join(os.path.abspath(OUT), name + ".png")
    if os.path.exists(to_file):  # shoot() keeps a picture that is there
        os.remove(to_file)
    shoot(to_file)
    print("drew", name)
    for x in set(bpy.data.objects) - stays:
        bpy.data.objects.remove(x)
