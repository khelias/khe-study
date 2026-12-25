"""Oma mets: the clearing and the things an animal may need there, each in four seasons.
Blender -b --python art/forest.py -- OUT_DIR SAMPLES SCALE NAME... with NAME a thing or `clearing`, and after a dash the
season, as pond-winter; without a season all four are drawn. SCALE is the pixels per unit, 230 units to a Blender unit as
for the animals (art/README.md)."""

import json
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from animals import heap  # noqa: E402
from scenery import (  # noqa: E402
    bark,
    catch_shadows,
    clay,
    clear_air,
    crown,
    flat_camera,
    group,
    haze,
    lerp,
    limb,
    painted,
    pale,
    rough,
    sheet,
    sky,
    smooth,
    spruce,
)
from kit import ball, clamp, cyl, cycles, lin, link, mat, sc, shoot, tube  # noqa: E402

PER_UNIT, PITCH, P = 230, 15, math.pi
SEASONS = ("winter", "spring", "summer", "autumn")
R = random.Random(9)
grey = mat("8d8a86", 0.85, bump=0.8, scale=22)
dead = mat("84705c", 0.85, bump=1.6, scale=20)
twig = mat("6d5140", 0.85)
soil = mat("5b4030", 0.95, bump=0.8, scale=40)
hole = mat("1a100b", 1)
moss = mat("7f9f3a", 0.95, bump=0.8, scale=70)
# The leaves of a birch, an aspen or a hazel by season; in winter they have none.
LEAF = {"spring": ("a9cf54", "b9da68", "97c348"), "summer": ("5f9a3a", "71aa42", "4f8a36"), "autumn": ("e8b52e", "e08a2a", "d9632a")}
BARE = {"winter"}


def snow():
    """white on whatever faces the sky, in every material but those named for what no snow stays on"""
    for m in bpy.data.materials:
        nt = m.node_tree
        b = nt.nodes.get("Principled BSDF") if nt else None
        if not b or m.name.startswith(("clear", "g")):
            continue
        add, join = nt.nodes.new, nt.links.new
        at, axis, grain, sum_, span, mix = (add("ShaderNode" + k) for k in ("NewGeometry", "SeparateXYZ", "TexNoise", "Math", "MapRange", "Mix"))
        mix.data_type = "RGBA"
        grain.inputs["Scale"].default_value = 9
        sum_.operation = "MULTIPLY_ADD"
        sum_.inputs[1].default_value = 0.55
        join(at.outputs["Normal"], axis.inputs[0])
        join(at.outputs["Position"], grain.inputs["Vector"])
        join(grain.outputs[0], sum_.inputs[0])
        join(axis.outputs[2], sum_.inputs[2])
        span.interpolation_type = "SMOOTHSTEP"
        span.inputs[1].default_value, span.inputs[2].default_value = 0.62, 0.86
        join(sum_.outputs[0], span.inputs[0])
        join(span.outputs[0], mix.inputs["Factor"])
        colour = b.inputs["Base Color"]
        here, white = mix.inputs[6], mix.inputs[7]
        if colour.links:
            join(colour.links[0].from_socket, here)
        else:
            here.default_value = colour.default_value
        white.default_value = lin("f3f7fc")
        join(mix.outputs[2], colour)


def thaw():
    """takes `snow` off again, before the next picture of the same run"""
    for m in bpy.data.materials:
        nt = m.node_tree
        for mix in [n for n in nt.nodes if n.type == "MIX"] if nt else ():
            colour = nt.nodes["Principled BSDF"].inputs["Base Color"]
            here = mix.inputs[6]
            if here.links:
                nt.links.new(here.links[0].from_socket, colour)
            else:
                colour.default_value = here.default_value
            nt.nodes.remove(mix)


# --- the clearing, seen with perspective as the oak's is

CLEARING, ANCHOR, FAR = (1700, 1400), (850, 860), 7.0


def height(x, y):
    hill = 0.1 * smooth(1.6, 3.2, y) * rough(x, y, 0.7, 3) + 0.9 * smooth(4, 11, y)
    hill += 0.25 * smooth(3, 8, y) * rough(x, y, 0.35, 8)
    return hill + 0.012 * rough(x, y, 3, 2) + 0.006 * rough(x, y, 9, 4)


GROUND = {
    "winter": ("e4edf6", "f4f8fc", "dbe6f2", "d3dfec"),
    "spring": ("6f9a45", "93bb52", "b3c763", "a98a5a"),
    "summer": ("467f30", "6ea53a", "a3b948", "a1824a"),
    "autumn": ("7d8a38", "a3a045", "c9a83e", "a8682f"),
}


def ground(season):
    a, b, c, d = map(lin, GROUND[season])

    def colour(x, y):
        n = 0.5 + 0.5 * rough(x, y, 1.3, 5) + 0.16 * rough(x, y, 8, 5)
        g = lerp(lerp(a, b, clamp(n * 1.5)), c, smooth(0.6, 0.95, n))
        return lerp(g, d, 0.55 * smooth(0.25, 0.6, rough(x, y, 2.3, 17) + 0.25 * rough(x, y, 9, 1)))

    return colour


def bare_top(o, s, seed, stem, r=0.007, tall=0.34):
    """the boughs of a tree without leaves"""
    q = random.Random(seed)
    for i in range(11):
        z, a = tall * (0.3 + 0.7 * i / 11), i * 2.4 + q.random()
        long = 0.5 * tall * (1.15 - i / 13)
        mid = (0.5 * long * math.cos(a), 0.5 * long * math.sin(a), z + long * 0.42)
        tip = (long * math.cos(a), long * math.sin(a), z + long * 1.05)
        tube([(0, 0, z), mid, tip], r * (1 - i / 22) * s, stem, o)
        for k in (0.5, 0.75):
            b = a + q.choice((-0.8, 0.8))
            at = Vector((0, 0, z)).lerp(Vector(tip), k)
            tube([tuple(at), (at.x + 0.3 * long * math.cos(b), at.y + 0.3 * long * math.sin(b), at.z + 0.34 * long)], r * 0.55 * s, stem, o, smooth=False)


def forest(season):
    greens = ("2f6b4a", "3a7a4c", "245a45", "4b8a4e")
    meshes = [spruce(c, i) for i, c in enumerate(greens)]
    birch, planted = mat("efe9dc", 0.7), []
    crowns = [crown(c, i) for i, c in enumerate(LEAF.get(season, ()))]
    for n in range(9000):
        x, y = R.uniform(-11, 11), R.uniform(3.4, 14)
        if any((x - a) ** 2 + (y - b) ** 2 < 0.13 for a, b in planted):
            continue
        planted.append((x, y))
        s, z, turn = R.uniform(1.7, 2.9), height(x, y), (0, 0, R.random() * 6)
        if R.random() < 0.78:
            link(bpy.data.objects.new("t", R.choice(meshes)), None, (x, y, z - 0.03), turn, (s, s, s * 1.15))
            continue
        h = 0.3 * s
        if season in BARE:
            if y < 7:
                o = group((x, y, z), turn)
                cyl(birch, 0.014 * s, h * 1.3, (0, 0, h * 0.65), o, n=10, r2=0.006 * s)
                bare_top(o, 1, n, birch, 0.012, h * 1.3)
            continue
        cyl(birch, 0.014 * s, h, (x, y, z + h / 2), None, n=10)
        link(bpy.data.objects.new("c", R.choice(crowns)), None, (x, y, z + h + 0.09 * s), turn, (0.13 * s, 0.13 * s, 0.17 * s))


def litter(season):
    """grass, and what lies in it by season"""
    blades = [mat(c, 0.8) for c in {"spring": ("7fb23e", "93c24c", "a6cf5c"), "autumn": ("9a9a40", "b3a046", "8a8f3a")}.get(season, ("4f8a34", "66a03a", "7cb046"))]
    fallen = [mat(c, 0.6) for c in ("e09a34", "c8642a", "d9b83a", "b5472c")]
    dry = mat("b79f6c", 0.85)
    for _ in range({"autumn": 620, "summer": 40}.get(season, 0)):
        x, y = R.uniform(-4, 4), R.uniform(-4, 3)
        ball(R.choice(fallen), R.uniform(0.016, 0.03), (x, y, height(x, y) + 0.006), None, (1, 0.6, 0.16), n=10)
    for _ in range(90 if season in BARE else 620):
        x, y = R.uniform(-4.2, 4.2), R.uniform(-4, 3.2)
        for _ in range(4):
            a, long, dx = R.random() * 6, R.uniform(0.03, 0.07), x + R.uniform(-0.02, 0.02)
            if season in BARE:
                long *= 1.5
            cx, cy = long * math.cos(a), long * math.sin(a)
            points = [(dx, y, height(x, y)), (dx + 0.3 * cx, y + 0.3 * cy, long * 0.7), (dx + 0.7 * cx, y + 0.7 * cy, long)]
            tube(points, 0.0028, dry if season in BARE else R.choice(blades), None)
    if season == "spring":  # wood anemones
        for _ in range(150):
            x, y = R.uniform(-4, 4), R.uniform(-3.6, 3)
            flower(None, (x, y, height(x, y)), R.uniform(0.03, 0.05), "fbfbf5", 6, 0.017)


def clearing(season):
    paint = painted(0.9 if season in BARE else 0.95, bump=0.35 if season in BARE else 0.7, scale=60 if season in BARE else 110)
    sheet(np.linspace(-7, 7, 620), np.linspace(-5.5, 4, 480), height, ground(season), paint)
    sheet(np.linspace(-16, 16, 320), np.linspace(3.9, 18, 150), height, ground(season), paint)
    forest(season)
    litter(season)
    w, h = CLEARING
    pitch = math.radians(PITCH)
    at = Vector(((w / 2 - ANCHOR[0]) / PER_UNIT, 0, (ANCHOR[1] - h / 2) / PER_UNIT / math.cos(pitch)))
    cam = bpy.data.cameras.new("clearing")
    cam.sensor_fit = "HORIZONTAL"
    cam.lens = cam.sensor_width * FAR * PER_UNIT / w
    eye = link(bpy.data.objects.new("clearing", cam), None, at + Vector((0, -math.cos(pitch), math.sin(pitch))) * FAR)
    eye.rotation_euler = (P / 2 - pitch, 0, 0)
    sc.camera = eye


# --- what stands in it


def flower(o, at, tall, colour, petals=8, r=0.02, heart="f0b429"):
    x, y, z = at
    tube([(x, y, z), (x + 0.004, y, z + tall * 0.6), (x, y - 0.004, z + tall)], 0.0032, mat("5f9a3a", 0.7), o)
    top = group((x, y - 0.006, z + tall), (0.75, 0, R.random()), 1, o)
    for i in range(petals):
        a = 2 * P * i / petals
        one = ball(mat(colour, 0.6), r * 0.62, (r * math.cos(a), r * math.sin(a), 0), top, (1, 0.5, 0.25), n=12)
        one.rotation_euler = (0, 0, a)
    ball(mat(heart, 0.6), r * 0.42, (0, 0, 0.003), top, (1, 1, 0.6), n=12)


def leafy(o, at, r, season, seed):
    link(bpy.data.objects.new("leaves", crown(LEAF[season][seed % 3], seed)), o, at, (0, 0, seed * 1.3), (r, r, r * 0.92))


def spruce_with_cones(season):
    o = group()
    link(bpy.data.objects.new("spruce", spruce("2f6b4a", 3)), o, (0, 0, 0), (0, 0, 0.4), 1.72)
    cone = mat("a8642e", 0.55, bump=0.7, scale=70)
    for a, z, r in ((-1.2, 0.82, 0.085), (-2.1, 0.8, 0.095), (-0.65, 0.66, 0.15), (-1.55, 0.63, 0.155), (-2.55, 0.66, 0.15), (-1.0, 0.47, 0.2), (-1.95, 0.46, 0.21), (-0.35, 0.47, 0.2)):
        ball(cone, 0.027, (r * math.cos(a), r * math.sin(a) - 0.03, z), o, (0.8, 0.8, 2), n=18)
    for x, y, turn in ((-0.16, -0.14, 0.4), (0.13, -0.17, 1.2), (0.02, -0.22, 2.4)):
        ball(cone, 0.024, (x, y, 0.02), o, (2, 0.85, 0.85), n=18).rotation_euler = (0, 0, turn)


def old_tree(hollow):
    def draw(season):
        o = group()
        trunk = [((0.012 * math.sin(i * 0.5), 0, 0.03 + 0.055 * i), 0.108 - 0.0024 * i + 0.05 * math.exp(-i / 1.6), (1, 0.95, 1)) for i in range(17)]
        roots = [((0.115 * math.cos(a), 0.09 * math.sin(a), 0.014), 0.04, (1.3, 1, 0.7)) for a in (0.2, 1.7, 3.0, 4.2, 5.3)]
        top = [((-0.03, 0, 0.955), 0.04, (0.7, 0.7, 1.6)), ((0.035, 0.01, 0.94), 0.034, (0.7, 0.7, 1.3))]
        clay([*trunk, *roots, *top], dead, o, voxel=0.008)
        for a, b, c, r in (((0.05, 0, 0.62), (0.2, -0.02, 0.73), (0.245, -0.02, 0.86), 0.026), ((-0.05, 0, 0.74), (-0.17, 0, 0.83), (-0.25, 0.01, 0.84), 0.022)):
            clay(limb(a, b, r, r * 0.75, 12) + limb(b, c, r * 0.75, r * 0.35, 12), dead, o, voxel=0.007)
        for x, z, r in ((0.1, 0.3, 0.05), (0.108, 0.23, 0.04), (-0.105, 0.41, 0.038)):  # bracket fungus
            ball(mat("d08a45", 0.6), r, (x, -0.035, z), o, (1, 1, 0.42), n=24)
            ball(mat("f0dcb4", 0.7), r * 0.96, (x, -0.037, z - r * 0.14), o, (1, 1, 0.34), n=24)
        # A wide hollow of its own, where a bough once broke off.
        ball(mat("a08a72", 0.8), 0.07, (-0.022, -0.069, 0.4), o, (0.82, 0.35, 1.25), n=30)
        ball(hole, 0.058, (-0.022, -0.0815, 0.4), o, (0.82, 0.35, 1.25), n=30)
        if season not in BARE:
            for x, y, r in ((-0.1, -0.07, 0.05), (0.09, -0.09, 0.04)):
                ball(moss, r, (x, y, 0.02), o, (1.3, 1, 0.7), n=20)
        if hollow:
            ball(pale, 0.041, (0.03, -0.062, 0.7), o, (1, 0.35, 1.05), n=30)
            ball(hole, 0.031, (0.031, -0.072, 0.7), o, (1, 0.35, 1.05), n=30)
            for i in range(26):  # the chips under it
                a = R.uniform(P * 1.05, P * 1.95)
                far = R.uniform(0.15, 0.25)
                ball(pale, 0.012, (far * math.cos(a), far * math.sin(a), 0.006), o, (1.5, 0.6, 0.35), n=8).rotation_euler = (0, 0, R.random() * 6)

    return draw


def hazel(season):
    o = group()
    q = random.Random(4)
    tips = []
    for i in range(11):
        a, out, tall = i * 2.4, 0.1 + 0.022 * i, 0.72 - 0.03 * i
        tip = (out * 1.6 * math.cos(a), out * 1.1 * math.sin(a), tall)
        tube([(0.03 * math.cos(a), 0.03 * math.sin(a), 0), (out * 0.8 * math.cos(a), out * 0.6 * math.sin(a), tall * 0.55), tip], 0.0125 - 0.0004 * i, twig, o)
        tips.append(Vector(tip))
    nut, cup = mat("b9772e", 0.35, coat=0.6), mat("9db04a" if season != "autumn" else "b9a04a", 0.7)
    if season in ("winter", "spring"):  # catkins on the bare twigs
        for tip in tips:
            for _ in range(3):
                at = tip * q.uniform(0.72, 1)
                tube([tuple(at), (at.x + 0.004, at.y, at.z - 0.035), (at.x, at.y, at.z - 0.075)], 0.0085, mat("cdbb58" if season == "spring" else "a89a52", 0.8), o)
            for _ in range(2):
                at = tip * q.uniform(0.5, 0.9)
                b = q.random() * 6
                tube([tuple(at), (at.x + 0.09 * math.cos(b), at.y + 0.05 * math.sin(b), at.z + 0.1)], 0.005, twig, o, smooth=False)
    else:
        for i, tip in enumerate(tips):
            leafy(o, tuple(tip * 0.94), 0.115, season, i)
        for i in range(12):
            a = -P / 2 + q.uniform(-1.1, 1.1)
            at = Vector((0.24 * math.cos(a), 0.2 * math.sin(a) - 0.02, q.uniform(0.4, 0.68)))
            for k in range(3):
                spot = at + Vector((0.026 * (k - 1), -0.01, 0.012 * (k % 2)))
                ball(nut, 0.0185, tuple(spot), o, (1, 1, 1.1), n=16)
                ball(cup, 0.0195, tuple(spot + Vector((0, 0.003, 0.009))), o, (1.1, 1, 0.7), n=14)
    for x, y in ((-0.11, -0.13), (-0.05, -0.17), (0.03, -0.14), (0.1, -0.16), (0.16, -0.11)):
        ball(nut, 0.0215, (x, y, 0.02), o, (1, 1, 1.05), n=18)


def stump(season):
    """an old one with a way in between its roots"""
    o = group()
    clay([((0, 0, 0.05 + 0.03 * i), 0.13 - 0.004 * i, (1.1, 0.95, 0.8)) for i in range(5)] + [((0.17 * math.cos(a), 0.13 * math.sin(a), 0.02), 0.05, (1.5, 1, 0.7)) for a in (0.1, 1.5, 3.1, 4.0, 5.5)], bark, o, voxel=0.008)
    cyl(pale, 0.118, 0.02, (0, 0, 0.243), o, n=48, bevel=0.006).scale = (1.08, 0.94, 1)
    for k in (0.75, 0.5, 0.27):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.118 * k, minor_radius=0.0026, major_segments=48, location=(0, 0, 0.254))
        ring = bpy.context.object
        ring.scale = (1.08, 0.94, 1)
        ring.data.materials.append(mat("a9804c", 0.7))
        ring.parent = o
    ball(hole, 0.05, (-0.02, -0.125, 0.043), o, (1.05, 0.5, 1.05), n=28)
    if season not in BARE:
        for x, y, z, r in ((0.1, -0.09, 0.06, 0.05), (-0.12, -0.05, 0.15, 0.042), (0.06, 0.02, 0.25, 0.045)):
            ball(moss, r, (x, y, z), o, (1.3, 1, 0.55), n=20)
        for x, y, r in ((0.17, -0.12, 0.026), (0.21, -0.09, 0.019)):  # a pair of mushrooms
            cyl(mat("f1e6cf", 0.7), r * 0.4, r * 1.7, (x, y, r * 0.85), o, n=14)
            ball(mat("a8652f", 0.4, coat=0.5), r, (x, y, r * 1.7), o, (1.15, 1.15, 0.65), n=20)


def pond(lodge):
    def draw(season):
        o = group()
        cold = season in BARE
        shore = 46
        rim = [(1 + 0.07 * math.sin(3 * a + 1) + 0.05 * math.sin(5 * a)) for a in [2 * P * i / shore for i in range(shore)]]
        for i, k in enumerate(rim):  # wet stones and turf round the water
            a = 2 * P * i / shore
            r = R.uniform(0.02, 0.036)
            ball(grey if i % 3 else soil, r, (0.46 * k * math.cos(a), 0.25 * k * math.sin(a), 0.006), o, (1.25, 1, 0.62), n=16)
        water = mat("cfe6f2", 0.12, coat=1, name="clear ice") if cold else mat("2f7f9c", 0.06, coat=1, name="clear water")
        ball(water, 1, (0, 0, 0.004), o, (0.462, 0.25, 0.011), n=64)
        if cold:  # a hole in the ice, where the beaver comes up
            ball(mat("e9f2f8", 0.5, name="clear edge"), 1, (0.13, -0.075, 0.012), o, (0.135, 0.068, 0.009), n=40)
            ball(mat("1d5f7c", 0.05, coat=1, name="clear deep"), 1, (0.13, -0.075, 0.018), o, (0.112, 0.053, 0.008), n=40)
        else:
            for x, y, r in ((-0.22, -0.1, 0.05), (-0.13, -0.15, 0.038), (0.24, 0.02, 0.045), (-0.3, -0.03, 0.036)):
                ball(mat("5f9e3a", 0.4, coat=0.4), r, (x, y, 0.017), o, (1, 0.72, 0.09), n=26)
            if season == "summer":
                flower(o, (-0.2, -0.1, 0.012), 0.022, "ffffff", 9, 0.026)
        reed, head = mat("a5894e" if cold or season == "autumn" else "6a9a40", 0.8), mat("6b3f24", 0.8)
        for i in range(17):
            x, y = -0.42 + 0.013 * i + R.uniform(-0.01, 0.01), 0.1 + R.uniform(-0.03, 0.07)
            tall = R.uniform(0.22, 0.36)
            tube([(x, y, 0), (x + 0.012, y, tall * 0.6), (x + R.uniform(0, 0.05), y, tall)], 0.005, reed, o)
            if i % 4 == 1:
                cyl(head, 0.0135, 0.07, (x + 0.022, y - 0.004, tall * 0.93), o, n=14, bevel=0.006)
        if lodge:
            clay([((0.2, 0.11, 0.04), 0.13, (1.35, 0.85, 0.95)), ((0.2, 0.11, 0.13), 0.075, (1.1, 0.9, 1))], soil, o, voxel=0.008)
            for i in range(74):
                a, k = R.random() * 2 * P, R.random() ** 0.6
                x, y, z = 0.2 + 0.185 * k * math.cos(a), 0.1 + 0.11 * k * math.sin(a) - 0.01, 0.2 * (1 - k * k) + 0.02
                lie = a + R.uniform(-0.7, 0.7)
                long = R.uniform(0.05, 0.1)
                one = (pale, twig, dead)[i % 3]
                tube([(x - long * math.cos(lie), y - long * 0.6 * math.sin(lie), z + 0.045), (x + long * math.cos(lie), y + long * 0.6 * math.sin(lie), max(0.012, z - 0.03))], 0.0085, one, o, smooth=False)

    return draw


def aspens(season):
    o = group()
    stem = mat("b8bda2", 0.7, bump=0.4, scale=30)
    for i, (x, y, tall, r) in enumerate(((-0.17, 0.05, 0.62, 0.02), (0.02, 0.09, 0.78, 0.024), (0.19, 0.03, 0.66, 0.021), (-0.05, -0.06, 0.46, 0.015), (0.13, -0.09, 0.4, 0.014))):
        g = group((x, y, 0), (0, 0, i), 1, o)
        cyl(stem, r, tall, (0, 0, tall / 2), g, n=16, r2=r * 0.5)
        for z in (0.2, 0.36, 0.55):
            ball(mat("4a4a42", 0.8), r * 0.55, (0, -r * 0.8, tall * z), g, (1.5, 0.5, 0.6), n=10)
        if season in BARE:
            bare_top(g, 0.8, i, stem, 0.0085, tall)
        else:
            for k, (dx, dz, s) in enumerate(((0, 0.0, 0.125), (-0.07, -0.1, 0.09), (0.075, -0.08, 0.095))):
                leafy(g, (dx, 0, tall + dz), s * tall / 0.62, season, i * 3 + k)
    for x, y in ((-0.22, -0.1), (0.24, -0.09), (0.02, -0.14)):  # willow shoots
        for k in range(5):
            tip = (x + 0.05 * (k - 2), y - 0.01, 0.2 + 0.03 * (k % 3))
            tube([(x, y, 0), (x + 0.02 * (k - 2), y, 0.1), tip], 0.0045, mat("a4602f", 0.6), o)
            if season == "spring":
                ball(mat("ece9dc", 0.9), 0.012, tip, o, (0.8, 0.8, 1.4), n=12)


def birches(season):
    """two young birches; their catkins hang all winter"""
    o = group()
    white = mat("f0ebdf", 0.65, bump=0.3, scale=30)
    q = random.Random(6)
    for i, (x, y, tall, r) in enumerate(((-0.08, 0.03, 0.84, 0.026), (0.13, -0.02, 0.66, 0.021))):
        g = group((x, y, 0), (0, 0, i * 2), 1, o)
        cyl(white, r, tall, (0, 0, tall / 2), g, n=18, r2=r * 0.45)
        for k in range(7):
            a = -P / 2 - i * 2 + q.uniform(-0.8, 0.8)
            ball(mat("33312e", 0.8), r * 0.6, (r * 0.62 * math.cos(a), r * 0.62 * math.sin(a), tall * (0.08 + 0.11 * k)), g, (1.1, 1.1, 0.35), n=10)
        if season in BARE or season == "spring":
            bare_top(g, 0.8, i + 5, mat("7a5a4c", 0.8), 0.0085, tall)
        if season != "winter":
            for k, (dx, dz, s) in enumerate(((0, 0.0, 0.13), (-0.08, -0.13, 0.095), (0.08, -0.1, 0.1))):
                leafy(g, (dx, 0, tall + dz), s * tall / 0.8 * (0.7 if season == "spring" else 1), season, i * 3 + k)
        for _ in range(16 if season in ("winter", "spring") else 0):
            a, k = q.random() * 6, q.uniform(0.66, 1.2)
            far = 0.15 * tall * (1.5 - 0.6 * k) * q.uniform(0.6, 1)
            at = (far * math.cos(a), far * math.sin(a) - 0.05, tall * k)
            tube([at, (at[0] + 0.003, at[1], at[2] - 0.03), (at[0], at[1], at[2] - 0.062)], 0.0082, mat("b98a3e" if season == "winter" else "c9b04a", 0.8), g)


def berries(season):
    o = group()
    q = random.Random(3)
    green = {"winter": "7a8f4a", "spring": "8dbb4a", "summer": "4f8a3a", "autumn": "b5472c"}[season]
    for i in range(64):
        a, k = i * 2.4, math.sqrt(i / 64)
        x, y = 0.25 * k * math.cos(a), 0.15 * k * math.sin(a)
        tall = 0.19 * (1.15 - 0.5 * k) * q.uniform(0.8, 1.1)
        tip = (x * 1.25, y * 1.25, tall)
        tube([(x, y, 0), (x * 1.1, y * 1.1, tall * 0.6), tip], 0.0042, mat("7f9a45", 0.8), o)
        if season in BARE:
            tube([(x * 1.1, y * 1.1, tall * 0.6), (x * 1.1 + 0.035 * (q.random() - 0.5), y, tall * 0.95)], 0.0035, mat("7f9a45", 0.8), o, smooth=False)
            continue
        for _ in range(5):
            at = [t + q.uniform(-0.034, 0.034) for t in tip]
            one = ball(mat(green, 0.55), 0.021, (at[0], at[1], max(0.02, at[2])), o, (1, 0.65, 0.2), n=10)
            one.rotation_euler = (q.uniform(-0.7, 0.7), q.uniform(-0.7, 0.7), q.random() * 6)
        if season == "summer" and i % 2:
            at = (tip[0] * 1.02, tip[1] * 1.02 - 0.03, tall * q.uniform(0.6, 1.02))
            ball(mat("2f3f86", 0.4, coat=0.4), 0.0185, at, o, n=16)


def meadow(season):
    o = group()
    q = random.Random(8)
    stalk = mat({"winter": "b79f6c", "autumn": "b3a046"}.get(season, "6ea53a"), 0.8)
    for i in range(120):
        a, k = i * 2.4, math.sqrt(i / 120)
        x, y, tall = 0.29 * k * math.cos(a), 0.17 * k * math.sin(a), q.uniform(0.09, 0.2)
        tube([(x, y, 0), (x + q.uniform(-0.02, 0.02), y, tall * 0.6), (x + q.uniform(-0.06, 0.06), y, tall)], 0.0032, stalk, o)
    if season in BARE or season == "autumn":
        for i in range(16):
            x, y, tall = q.uniform(-0.25, 0.25), q.uniform(-0.13, 0.12), q.uniform(0.18, 0.28)
            tube([(x, y, 0), (x + 0.01, y, tall)], 0.0042, stalk, o, smooth=False)
            ball(mat("8a6a42", 0.9), 0.0155, (x + 0.01, y, tall), o, (1, 1, 1.1), n=12)
        return
    kinds = (("ffffff", 10, 0.026), ("5b7fd0", 7, 0.021), ("d9529a", 9, 0.021), ("f2c53a", 8, 0.021))
    for i in range(30):
        colour, petals, r = kinds[i % 4]
        flower(o, (q.uniform(-0.26, 0.26), q.uniform(-0.15, 0.13), 0), q.uniform(0.13, 0.25), colour, petals, r, "f0b429" if colour != "f2c53a" else "e0982a")


def mound(season):
    o = group()
    sand = mat("d9b578", 0.95, bump=0.6, scale=50)
    clay([((0, 0.04, 0.04), 0.2, (1.45, 0.85, 0.95)), ((0.12, 0.05, 0.05), 0.13, (1.2, 0.9, 0.9)), ((-0.19, 0.03, 0.02), 0.11, (1.2, 0.9, 0.8))], soil, o, voxel=0.01)
    clay([((0.01, -0.125, 0.035), 0.085, (1.7, 1, 0.42)), ((0.03, -0.185, 0.012), 0.075, (1.7, 0.8, 0.24))], sand, o, voxel=0.007)
    ball(sand, 0.088, (0, -0.108, 0.093), o, (1.15, 0.5, 0.95), n=36)
    ball(hole, 0.073, (0, -0.13, 0.09), o, (1.15, 0.5, 0.95), n=36)
    for x, z, bend in ((-0.05, 0.165, -0.02), (0.02, 0.178, 0.015), (0.065, 0.16, 0.03)):
        tube([(x, -0.115, z), (x + bend, -0.155, z - 0.03), (x + bend * 1.6, -0.16, z - 0.07)], 0.0052, twig, o)
    blade = mat({"winter": "b79f6c", "autumn": "a3a045", "spring": "93bb52"}.get(season, "6ea53a"), 0.8)
    for _ in range(40 if season in BARE else 190):
        a, k = R.random() * 2 * P, math.sqrt(R.random())
        x, y = 0.25 * k * math.cos(a), 0.04 + 0.13 * k * math.sin(a)
        z = 0.225 * math.sqrt(max(0, 1 - k * k)) * 0.97
        if y < -0.03 and abs(x) < 0.12:
            continue
        tube([(x, y, z - 0.01), (x + R.uniform(-0.03, 0.03), y - 0.01, z + R.uniform(0.03, 0.065))], 0.0034, blade, o, smooth=False)


def stones(season):
    o = group()
    for i, (x, y, r) in enumerate(((-0.12, 0.03, 0.14), (0.12, 0.06, 0.17), (0.02, -0.1, 0.095), (0.24, -0.06, 0.07))):
        one = ball(grey, 1, (x, y, r * 0.55), o, (r * 1.15, r * 0.9, r * 0.85), n=48)
        for v in one.data.vertices:
            v.co *= 1 + 0.16 * noise.noise(v.co * 5 + Vector((i * 4, 0, 0)))
        cap = ball(moss, 1, (x, y + 0.008, r * 0.72), o, (r * 1.06, r * 0.84, r * 0.76), n=40)
        for v in cap.data.vertices:
            v.co *= 1 + 0.2 * noise.noise(v.co * 7 + Vector((i * 4, 1, 0)))
    if season not in BARE:
        for x, y in ((-0.25, -0.05), (0.13, -0.16), (-0.08, -0.15)):  # ferns
            for k in range(6):
                a = -0.4 + k * 0.78
                tube([(x, y, 0), (x + 0.05 * math.cos(a), y, 0.09), (x + 0.12 * math.cos(a), y - 0.02, 0.1)], 0.007, mat(LEAF[season][k % 3], 0.7), o)


def windthrow(season):
    """a spruce the wind has laid down, with its roots in the air and a dry den behind them"""
    o = group(rot=(0, 0, 0.12))
    clay(limb((-0.1, 0.02, 0.15), (0.46, 0.05, 0.085), 0.075, 0.045, 26), bark, o, voxel=0.008)
    clay([((-0.17, 0.02, 0.19), 0.17, (0.42, 0.95, 1.12)), ((-0.19, -0.03, 0.09), 0.12, (0.5, 1, 0.9))], soil, o, voxel=0.009)
    q = random.Random(2)
    for i in range(24):
        a = i * 0.27 - 0.6
        far = q.uniform(0.17, 0.25)
        tip = (-0.2 + q.uniform(-0.07, 0.02), 0.02 + 0.8 * far * math.cos(a), max(0.02, 0.2 + far * math.sin(a)))
        tube([(-0.17, 0.02, 0.2), (-0.19, 0.02 + 0.4 * far * math.cos(a), 0.2 + 0.55 * far * math.sin(a)), tip], q.uniform(0.007, 0.0145), twig, o)
    ball(hole, 0.085, (-0.02, -0.075, 0.055), o, (1.25, 0.55, 0.9), n=30)
    needles = mat("7a5a34" if season in BARE else "3a7a4c", 0.8)
    for i in range(8):
        x = 0.08 + 0.048 * i
        for s in (-1, 1):
            tube([(x, 0.03, 0.12), (x + 0.03, 0.03 + s * 0.07, 0.17), (x + 0.07, 0.03 + s * 0.13, 0.13 + 0.05 * (i % 2))], 0.0075, twig, o)
            for k in range(4):
                ball(needles, 0.024, (x + 0.02 * k, 0.03 + s * (0.045 + 0.028 * k), 0.165 - 0.004 * k), o, (1.4, 0.8, 0.6), n=10)
    if season not in BARE:
        for x, r in ((0.0, 0.05), (0.16, 0.04), (0.33, 0.035)):
            ball(moss, r, (x, 0.0, 0.2 - 0.12 * x), o, (1.5, 0.9, 0.5), n=20)


def leaf_pile(_season):
    heap()


THINGS = {
    "spruce": spruce_with_cones,
    "oldtree": old_tree(False),
    "oldtree-hollow": old_tree(True),
    "hazel": hazel,
    "stump": stump,
    "leaves": leaf_pile,
    "pond": pond(False),
    "pond-lodge": pond(True),
    "aspens": aspens,
    "birches": birches,
    "berries": berries,
    "meadow": meadow,
    "mound": mound,
    "stones": stones,
    "windthrow": windthrow,
}
# Width and height of a picture in units, and how high the camera looks.
TALL, WIDE, LOW = (380, 380, 0.52), (420, 300, 0.24), (320, 240, 0.13)
SIZES = {"spruce": TALL, "oldtree": TALL, "hazel": TALL, "aspens": TALL, "birches": TALL, "pond": WIDE, "windthrow": WIDE}

if __name__ == "__main__":
    OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
    OUT = os.path.abspath(OUT)
    for name in PIECES or ["clearing", *THINGS]:
        what, _, season = name.rpartition("-")
        one, seasons = (what, [season]) if season in SEASONS else (name, SEASONS)
        for season in seasons:
            for o in list(bpy.data.objects):
                bpy.data.objects.remove(o)
            R.seed(9)
            scale = float(SCALE)
            if one == "clearing":
                clearing(season)
                (w, h), up = CLEARING, None
                scale *= 0.6
            else:
                THINGS[one](season)
                w, h, up = SIZES.get(one.split("-")[0], LOW)
                flat_camera(w, h, PER_UNIT, PITCH, (0, 0, up))
                catch_shadows()
            sky()
            # A colder, lower light on the snow, a warmer one in autumn.
            sun = next(x for x in bpy.data.objects if x.type == "LIGHT").data
            sun.energy, sun.color = {"winter": (3.4, (1, 0.86, 0.7)), "autumn": (4.4, (1, 0.74, 0.46))}.get(season, (4.6, (1, 0.8, 0.56)))
            if season in BARE:
                snow()
            if one == "clearing":
                haze(8.2, 17, 0.62)
            cycles(int(SAMPLES), round(w * scale), round(h * scale))
            sc.view_settings.exposure = 0.42
            sc.render.film_transparent = one != "clearing"
            shoot(os.path.join(OUT, f"{one}-{season}.png"))
            clear_air()
            thaw()
            if up is not None:
                with open(os.path.join(OUT, f"{one}-{season}.json"), "w") as marks:
                    json.dump({"ground": up * PER_UNIT * math.cos(math.radians(PITCH))}, marks)
            print("drawn", one, season, flush=True)
