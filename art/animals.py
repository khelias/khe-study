"""The animals and the things that games share, in the squirrel's clay.
Seen by a camera without perspective, so each fits anywhere on the meadow or by the river.
Blender -b --python art/animals.py -- OUT_DIR SAMPLES SCALE PIECE...
SCALE is the pixels per unit, 230 units to a Blender unit as under the oak (art/README.md)."""

import json
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import alive  # noqa: E402
from scenery import bark, black, catch_shadows, clay, crown, feather, flat_camera, fur, group, limb, pale, sky, wood  # noqa: E402
from kit import ball, box, cut, cyl, cycles, glow, link, mat, sc, tube  # noqa: E402

PER_UNIT, PITCH, P = 230, 15, math.pi
R = random.Random(4)
smooth = lambda c, rough=0.45: mat(c, rough, coat=0.4)  # noqa: E731
pink = mat("f2a07a", 0.8)


def eye(o, at, r=0.0135, out=(0, -1)):
    """a black eye with its light; `out` is the way it faces, in x and y"""
    ball(black, r, at, o, (0.95 - 0.35 * abs(out[0]), 0.6 + 0.35 * abs(out[0]), 1.18))
    glint = (at[0] + out[0] * r * 0.62 - r * 0.28 * abs(out[1]), at[1] + out[1] * r * 0.62, at[2] + r * 0.45)
    ball(glow("ffffff", 2), r * 0.32, glint, o, n=12)


def lying_eye(o, at, r):
    """a black eye on the round of the head, broad and thin and turned outwards with it, so that the far one does not
    stand out of the head from the side"""
    x, y, z = at
    s = math.copysign(1, x)
    at, turn = Vector((x + s * 0.0015, y + 0.0035, z)), Vector((s * 0.46, -1, 0.16)).to_track_quat("-Y", "Z")
    r *= 1.04
    ball(black, r, tuple(at), o, (0.98, 0.42, 1.2)).rotation_euler = turn.to_euler()
    ball(glow("ffffff", 2), r * 0.3, tuple(at + turn @ Vector((-r * 0.3, -r * 0.36, r * 0.46))), o, (1, 0.5, 1), n=12)


def face(o, z=0.214, half=0.034, y=-0.0785, r=0.0135, cheeks=True):
    for s in (-1, 1):
        lying_eye(o, (s * half, y, z), r)
        if cheeks:
            ball(pink, 0.013, (s * (half + 0.024), y + 0.0125, z - 0.026), o, (0.9, 0.45, 0.6))


def sitting(turn=-0.22, size=0.86):
    return group(rot=(0, 0, turn), size=size)


def body(o, coat, belly, more=(), wide=1.0, head=0.072, arms=True):
    """the squirrel's own build: a sitting pear, a big head, small paws"""
    parts = [
        ((0, 0, 0.075), 0.062, (1.05 * wide, 0.95 * wide, 1.15)),
        ((0, -0.004, 0.125), 0.048, (wide, 0.95 * wide, 1)),
        ((0, -0.014, 0.205), head, (1.12, 1, 0.94)),
        ((-0.040 * wide, -0.045, 0.018), 0.027, (0.9, 1.6, 0.6)),
        ((0.040 * wide, -0.045, 0.018), 0.027, (0.9, 1.6, 0.6)),
    ]
    if arms:
        for s in (-1, 1):
            parts += limb((s * 0.046 * wide, -0.01, 0.135), (s * 0.034, -0.068, 0.108), 0.017, 0.0145)
    clay([*parts, *more], coat, o)
    if belly:
        clay([((0, -0.040 * wide, 0.083), 0.043 * wide, (0.88, 0.55, 1.25))], belly, o)


def rabbit(coat="cfc3b4", tips=None):
    o, coat, light = sitting(), fur(coat), mat("fbf3e6", 0.8)
    ears = []
    for s in (-1, 1):
        if tips:
            ball(tips, 0.0175, (s * 0.0515, 0.0125, 0.383), o, (0.95, 0.95, 1.3), n=18)
        ears += limb((s * 0.028, 0, 0.262), (s * 0.052, 0.012, 0.385), 0.021, 0.015, 9)
        pinna = ball(mat("f0b3a0", 0.8), 0.05, (s * 0.043, -0.0145, 0.33), o, (0.24, 0.1, 0.9))
        pinna.rotation_euler = (0.08, s * 0.19, 0)
    body(o, coat, light, [*ears, ((0, -0.066, 0.188), 0.032, (1.15, 0.9, 0.8))])
    clay([((0.05, 0.062, 0.06), 0.033, (1, 1, 1))], light, o)
    clay([((-0.012, -0.083, 0.18), 0.018, (1, 0.8, 0.8)), ((0.012, -0.083, 0.18), 0.018, (1, 0.8, 0.8))], light, o)
    face(o)
    ball(mat("d9706a", 0.4, coat=0.6), 0.0085, (0, -0.1, 0.193), o, (1.2, 0.8, 0.8))


def hare():
    """the mountain hare in its winter coat, white but for the tips of its ears"""
    rabbit("f4f3f0", mat("1f1b1a", 0.8))


def hare_in_summer():
    """brown, with the same dark tips"""
    rabbit("a07a55", mat("1f1b1a", 0.8))


def mouse():
    o, coat, light = sitting(size=0.74), fur("8f95a3"), mat("f3efe8", 0.8)
    ears = []
    for s in (-1, 1):
        ears.append(((s * 0.07, 0.008, 0.268), 0.045, (1, 0.35, 1)))
        ball(mat("f0b3a0", 0.8), 0.034, (s * 0.07, -0.006, 0.268), o, (1, 0.25, 1))
    body(o, coat, light, [*ears, ((0, -0.07, 0.19), 0.034, (0.95, 1.1, 0.8)), ((0, -0.095, 0.187), 0.02, (1, 1.1, 0.8))])
    face(o)
    ball(mat("d9706a", 0.4, coat=0.6), 0.0105, (0, -0.118, 0.192), o)
    tail = [(0.05, 0.04, 0.025), (0.11, 0.05, 0.02), (0.16, 0.035, 0.045), (0.175, 0.03, 0.1), (0.155, 0.03, 0.14)]
    tube(tail, 0.0075, mat("d99a8c", 0.7), o)


def bear():
    o, coat, light = sitting(size=1.16), fur("7a4a2c"), mat("d9aa74", 0.8)
    ears = [((s * 0.062, 0.004, 0.268), 0.027, (1, 0.6, 1)) for s in (-1, 1)]
    for s in (-1, 1):
        ball(light, 0.017, (s * 0.062, -0.0075, 0.268), o, (1, 0.45, 1))
    body(o, coat, light, ears, wide=1.24, head=0.078)
    clay([((0, -0.077, 0.183), 0.031, (1.2, 0.85, 0.85))], light, o)
    face(o, half=0.036, y=-0.084)
    ball(mat("2a1710", 0.3, coat=0.8), 0.013, (0, -0.104, 0.196), o, (1.3, 0.8, 0.85))


def fox():
    o, coat, light, dark = sitting(size=0.98), fur("d9561e"), mat("fff4e2", 0.8), mat("3a2018", 0.75)
    ears = []
    for s in (-1, 1):
        ears += limb((s * 0.046, -0.002, 0.25), (s * 0.068, 0.002, 0.318), 0.032, 0.009, 7)
        ball(dark, 0.0125, (s * 0.0685, 0.002, 0.318), o, (0.9, 0.8, 1.4))
        inner = ball(mat("f7d2b4", 0.8), 0.02, (s * 0.0555, -0.0172, 0.274), o, (0.6, 0.24, 1.3))
        inner.rotation_euler = (0.1, s * 0.3, 0)
    body(o, coat, light, [*ears, *limb((0, -0.06, 0.196), (0, -0.112, 0.184), 0.032, 0.014)])
    clay([((s * 0.034, -0.063, 0.178), 0.026, (1.1, 0.8, 0.8)) for s in (-1, 1)] + limb((0, -0.075, 0.176), (0, -0.108, 0.176), 0.02, 0.011), light, o)
    face(o, z=0.22, cheeks=False)
    ball(mat("2a1710", 0.3, coat=0.8), 0.0105, (0, -0.126, 0.188), o, (1.2, 0.9, 0.9))
    brush = [((0.055 + 0.026 * i, 0.05 - 0.006 * i, 0.04 + 0.0125 * i + 0.002 * i * i), r, (1, 0.9, 1)) for i, r in enumerate((0.026, 0.036, 0.043, 0.046, 0.043))]
    clay(brush, coat, o)
    clay([((0.185, 0.02, 0.137), 0.034, (1, 0.9, 1)), ((0.202, 0.018, 0.165), 0.02, (1, 0.9, 1.1))], light, o)
    for s in (-1, 1):
        ball(dark, 0.0165, (s * 0.034, -0.071, 0.106), o, (0.95, 0.95, 0.9))


def hedgehog():
    o, light = sitting(turn=-0.45, size=0.9), mat("e9c79c", 0.8, bump=0.3, scale=120)
    middle, reach = Vector((0, 0.035, 0.1)), Vector((0.118, 0.115, 0.108))
    clay(
        [((0, -0.01, 0.085), 0.082, (1.05, 1, 0.98)), *limb((0, -0.07, 0.092), (0, -0.142, 0.078), 0.05, 0.014)]
        + [((s * 0.05, -0.06, 0.016), 0.024, (0.9, 1.5, 0.65)) for s in (-1, 1)]
        + [((s * 0.066, -0.05, 0.125), 0.018, (1, 0.6, 1)) for s in (-1, 1)],
        light,
        o,
    )
    quills = [mat(c, 0.7) for c in ("5a3a26", "6e4a30", "8a623e")]
    ball(quills[0], 1, tuple(middle), o, tuple(reach * 0.86), n=36)
    for i in range(620):
        z = 1 - 2 * (i + 0.5) / 620
        a = i * 2.39996
        way = Vector((math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z))
        # A rim round the face, and nothing where it sits.
        if way.y < -0.5 + 0.25 * way.z or way.z < -0.7:
            continue
        lie = (way + Vector((0, 0.45, 0.1)) + Vector([R.uniform(-0.13, 0.13) for _ in range(3)])).normalized()
        at = middle + Vector([a * b * 0.95 for a, b in zip(way, reach)])
        turn = lie.to_track_quat("Z", "Y").to_euler()
        cyl(quills[i % 3], 0.0075, 0.052, tuple(at), o, tuple(turn), r2=0.0008, n=6)
    for s in (-1, 1):
        eye(o, (s * 0.034, -0.0935, 0.112), 0.0125)
        ball(pink, 0.012, (s * 0.05, -0.08, 0.084), o, (0.9, 0.45, 0.6))
    ball(mat("2a1710", 0.3, coat=0.8), 0.0145, (0, -0.156, 0.081), o)


def frog():
    o, coat, light = sitting(turn=-0.3, size=0.92), smooth("5f9e3a", 0.5), mat("dfe7a4", 0.7)
    parts = [((0, 0, 0.066), 0.07, (1.12, 1.05, 0.9)), ((0, -0.024, 0.128), 0.066, (1.35, 1, 0.76))]
    for s in (-1, 1):
        parts.append(((s * 0.046, -0.032, 0.183), 0.0275, (1, 1, 1)))
        parts += limb((s * 0.074, 0.01, 0.052), (s * 0.108, -0.03, 0.066), 0.034, 0.024)
        parts += limb((s * 0.108, -0.03, 0.06), (s * 0.1, -0.05, 0.014), 0.022, 0.013)
        parts += limb((s * 0.046, -0.06, 0.07), (s * 0.05, -0.088, 0.012), 0.016, 0.012)
        for k in (-1, 0, 1):
            parts.append(((s * 0.1 + k * 0.015, -0.076, 0.0075), 0.0095, (1, 1.5, 0.7)))
    clay(parts, coat, o)
    clay([((0, -0.05, 0.066), 0.049, (1.1, 0.72, 1.05)), ((0, -0.07, 0.106), 0.036, (1.7, 0.6, 0.5))], light, o)
    for s in (-1, 1):
        ball(mat("f6e27a", 0.3, coat=0.8), 0.0205, (s * 0.046, -0.046, 0.187), o, (1, 0.7, 1))
        eye(o, (s * 0.046, -0.0585, 0.187), 0.0125)
        ball(pink, 0.012, (s * 0.074, -0.066, 0.132), o, (0.9, 0.45, 0.6))
    smile = [(x, -0.0915 + 5.5 * x * x, 0.117 + 3.4 * x * x) for x in [i * 0.0115 for i in range(-5, 6)]]
    tube(smile, 0.0028, mat("33591f", 0.6), o)


def owl():
    o, coat, light = sitting(turn=-0.2, size=0.96), fur("8a5f3c"), mat("f0d9b0", 0.8)
    parts = [((0, 0, 0.1), 0.084, (1, 0.92, 1.18)), ((0, -0.006, 0.198), 0.078, (1.12, 0.94, 0.86))]
    for s in (-1, 1):
        parts += limb((s * 0.052, -0.012, 0.245), (s * 0.08, -0.012, 0.292), 0.021, 0.005, 6)
    clay(parts, coat, o)
    clay([((0, -0.042, 0.09), 0.056, (0.98, 0.7, 1.25))], light, o)
    for row, z in enumerate((0.118, 0.092, 0.066)):
        for x in ((-0.024, 0, 0.024) if row % 2 else (-0.036, -0.012, 0.012, 0.036)):
            ball(mat("b98a58", 0.8), 0.0065, (x, -0.0815 + 6 * x * x + 0.05 * abs(z - 0.09), z), o, (1.2, 0.5, 0.8), n=12)
    for s in (-1, 1):
        clay([((s * 0.082, 0.004, 0.105), 0.05, (0.42, 0.85, 1.3)), ((s * 0.084, 0.018, 0.055), 0.028, (0.42, 0.9, 1.3))], fur("6d4629"), o)
        disc = ball(light, 0.0425, (s * 0.0385, -0.066, 0.205), o, (1, 0.36, 1))
        disc.rotation_euler = (0, 0, s * 0.3)
        ball(mat("f5b52a", 0.25, coat=0.9), 0.0265, (s * 0.0385, -0.0775, 0.205), o, (1, 0.35, 1))
        eye(o, (s * 0.0375, -0.0855, 0.205), 0.0165)
        for k in (-1, 0, 1):
            ball(mat("e9a12c", 0.5), 0.0095, (s * 0.032 + k * 0.014, -0.075, 0.008), o, (0.8, 1.7, 0.8), n=14)
    beak = cyl(mat("e9a12c", 0.4, coat=0.5), 0.0125, 0.034, (0, -0.094, 0.183), o, (0.55 + P, 0, 0), r2=0.001, n=20)
    beak.scale = (0.85, 1, 1)


def duck():
    o = group(rot=(0, 0, -0.28), size=0.98)
    grey, white, green = fur("cfc8bb"), mat("fbf6ea", 0.75), smooth("1f7a4c", 0.4)
    clay(
        [((0.03, 0, 0.066), 0.07, (1.5, 0.95, 0.86)), ((-0.05, 0, 0.078), 0.055, (1, 0.95, 1)), *limb((0.11, 0, 0.09), (0.168, 0, 0.13), 0.034, 0.008)],
        grey,
        o,
    )
    clay([((-0.066, 0, 0.07), 0.05, (0.95, 1, 0.95)), *limb((-0.07, 0, 0.08), (-0.082, 0, 0.142), 0.044, 0.034)], mat("8a5432", 0.75), o)
    ball(white, 0.0365, (-0.0835, 0, 0.149), o, (1, 1, 0.36))
    clay([((-0.088, 0, 0.196), 0.05, (1.05, 0.95, 0.98)), *limb((-0.084, 0, 0.158), (-0.087, 0, 0.19), 0.033, 0.036)], green, o)
    bill = mat("f0b02e", 0.45, coat=0.5)
    clay([((-0.142, 0, 0.187), 0.022, (1.1, 1.05, 0.5)), ((-0.166, 0, 0.183), 0.02, (1, 1.15, 0.38))], bill, o)
    for s in (-1, 1):
        eye(o, (-0.107, s * 0.041, 0.212), 0.0125, out=(0, s))
        ball(pink, 0.011, (-0.116, s * 0.037, 0.184), o, (0.7, 0.5, 0.6))
        clay([((0.03, s * 0.062, 0.084), 0.044, (1.35, 0.3, 0.78)), ((0.085, s * 0.056, 0.1), 0.026, (1.7, 0.3, 0.66))], fur("a99f90"), o)
        ball(smooth("2f63b8"), 0.02, (0.072, s * 0.0725, 0.088), o, (1.25, 0.2, 0.55))


def snail():
    o = group(rot=(0, 0, -0.2), size=0.96)
    skin, shell, dark = smooth("e2b27a", 0.5), mat("a8602f", 0.4, coat=0.5), mat("6d3a1c", 0.5)
    parts = limb((-0.095, 0, 0.024), (0.15, 0, 0.012), 0.03, 0.012, 12) + limb((-0.09, 0, 0.028), (-0.118, 0, 0.118), 0.03, 0.035)
    for s in (-1, 1):
        parts += limb((-0.122, s * 0.018, 0.14), (-0.14, s * 0.026, 0.198), 0.0095, 0.0075, 7)
    clay(parts, skin, o)
    ball(shell, 0.092, (0.038, 0, 0.115), o, (1, 0.62, 1), n=48)
    turns = []
    for i in range(90):
        a, r = i * 0.17, 0.083 * (1 - i / 98)
        turns.append((0.038 + r * math.cos(a), -0.0585 * math.sqrt(max(0.0, 1 - (r / 0.0935) ** 2)) - 0.002, 0.115 + r * math.sin(a)))
    tube(turns, 0.0062, dark, o)
    for s in (-1, 1):
        ball(mat("fffaf0", 0.4), 0.0165, (-0.141, s * 0.0265, 0.207), o)
        eye(o, (-0.146, s * 0.0265 - 0.0105, 0.208), 0.0105)
    ball(pink, 0.0125, (-0.124, -0.0345, 0.108), o, (0.7, 0.4, 0.6))
    tube([(-0.147, -0.022, 0.108), (-0.139, -0.029, 0.1), (-0.127, -0.0345, 0.1015)], 0.0026, dark, o, smooth=False)


def rooster():
    o = group(rot=(0, 0, -0.3), size=0.94)
    coat, gold, red = fur("b8562a"), fur("e9a63c"), mat("d2322a", 0.5, coat=0.4)
    leg = mat("e9a12c", 0.6)
    for s in (-1, 1):
        tube([(0.01, s * 0.03, 0.08), (0.006, s * 0.03, 0.01)], 0.0075, leg, o, smooth=False)
        for a in (-0.5, 0, 0.5):
            tube([(0.006, s * 0.03, 0.008), (-0.042 * math.cos(a), s * 0.03 + 0.035 * math.sin(a), 0.005)], 0.0055, leg, o, smooth=False)
    clay([((0.01, 0, 0.12), 0.066, (1.25, 0.92, 0.95)), ((-0.045, 0, 0.14), 0.05, (1, 0.95, 1.1))], coat, o)
    clay([*limb((-0.052, 0, 0.142), (-0.07, 0, 0.222), 0.052, 0.037), ((-0.076, 0, 0.248), 0.043, (1.02, 0.95, 1))], gold, o)
    for i, (x, h) in enumerate(((-0.105, 0.021), (-0.082, 0.028), (-0.057, 0.024))):
        ball(red, h, (x, 0, 0.292 + 0.004 * (i == 1)), o, (0.62, 0.4, 1), n=20)
    ball(red, 0.018, (-0.107, 0, 0.206), o, (0.6, 0.6, 1.3), n=20)
    cyl(mat("f0c04a", 0.4, coat=0.5), 0.0145, 0.042, (-0.134, 0, 0.244), o, (0, -P / 2 - 0.1, 0), r2=0.001, n=20)
    for s in (-1, 1):
        eye(o, (-0.092, s * 0.0375, 0.257), 0.0115, out=(0, s))
        clay([((0.02, s * 0.06, 0.128), 0.041, (1.3, 0.3, 0.85)), ((0.064, s * 0.056, 0.115), 0.024, (1.5, 0.3, 0.8))], fur("8f3d1e"), o)
    for i in range(7):
        a = 0.35 + i * 0.2
        far = 0.145 - 0.006 * abs(i - 3)
        root, tip = Vector((0.075, 0.004 * (i - 3), 0.14)), Vector((0.075 + far * math.cos(a), 0.012 * (i - 3), 0.14 + far * math.sin(a)))
        middle = root.lerp(tip, 0.55) + Vector((-0.012, 0, 0.034))
        curl = tip + Vector((0.026, 0, -0.03))
        tube([tuple(root), tuple(middle), tuple(tip), tuple(curl)], 0.0125, smooth(("1f6b52", "2a4f7a", "1c5a3c")[i % 3], 0.35), o)


def bat():
    o, coat, skin = group((0, 0, 0.13), (0, 0, -0.12), 0.94), fur("5b4a6b"), mat("7f6a92", 0.6)
    parts = [((0, 0, 0), 0.05, (1, 0.9, 1.15)), ((0, -0.014, 0.066), 0.054, (1.1, 1, 0.94))]
    for s in (-1, 1):
        parts += limb((s * 0.032, 0, 0.1), (s * 0.05, 0.004, 0.155), 0.021, 0.006, 6)
        ball(mat("e3a5a8", 0.8), 0.0155, (s * 0.0405, -0.0165, 0.119), o, (0.62, 0.3, 1.25))
        bones = [(0.036, 0.024), (0.1, 0.085), (0.205, 0.088), (0.196, 0.012), (0.155, 0.022), (0.137, -0.03), (0.098, -0.008), (0.078, -0.05), (0.036, -0.028)]
        cut([(s * x, z) for x, z in (bones if s > 0 else bones[::-1])], 0.012, skin, o, th=0.008, bevel=0.003)
        for a, b in (((0.036, 0.024), (0.1, 0.087)), ((0.1, 0.087), (0.205, 0.09)), ((0.1, 0.087), (0.14, -0.028)), ((0.1, 0.087), (0.08, -0.048))):
            tube([(s * a[0], 0.006, a[1]), (s * b[0], 0.006, b[1])], 0.0055, coat, o, smooth=False)
        ball(coat, 0.0115, (s * 0.018, -0.02, -0.058), o)
    clay(parts, coat, o)
    clay([((0, -0.036, -0.004), 0.032, (0.95, 0.5, 1.15))], mat("b7a5c4", 0.8), o)
    for s in (-1, 1):
        eye(o, (s * 0.024, -0.0645, 0.074), 0.0125)
        ball(pink, 0.0105, (s * 0.04, -0.054, 0.052), o, (0.9, 0.45, 0.6))
        cyl(mat("ffffff", 0.3), 0.0042, 0.014, (s * 0.0105, -0.0665, 0.039), o, (P, 0, 0), r2=0.0004, n=10)
    ball(mat("33263d", 0.4), 0.0075, (0, -0.0695, 0.0605), o, (1.2, 0.8, 0.8))


def magpie(rise):
    """in flight, seen from its left side; it heads right. `rise` is how high its wings are, from 1 down to -0.75"""

    def swung(side, out, high):
        """a feather keeps its length as the wing comes down past the level"""
        far, a = math.hypot(out, high), math.atan2(high, out) * rise
        return side * far * math.cos(a), far * math.sin(a)

    # The flat of a feather goes round with its wing.
    flat = lambda side: (0, side * math.sin(1.2 * rise + 0.2), -math.cos(1.2 * rise + 0.2))  # noqa: E731

    def draw():
        o = group((0, 0, 0.15), (0, -0.12, 0.25), 1.12)
        ink, white, blue, teal = fur("20222b"), mat("fbf8ef", 0.75), smooth("2f55a8", 0.35), smooth("1d5f63", 0.35)
        clay([((-0.012, 0, 0), 0.052, (1.5, 0.9, 0.86))], white, o)
        clay([((0.05, 0, 0.026), 0.047, (1.1, 0.95, 0.95)), *limb((0.056, 0, 0.03), (0.106, 0, 0.066), 0.045, 0.044), ((0.114, 0, 0.073), 0.048, (1.06, 0.95, 0.96))], ink, o)
        clay([((-0.075, 0, 0.012), 0.032, (1.4, 0.85, 0.7))], ink, o)
        for i, (dy, long) in enumerate(((-0.02, 0.2), (0.02, 0.2), (0, 0.25))):
            feather(o, (-0.08, dy * 0.5, 0.012), (-0.08 - long, dy * 1.5, -0.012 + 0.004 * i), 0.024, (0, 0.25, 1), (teal, teal, blue)[i])
        cyl(mat("2c2c33", 0.4, coat=0.6), 0.0135, 0.052, (0.182, 0, 0.066), o, (0, P / 2 + 0.12, 0), r2=0.002, n=18)
        for s in (-1, 1):
            eye(o, (0.134, s * 0.0415, 0.086), 0.0122, out=(0, s))
            # The long ones behind first, then the short ones over them near the shoulder.
            for k in range(7):
                spread = k / 6
                root = (0.045 - 0.075 * spread, s * 0.04, 0.03)
                reach = (-0.02 - 0.15 * spread, *swung(s, 0.075 - 0.02 * spread, 0.2 - 0.11 * spread))
                tip = tuple(a + b for a, b in zip(root, reach))
                feather(o, root, tip, 0.03, flat(s), white if k in (2, 3) else ink if k < 2 else blue)
            for k in range(5):
                spread = k / 4
                root = (0.052 - 0.07 * spread, s * 0.046, 0.032)
                reach = (-0.012 - 0.085 * spread, *swung(s, 0.042 - 0.01 * spread, 0.105 - 0.055 * spread))
                tip = tuple(a + b for a, b in zip(root, reach))
                feather(o, root, tip, 0.027, flat(s), ink if k < 3 else blue)

    return draw


def beaver():
    o, coat, light = sitting(size=1.06), fur("6e4327"), mat("c79a6b", 0.8)
    ears = [((s * 0.064, 0.004, 0.255), 0.017, (1, 0.7, 1)) for s in (-1, 1)]
    body(o, coat, light, [*ears, ((0, -0.066, 0.184), 0.036, (1.3, 0.9, 0.85))], wide=1.2, head=0.074)
    clay([((s * 0.017, -0.092, 0.182), 0.02, (1.1, 0.8, 0.85)) for s in (-1, 1)], light, o)
    face(o, z=0.217, half=0.037, y=-0.081)
    ball(mat("241510", 0.3, coat=0.8), 0.0135, (0, -0.108, 0.197), o, (1.35, 0.8, 0.85))
    for s in (-1, 1):  # a beaver's teeth are orange
        box(mat("e98a2e", 0.35, coat=0.6), (0.0125, 0.007, 0.019), (s * 0.0068, -0.1, 0.1625), o, bevel=0.003)
    tail = ball(mat("3f2c24", 0.6, bump=0.9, scale=60), 1, (0.155, 0.045, 0.05), o, (0.092, 0.016, 0.047), n=30)
    tail.rotation_euler = (0.15, -0.5, 0.1)


def moose(antlers=True):
    o, coat, light = sitting(size=1.3), fur("5c4030"), mat("b7a08a", 0.8)
    ears = []
    for s in (-1, 1):
        ears += limb((s * 0.056, 0.004, 0.238), (s * 0.108, 0.006, 0.252), 0.019, 0.007, 6)
    # A long nose that hangs over the mouth, and the beard under it.
    nose = limb((0, -0.052, 0.2), (0, -0.112, 0.157), 0.038, 0.034, 7)
    body(o, coat, light, [*ears, *nose, *limb((0, -0.098, 0.145), (0, -0.1, 0.108), 0.013, 0.006, 6)], wide=1.12, head=0.066)
    clay([((0, -0.124, 0.15), 0.031, (1.12, 0.7, 0.85))], light, o)
    face(o, z=0.222, half=0.041, y=-0.071, cheeks=False)
    for s in (-1, 1):
        ball(mat("2a1a14", 0.5), 0.0062, (s * 0.0135, -0.1455, 0.158), o, (0.9, 0.6, 1.2), n=14)
    horn = mat("cfae82", 0.6, bump=0.3, scale=60)
    for s in (-1, 1) if antlers else ():
        clay(limb((s * 0.03, 0.006, 0.258), (s * 0.085, 0.008, 0.3), 0.011, 0.014, 8), horn, o)
        palm = [(0.07, 0.28), (0.1, 0.272), (0.142, 0.282), (0.176, 0.3), (0.158, 0.312), (0.186, 0.336), (0.163, 0.34), (0.18, 0.37), (0.152, 0.364), (0.156, 0.396), (0.128, 0.376), (0.114, 0.398), (0.1, 0.362), (0.086, 0.33)]
        cut([(s * x, z) for x, z in (palm if s > 0 else palm[::-1])], 0.008, horn, o, th=0.005, bevel=0.006)


def moose_in_winter():
    """a bull drops its antlers as the winter begins"""
    moose(antlers=False)


def flying_squirrel():
    o, coat, light = sitting(size=0.8), fur("a3a7ad"), mat("fbf7ee", 0.8)
    ears = [((s * 0.047, 0.002, 0.266), 0.021, (0.9, 0.5, 1.15)) for s in (-1, 1)]
    body(o, coat, light, [*ears, ((0, -0.066, 0.186), 0.027, (1.1, 0.9, 0.8))])
    # The skin it glides on, folded along its sides.
    for s in (-1, 1):
        clay(limb((s * 0.066, -0.012, 0.14), (s * 0.077, -0.02, 0.035), 0.017, 0.021, 8), fur("8b9097"), o)
    clay([((0.07 + 0.008 * i, 0.088, 0.03 + 0.0145 * i), 0.034 - 0.0011 * abs(i - 7), (1.2, 0.42, 1)) for i in range(15)], coat, o)
    for s in (-1, 1):
        lying_eye(o, (s * 0.036, -0.0735, 0.212), 0.0215)
        ball(pink, 0.011, (s * 0.06, -0.062, 0.182), o, (0.9, 0.45, 0.6))
    ball(mat("d98a86", 0.4, coat=0.6), 0.0075, (0, -0.0935, 0.191), o, (1.2, 0.8, 0.8))


def lynx():
    o, coat, light, dark = sitting(size=1.08), fur("c9985f"), mat("fbf1df", 0.8), mat("2f211a", 0.75)
    ears = []
    for s in (-1, 1):
        ears += limb((s * 0.045, 0, 0.25), (s * 0.062, 0.002, 0.312), 0.027, 0.009, 7)
        tube([(s * 0.062, 0.002, 0.312), (s * 0.066, 0.004, 0.334), (s * 0.072, 0.008, 0.356)], 0.0046, dark, o)
        inner = ball(light, 0.017, (s * 0.052, -0.0205, 0.272), o, (0.62, 0.35, 1.25))
        inner.rotation_euler = (0.1, s * 0.25, 0)
    # The ruff on its cheeks.
    ruff = [p for s in (-1, 1) for p in limb((s * 0.062, -0.022, 0.196), (s * 0.09, -0.018, 0.142), 0.024, 0.008, 6)]
    body(o, coat, light, [*ears, *ruff], wide=1.06)
    clay([((s * 0.015, -0.083, 0.182), 0.0195, (1.05, 0.8, 0.8)) for s in (-1, 1)], light, o)
    face(o, z=0.219, cheeks=False)
    ball(mat("b5605a", 0.4, coat=0.6), 0.0095, (0, -0.1, 0.194), o, (1.25, 0.8, 0.85))
    for x, z in ((-0.058, 0.12), (0.058, 0.112), (-0.07, 0.082), (0.071, 0.07), (-0.066, 0.045), (0.062, 0.145), (-0.018, 0.256), (0.018, 0.256)):
        y = -math.sqrt(max(0.0004, 0.063**2 - min(abs(x), 0.06) ** 2)) * 0.8 if z < 0.2 else -0.048
        ball(dark, 0.0085, (x * 0.96, y - 0.006, z), o, (0.8, 0.5, 1.35) if z < 0.2 else (0.55, 0.5, 1.5), n=12)
    clay(limb((0.05, 0.05, 0.05), (0.115, 0.05, 0.075), 0.021, 0.018), coat, o)
    ball(dark, 0.0205, (0.124, 0.05, 0.079), o, (0.9, 0.95, 1))


def woodpecker():
    o, ink, white = sitting(turn=-0.42, size=0.84), fur("23232b"), mat("f7f1e4", 0.8)
    red = mat("d2322a", 0.6)
    clay([((0, 0.004, 0.105), 0.066, (1, 0.95, 1.35)), ((0, -0.004, 0.212), 0.06, (1.06, 1, 0.95))], ink, o)
    clay([((0, -0.03, 0.112), 0.05, (0.95, 0.75, 1.35)), *[((s * 0.032, -0.036, 0.202), 0.03, (0.95, 0.75, 0.75)) for s in (-1, 1)]], white, o)
    clay([((0, -0.03, 0.05), 0.041, (1, 0.8, 0.75))], red, o)
    clay([((0, 0.016, 0.252), 0.04, (1.12, 1, 0.6))], red, o)
    for s in (-1, 1):
        wing = ball(ink, 1, (s * 0.063, 0.016, 0.105), o, (0.019, 0.04, 0.078), n=26)
        wing.rotation_euler = (0.1, s * -0.08, 0)
        ball(white, 1, (s * 0.074, -0.006, 0.142), o, (0.01, 0.018, 0.03), n=18)
        for k in range(3):
            ball(white, 0.0072, (s * 0.0805, 0.004 + 0.008 * k, 0.098 - 0.022 * k), o, (0.6, 1.5, 0.6), n=10)
        eye(o, (s * 0.035, -0.0555, 0.224), 0.0115)
        for k in (-1, 0, 1):
            tube([(s * 0.028, -0.02, 0.022), (s * 0.028 + k * 0.012, -0.052, 0.007)], 0.005, mat("6d6a66", 0.6), o, smooth=False)
    cyl(mat("5a5a60", 0.35, coat=0.6), 0.0125, 0.075, (0, -0.093, 0.205), o, (P / 2 + 0.1, 0, 0), r2=0.002, n=18)
    feather(o, (0, 0.05, 0.05), (0, 0.075, -0.0), 0.026, (0, -1, 0.2), ink)


def wolf():
    o, coat, light, dark = sitting(size=1.1), fur("7d7f86"), mat("e9e4d8", 0.8), mat("4a4a52", 0.75)
    ears = []
    for s in (-1, 1):
        ears += limb((s * 0.046, 0, 0.25), (s * 0.06, 0.004, 0.31), 0.029, 0.009, 7)
        inner = ball(mat("c9b3a4", 0.8), 0.018, (s * 0.051, -0.0225, 0.27), o, (0.6, 0.35, 1.2))
        inner.rotation_euler = (0.1, s * 0.22, 0)
    ruff = [q for s in (-1, 1) for q in limb((s * 0.062, -0.018, 0.19), (s * 0.082, -0.012, 0.148), 0.028, 0.012, 6)]
    body(o, coat, light, [*ears, *ruff, *limb((0, -0.06, 0.196), (0, -0.118, 0.18), 0.036, 0.02)], wide=1.05)
    clay([((s * 0.036, -0.06, 0.176), 0.027, (1.1, 0.8, 0.8)) for s in (-1, 1)] + limb((0, -0.075, 0.172), (0, -0.114, 0.17), 0.022, 0.015), light, o)
    face(o, z=0.222, half=0.034, cheeks=False)
    ball(mat("1c1412", 0.3, coat=0.8), 0.0125, (0, -0.137, 0.186), o, (1.2, 0.9, 0.9))
    clay([((0.055 + 0.024 * i, 0.055, 0.035 + 0.006 * i), r, (1, 0.9, 1)) for i, r in enumerate((0.024, 0.032, 0.036, 0.034))], coat, o)
    clay([((0.152, 0.053, 0.061), 0.026, (1.1, 0.9, 1))], dark, o)


def boar(old=True):
    dark = mat("4d3d33", 0.85, bump=0.9, scale=150)
    o, light = sitting(size=1.14), mat("7a6353", 0.85)
    ears = [q for s in (-1, 1) for q in limb((s * 0.05, 0, 0.245), (s * 0.078, 0.006, 0.292), 0.023, 0.008, 6)]
    # The bristles that stand along its neck.
    mane = [((0, 0.03 + 0.013 * i, 0.278 - 0.017 * i), 0.019, (0.6, 1, 1.3)) for i in range(8 if old else 0)]
    snout = limb((0, -0.05, 0.196), (0, -0.128, 0.166), 0.043, 0.027, 8)
    body(o, dark, light, [*ears, *mane, *snout], wide=1.22, head=0.074)
    pad = cyl(mat("b98274", 0.5, coat=0.4), 0.0265, 0.012, (0, -0.15, 0.158), o, (P / 2 + 0.25, 0, 0), n=26)
    pad.scale = (1.08, 0.9, 1)
    for s in (-1, 1):
        ball(mat("4a2a24", 0.5), 0.0055, (s * 0.0095, -0.1575, 0.16), o, (0.9, 0.6, 1.3), n=12)
        tube([(s * 0.027, -0.114, 0.152), (s * 0.038, -0.123, 0.158), (s * 0.039, -0.124, 0.177)], 0.0052, mat("fbf3df", 0.35, coat=0.6), o)
    face(o, z=0.224, half=0.036, y=-0.079, r=0.0115, cheeks=False)
    tube([(0.06, 0.05, 0.06), (0.09, 0.055, 0.07), (0.102, 0.05, 0.052), (0.106, 0.05, 0.036)], 0.0052, dark, o)


def roe_deer():
    o, coat, light = sitting(size=1.08), fur("8f7a66"), mat("e8dccb", 0.8)
    ears = []
    for s in (-1, 1):
        ears += limb((s * 0.052, 0.004, 0.245), (s * 0.1, 0.006, 0.292), 0.024, 0.01, 7)
        inner = ball(mat("e6cdbb", 0.8), 0.02, (s * 0.08, -0.0135, 0.272), o, (0.6, 0.3, 1.25))
        inner.rotation_euler = (0, s * 0.8, 0)
    body(o, coat, light, [*ears, *limb((0, -0.055, 0.198), (0, -0.104, 0.176), 0.032, 0.021)], head=0.066)
    clay([((0, -0.106, 0.166), 0.0195, (1.05, 0.8, 0.75))], light, o)
    face(o, z=0.219, half=0.039, y=-0.07, r=0.0155, cheeks=False)
    ball(mat("1c1412", 0.3, coat=0.8), 0.0125, (0, -0.1225, 0.181), o, (1.25, 0.8, 0.85))
    horn = mat("a98a63", 0.6, bump=0.4, scale=60)
    for s in (-1, 1):
        clay(limb((s * 0.022, 0.004, 0.26), (s * 0.032, 0.006, 0.352), 0.0085, 0.006, 9) + limb((s * 0.029, 0.004, 0.312), (s * 0.05, -0.006, 0.338), 0.006, 0.004, 5), horn, o)


def marten():
    o, coat, light = sitting(size=0.88), fur("6b4327"), mat("f3cf7e", 0.8)
    ears = []
    for s in (-1, 1):
        ears.append(((s * 0.056, 0.002, 0.262), 0.024, (1, 0.5, 1.05)))
        ball(mat("e8d3b4", 0.8), 0.0155, (s * 0.056, -0.0105, 0.262), o, (1, 0.4, 1))
    body(o, coat, None, [*ears, *limb((0, -0.058, 0.19), (0, -0.099, 0.182), 0.031, 0.018)], wide=0.94)
    # The yellow bib that tells it from the stone marten.
    clay([((0, -0.044, 0.142), 0.031, (1.15, 0.7, 0.9)), ((0, -0.047, 0.11), 0.025, (1, 0.6, 1.1))], light, o)
    face(o, z=0.215, half=0.031, y=-0.0775, cheeks=False)
    ball(mat("241510", 0.3, coat=0.8), 0.0095, (0, -0.116, 0.186), o, (1.2, 0.85, 0.85))
    clay([((0.05 + 0.021 * i, 0.055, 0.028 + 0.0024 * i * i), r, (1, 0.9, 1)) for i, r in enumerate((0.02, 0.027, 0.032, 0.034, 0.032, 0.026))], fur("523019"), o)


def songbird(turn, size, back, breast, head, cap, wing, bar):
    """a small bird on its two feet; gives its root back for what only it has"""
    o = sitting(turn=turn, size=size)
    clay([((0, 0.006, 0.09), 0.068, (1.04, 1, 1.05)), *limb((0, 0.05, 0.075), (0, 0.12, 0.045), 0.026, 0.014, 7)], back, o)
    clay([((0, -0.022, 0.092), 0.0625, (1.02, 0.86, 1.08))], breast, o)
    clay([((0, -0.006, 0.182), 0.0615, (1.08, 1, 0.95))], head, o)
    clay([((0, -0.0045, 0.2025), 0.0595, (1.08, 1.01, 0.76))], cap, o)
    for s in (-1, 1):
        one = ball(wing, 1, (s * 0.063, 0.02, 0.096), o, (0.015, 0.05, 0.045), n=26)
        one.rotation_euler = (-0.35, s * -0.1, 0)
        ball(bar, 1, (s * 0.0745, 0.004, 0.104), o, (0.007, 0.008, 0.024), n=16)
        for k in (-1, 0, 1):
            tube([(s * 0.026, -0.012, 0.022), (s * 0.026 + k * 0.012, -0.044, 0.006)], 0.0046, mat("6d5a4c", 0.6), o, smooth=False)
    return o


def tit():
    ink, white, yellow = fur("20242e"), mat("fbf7ec", 0.8), fur("f2c72e")
    o = songbird(-0.36, 0.74, fur("7f8f4a"), yellow, ink, ink, fur("6f8aa0"), white)
    for s in (-1, 1):
        ball(white, 1, (s * 0.0405, -0.036, 0.176), o, (0.027, 0.028, 0.0215), n=24)
        eye(o, (s * 0.033, -0.058, 0.2045), 0.0115)
    clay([((0, -0.056, 0.146), 0.018, (1.4, 0.7, 0.8)), *limb((0, -0.072, 0.135), (0, -0.0735, 0.05), 0.0105, 0.007, 9)], ink, o)
    cyl(mat("33343a", 0.35, coat=0.6), 0.0105, 0.03, (0, -0.075, 0.185), o, (P / 2 + 0.1, 0, 0), r2=0.002, n=16)


def bullfinch():
    ink, white, red = fur("1f2027"), mat("fbf7ec", 0.8), fur("e0523c")
    o = songbird(-0.3, 0.82, fur("8b94a3"), red, red, ink, ink, white)
    clay([((0, -0.053, 0.182), 0.022, (1.2, 0.7, 1))], ink, o)
    for s in (-1, 1):
        eye(o, (s * 0.0335, -0.0585, 0.202), 0.0115)
    cyl(mat("2b2b30", 0.35, coat=0.6), 0.0175, 0.026, (0, -0.072, 0.179), o, (P / 2 + 0.15, 0, 0), r2=0.003, n=20)


def badger():
    o, coat, light, ink = sitting(size=1.0), fur("8a8b8f"), mat("f7f3ea", 0.8), mat("26262b", 0.75)
    ears = [((s * 0.06, 0.004, 0.256), 0.0185, (1, 0.6, 1)) for s in (-1, 1)]
    body(o, coat, ink, [], wide=1.22, head=0.07)
    clay([((0, -0.0165, 0.206), 0.072, (1.1, 1, 0.92)), *limb((0, -0.06, 0.192), (0, -0.112, 0.178), 0.034, 0.018)], light, o)
    clay(ears, ink, o)
    for s in (-1, 1):  # the two dark stripes through its eyes
        clay(limb((s * 0.042, 0.012, 0.268), (s * 0.039, -0.062, 0.232), 0.019, 0.02, 6) + limb((s * 0.039, -0.066, 0.222), (s * 0.02, -0.095, 0.186), 0.018, 0.009, 5), ink, o)
        lying_eye(o, (s * 0.038, -0.0865, 0.219), 0.0125)
    ball(mat("1c1412", 0.3, coat=0.8), 0.0125, (0, -0.128, 0.184), o, (1.2, 0.9, 0.9))


def raccoon_dog():
    o, coat, light, ink = sitting(size=0.98), fur("84705a"), mat("e3d6bf", 0.8), mat("2f2723", 0.75)
    ears = [((s * 0.058, 0.004, 0.258), 0.021, (1, 0.6, 1)) for s in (-1, 1)]
    ruff = [q for s in (-1, 1) for q in limb((s * 0.066, -0.012, 0.2), (s * 0.084, -0.006, 0.15), 0.031, 0.017, 6)]
    body(o, coat, ink, [*ears, *ruff], wide=1.2, head=0.07)
    clay([((0, -0.062, 0.18), 0.03, (1.15, 1, 0.8)), *limb((0, -0.07, 0.186), (0, -0.108, 0.18), 0.02, 0.012), ((0, -0.05, 0.236), 0.024, (1.3, 0.7, 0.7))], light, o)
    for s in (-1, 1):  # its mask
        clay([((s * 0.036, -0.06, 0.208), 0.023, (1.25, 0.75, 0.95)), ((s * 0.056, -0.043, 0.188), 0.018, (1, 0.8, 1))], ink, o)
        lying_eye(o, (s * 0.034, -0.081, 0.212), 0.0115)
    ball(mat("1c1412", 0.3, coat=0.8), 0.0105, (0, -0.121, 0.184), o, (1.2, 0.9, 0.9))
    clay([((0.06 + 0.02 * i, 0.05, 0.036 + 0.006 * i), r, (1, 0.95, 1)) for i, r in enumerate((0.028, 0.036, 0.038, 0.03))], coat, o)


def otter():
    o, coat, light = sitting(size=1.0), smooth("6a4a33", 0.5), mat("d9c3a4", 0.7)
    ears = [((s * 0.066, 0.004, 0.235), 0.0135, (1, 0.7, 1)) for s in (-1, 1)]
    body(o, coat, light, ears, wide=0.96, head=0.07)
    clay([((0, -0.071, 0.182), 0.031, (1.5, 0.75, 0.75)), ((0, -0.05, 0.158), 0.034, (1.2, 0.7, 0.7))], light, o)
    face(o, z=0.217, half=0.035, y=-0.079, cheeks=False)
    ball(mat("2a1a16", 0.3, coat=0.8), 0.0135, (0, -0.099, 0.197), o, (1.35, 0.8, 0.8))
    for s in (-1, 1):
        for k in (-1, 0, 1):
            tube([(s * 0.034, -0.088, 0.183 + 0.006 * k), (s * 0.074, -0.088, 0.184 + 0.014 * k)], 0.0011, mat("f4ecdc", 0.6), o, smooth=False)
    clay(limb((0.04, 0.05, 0.03), (0.21, 0.05, 0.012), 0.032, 0.01, 12), coat, o)


def stoat(white):
    def draw():
        coat, light = (fur("f6f3ec"), None) if white else (fur("a5673a"), mat("fbf5e6", 0.8))
        o = sitting(size=0.72)
        ears = [((s * 0.05, 0.002, 0.258), 0.0225, (1, 0.5, 1)) for s in (-1, 1)]
        for s in (-1, 1):
            ball(mat("e9b9a6", 0.8), 0.014, (s * 0.05, -0.0105, 0.258), o, (1, 0.4, 1))
        body(o, coat, light, [*ears, ((0, -0.066, 0.186), 0.028, (1.1, 0.9, 0.8))], wide=0.86, head=0.066)
        face(o, z=0.213, half=0.031, y=-0.0735)
        ball(mat("c8736a" if white else "2a1a16", 0.3, coat=0.8), 0.0085, (0, -0.0935, 0.191), o, (1.2, 0.8, 0.8))
        clay(limb((0.04, 0.05, 0.03), (0.125, 0.05, 0.07), 0.019, 0.015, 8), coat, o)
        # Its tail's tip is black in winter too.
        clay(limb((0.128, 0.05, 0.073), (0.165, 0.05, 0.1), 0.0165, 0.008, 6), mat("1f1c1e", 0.75), o)

    return draw


def mole():
    o, coat, skin = sitting(size=0.72), fur("33323a"), mat("eeb0a0", 0.65)
    clay([((0, 0, 0.085), 0.082, (1.05, 0.98, 1.05)), ((0, -0.016, 0.16), 0.066, (1.05, 1, 0.95)), *limb((0, -0.06, 0.158), (0, -0.108, 0.148), 0.034, 0.016)], coat, o)
    ball(skin, 0.0165, (0, -0.124, 0.147), o, (1, 0.9, 0.9))
    for s in (-1, 1):
        eye(o, (s * 0.027, -0.076, 0.184), 0.0062)
        paw = [((s * 0.083, -0.045, 0.092), 0.03, (0.75, 1, 1.1))]
        paw += [q for k in range(4) for q in limb((s * 0.088, -0.056, 0.104 - 0.012 * k), (s * (0.118 - 0.004 * k), -0.074, 0.122 - 0.02 * k), 0.0085, 0.0035, 5)]
        clay(paw, skin, o)
        ball(skin, 0.02, (s * 0.04, -0.06, 0.012), o, (0.9, 1.5, 0.6))


def red_deer():
    o, coat, light = sitting(size=1.24), fur("a8623a"), mat("e6cda9", 0.8)
    ears = []
    for s in (-1, 1):
        ears += limb((s * 0.054, 0.004, 0.238), (s * 0.108, 0.006, 0.258), 0.021, 0.008, 7)
    neck = [((0, -0.018, 0.13), 0.052, (1.15, 0.9, 0.9))]
    body(o, coat, light, [*ears, *limb((0, -0.055, 0.198), (0, -0.108, 0.174), 0.033, 0.023)], head=0.065)
    clay(neck, fur("7d4427"), o)
    clay([((0, -0.108, 0.163), 0.021, (1.05, 0.8, 0.75))], light, o)
    face(o, z=0.219, half=0.038, y=-0.069, r=0.0145, cheeks=False)
    ball(mat("1c1412", 0.3, coat=0.8), 0.013, (0, -0.1275, 0.18), o, (1.25, 0.8, 0.85))
    horn = mat("d3b489", 0.6, bump=0.3, scale=60)
    for s in (-1, 1):
        beam = [(0.026, 0.262), (0.062, 0.3), (0.088, 0.35), (0.09, 0.405)]
        for (x0, z0), (x1, z1) in zip(beam, beam[1:]):
            clay(limb((s * x0, 0.004, z0), (s * x1, 0.004, z1), 0.0095, 0.0085, 8), horn, o)
        for (x0, z0), (x1, z1) in (((0.045, 0.28), (0.034, 0.318)), ((0.08, 0.334), (0.128, 0.352)), ((0.09, 0.385), (0.126, 0.415)), ((0.09, 0.4), (0.07, 0.436))):
            clay(limb((s * x0, 0.002, z0), (s * x1, -0.008, z1), 0.0075, 0.0035, 7), horn, o)


def big_bird(turn, size, coat, breast, wing, head=0.055, neck=0.0, legs="6d5a4c", tail=None):
    """a bird taller than a songbird; `neck` lifts its head"""
    o = sitting(turn=turn, size=size)
    z = 0.215 + neck
    clay([((0, 0.006, 0.11), 0.078, (1.02, 1, 1.12)), ((0, -0.006, z), head, (1.02, 1.02, 0.98)), *limb((0, 0, 0.16), (0, -0.004, z - 0.02), 0.052 if not neck else 0.034, 0.042 if not neck else 0.026, 9)], coat, o)
    clay([((0, -0.026, 0.108), 0.066, (1, 0.86, 1.12))], breast, o)
    for s in (-1, 1):
        one = ball(wing, 1, (s * 0.074, 0.02, 0.112), o, (0.017, 0.056, 0.066), n=26)
        one.rotation_euler = (-0.3, s * -0.08, 0)
        for k in (-1, 0, 1):
            tube([(s * 0.03, -0.012, 0.03), (s * 0.03 + k * 0.015, -0.05, 0.007)], 0.0056, mat(legs, 0.6), o, smooth=False)
    if tail:
        clay(limb((0, 0.06, 0.08), (0, 0.13, 0.05), 0.034, 0.02, 7), tail, o)
    return o, z


def beak(o, z, colour, thick=0.0145, long=0.045, y=-0.058, dip=0.12):
    return cyl(mat(colour, 0.35, coat=0.6), thick, long, (0, y - long * 0.42, z - 0.006), o, (P / 2 + dip, 0, 0), r2=0.0025, n=18)


def capercaillie():
    ink, brown = fur("23262d"), fur("4d3526")
    o, z = big_bird(-0.32, 1.12, ink, smooth("1e5a4c", 0.45), brown, 0.054, 0.03, "8d7f70")
    # The tail stands up as a fan.
    for i in range(9):
        a = (i - 4) * 0.27
        feather(o, (0, 0.062, 0.1), (0.15 * math.sin(a), 0.088, 0.1 + 0.165 * math.cos(a)), 0.034, (0, -1, 0), ink)
    for s in (-1, 1):
        ball(mat("d8322b", 0.6), 0.0125, (s * 0.031, -0.044, z + 0.024), o, (1.2, 0.7, 0.65))
        eye(o, (s * 0.031, -0.051, z + 0.008), 0.011)
    beak(o, z, "efe3c4", 0.0165, 0.04)
    clay(limb((0, -0.05, z - 0.03), (0, -0.056, z - 0.062), 0.014, 0.006, 5), ink, o)


def raven():
    ink = smooth("20222b", 0.4)
    o, z = big_bird(-0.36, 0.98, ink, fur("272a35"), smooth("1a1c26", 0.35), 0.06, 0, "2a2a2e", ink)
    for s in (-1, 1):
        eye(o, (s * 0.034, -0.053, z + 0.012), 0.0125)
    beak(o, z, "2e2f36", 0.0185, 0.062, dip=0.2)
    clay(limb((0, -0.044, z - 0.035), (0, -0.05, z - 0.07), 0.022, 0.012, 5), ink, o)


def jay():
    coat, white, ink = fur("c79a80"), mat("fbf5ea", 0.8), fur("26242a")
    o, z = big_bird(-0.34, 0.86, coat, fur("d8b09a"), ink, 0.06, 0, "a97f63", ink)
    clay([((0, -0.045, z - 0.03), 0.024, (1.1, 0.7, 0.8))], white, o)
    for s in (-1, 1):
        clay(limb((s * 0.02, -0.056, z - 0.018), (s * 0.034, -0.05, z - 0.046), 0.012, 0.008, 5), ink, o)
        eye(o, (s * 0.034, -0.053, z + 0.01), 0.0115)
        for k in range(4):  # the blue on its wing
            ball(smooth(("2f8fe0", "bfe2fb")[k % 2], 0.35), 1, (s * 0.0885, -0.008 + 0.003 * k, 0.142 - 0.0125 * k), o, (0.007, 0.022, 0.0062), n=14)
    for x in (-0.018, 0, 0.018):
        ball(ink, 0.006, (x, -0.036, z + 0.05), o, (0.8, 1.6, 0.5), n=10)
    beak(o, z, "33302f", 0.0145, 0.04)


def crane():
    grey_, ink, white = fur("a9adb4"), fur("2a2c33"), mat("f7f4ec", 0.8)
    o = sitting(turn=-0.5, size=1.06)
    leg = mat("4a4a50", 0.6)
    for s in (-1, 1):
        tube([(s * 0.026, 0.01, 0.13), (s * 0.026, 0.004, 0.07), (s * 0.026, 0, 0.008)], 0.0062, leg, o, smooth=False)
        for k in (-1, 0, 1):
            tube([(s * 0.026, 0, 0.01), (s * 0.026 + k * 0.016, -0.034, 0.006)], 0.0046, leg, o, smooth=False)
    clay([((0, 0.02, 0.17), 0.066, (1, 1.2, 0.86)), *limb((0, -0.03, 0.19), (0, -0.05, 0.3), 0.036, 0.02, 9)], grey_, o)
    clay([*limb((0, -0.05, 0.27), (0, -0.054, 0.322), 0.0215, 0.022, 6), ((0, -0.058, 0.338), 0.034, (1, 1.1, 0.95))], ink, o)
    ball(mat("d8322b", 0.6), 0.02, (0, -0.056, 0.362), o, (1, 1.05, 0.55))
    for s in (-1, 1):
        clay(limb((s * 0.025, -0.045, 0.345), (s * 0.02, -0.032, 0.29), 0.0125, 0.008, 6), white, o)
        eye(o, (s * 0.024, -0.082, 0.345), 0.0095)
        one = ball(grey_, 1, (s * 0.06, 0.03, 0.175), o, (0.016, 0.066, 0.045), n=24)
        one.rotation_euler = (-0.25, 0, 0)
    for i in range(7):  # the drooping feathers over its tail
        clay(limb((0.014 * (i - 3), 0.08, 0.18), (0.024 * (i - 3), 0.13, 0.12), 0.019, 0.008, 6), fur("6e727b"), o)
    cyl(mat("8b8f70", 0.4, coat=0.5), 0.0105, 0.06, (0, -0.116, 0.333), o, (P / 2 + 0.12, 0, 0), r2=0.002, n=16)


def cuckoo():
    grey_, white, ink = fur("8d97a5"), mat("f4f0e6", 0.8), mat("4a4d57", 0.8)
    o, z = big_bird(-0.36, 0.82, grey_, white, fur("6b7482"), 0.056, 0, "e5b32e", ink)
    for row in range(5):  # the bars across its breast
        h = 0.155 - 0.022 * row
        half = 0.043 - 0.0035 * abs(row - 1.5)
        tube([(x * half, -0.0235 - math.sqrt(max(0.0, 1 - (x * half / 0.067) ** 2 - ((h - 0.108) / 0.0745) ** 2)) * 0.0585, h) for x in (-1, -0.6, -0.2, 0.2, 0.6, 1)], 0.0032, ink, o)
    for s in (-1, 1):
        ball(mat("f0c030", 0.4), 0.014, (s * 0.032, -0.047, z + 0.01), o, (1, 0.6, 1))
        eye(o, (s * 0.0325, -0.053, z + 0.01), 0.0098)
    beak(o, z, "3c3a3a", 0.0115, 0.034)


def crossbill():
    red, brown = fur("c8452f"), fur("5a4238")
    o = songbird(-0.34, 0.82, brown, red, red, red, brown, mat("7a5a48", 0.8))
    for s in (-1, 1):
        eye(o, (s * 0.0335, -0.0585, 0.202), 0.0115)
    horn = mat("6b625a", 0.4, coat=0.5)
    # The two halves of its beak cross.
    tube([(0.002, -0.062, 0.187), (0.004, -0.088, 0.188), (0.01, -0.106, 0.172)], 0.0088, horn, o)
    tube([(-0.002, -0.062, 0.176), (-0.004, -0.086, 0.174), (-0.011, -0.102, 0.187)], 0.0075, horn, o)


def hawk():
    slate, white, ink = fur("5c6673"), mat("f5f1e8", 0.8), mat("5a606b", 0.8)
    o, z = big_bird(-0.34, 1.08, slate, white, fur("4c5562"), 0.056, 0, "e5b32e", slate)
    for row in range(6):
        h = 0.168 - 0.021 * row
        half = 0.046 - 0.004 * abs(row - 2)
        tube([(x * half, -0.0235 - math.sqrt(max(0.0, 1 - (x * half / 0.067) ** 2 - ((h - 0.108) / 0.0745) ** 2)) * 0.0585, h) for x in (-1, -0.6, -0.2, 0.2, 0.6, 1)], 0.0026, ink, o)
    for s in (-1, 1):
        clay(limb((s * 0.012, -0.05, z + 0.028), (s * 0.05, -0.024, z + 0.036), 0.0085, 0.0085, 6), white, o)
        ball(mat("f0b21e", 0.3, coat=0.8), 0.015, (s * 0.031, -0.048, z + 0.008), o, (1, 0.6, 1))
        eye(o, (s * 0.0315, -0.0545, z + 0.008), 0.0102)
    hook = mat("33343a", 0.3, coat=0.7)
    ball(mat("e8b93a", 0.4), 0.0145, (0, -0.056, z - 0.004), o, (1, 0.8, 0.8))
    tube([(0, -0.06, z - 0.003), (0, -0.082, z - 0.006), (0, -0.09, z - 0.026)], 0.0095, hook, o)


def adder():
    o = group(rot=(0, 0, -0.2), size=1.0)
    skin, ink = mat("9a9384", 0.6, bump=0.4, scale=140), mat("2c2826", 0.7)
    # It lies in three bends, and lifts its head.
    way = [(0.19 - 0.0046 * i, 0.062 * math.sin(i * 0.2) + 0.02, 0.026) for i in range(48)]
    x, y, z = way[-1]
    way += [(x + (-0.045 - x) * t, y + (-0.07 - y) * t, z + 0.165 * t**1.3) for t in [k / 14 for k in range(1, 15)]]
    clay([(q, 0.008 + 0.019 * min(1, i / 16) - 0.006 * max(0, i - 50) / 12, (1, 1, 1)) for i, q in enumerate(way)], skin, o)
    clay([((-0.045, -0.078, 0.196), 0.037, (1.05, 1.25, 0.8))], skin, o)
    zig = [(x, y - 0.009 + 0.0075 * (1 if i % 2 else -1), z - 0.002 + 0.0068 + 0.0185 * min(1, (2 * i + 3) / 16)) for i, (x, y, z) in enumerate(way[3:50:2])]
    tube(zig, 0.0052, ink, o, smooth=False)
    for s in (-1, 1):
        ball(mat("c9502e", 0.3, coat=0.8), 0.0105, (-0.045 + s * 0.026, -0.107, 0.207), o)
        eye(o, (-0.045 + s * 0.0265, -0.1125, 0.207), 0.0085)
    for s in (-1, 1):
        tube([(-0.045, -0.122, 0.187), (-0.045, -0.143, 0.183), (-0.045 + 0.007 * s, -0.156, 0.181)], 0.0017, mat("c43a34", 0.5), o, smooth=False)


def lizard():
    o = group(rot=(0, 0, -0.35), size=0.92)
    skin, light, ink = mat("8a6a43", 0.6, bump=0.4, scale=140), mat("d9b878", 0.7), mat("4c3521", 0.75)
    clay([*limb((0.1, 0.01, 0.038), (-0.05, 0, 0.044), 0.03, 0.036, 10), *limb((-0.05, 0, 0.046), (-0.112, 0, 0.076), 0.03, 0.026, 7), ((-0.137, 0, 0.083), 0.0305, (1.35, 1, 0.82)), *limb((0.1, 0.01, 0.036), (0.2, 0.05, 0.014), 0.026, 0.012, 9), *limb((0.2, 0.05, 0.014), (0.265, 0.01, 0.01), 0.012, 0.004, 9)], skin, o)
    clay(limb((0.07, -0.018, 0.026), (-0.115, -0.014, 0.05), 0.019, 0.018, 12), light, o)
    for x in (-0.055, 0.075):
        for s in (-1, 1):
            clay(limb((x, s * 0.026, 0.036), (x - 0.02, s * 0.066, 0.026), 0.0125, 0.0095, 6) + limb((x - 0.02, s * 0.066, 0.026), (x - 0.036, s * 0.072, 0.007), 0.0095, 0.008, 5), skin, o)
            for k in (-1, 0, 1):
                tube([(x - 0.036, s * 0.072, 0.007), (x - 0.055, s * 0.072 + 0.011 * k, 0.004)], 0.003, skin, o, smooth=False)
    for i in range(9):
        ball(ink, 0.0072, (0.09 - 0.02 * i, -0.027 - 0.003 * (i % 2), 0.055 + 0.002 * (i % 3)), o, (1.4, 0.7, 0.8), n=10)
    for s in (-1, 1):
        eye(o, (-0.149, s * 0.0265, 0.095), 0.0095, out=(0, s))


def ant():
    o = group(rot=(0, 0, -0.3), size=0.86)
    red, ink = smooth("a5402a", 0.35), smooth("2a1d1c", 0.3)
    clay([((0.09, 0, 0.092), 0.056, (1.25, 0.95, 0.95))], ink, o)
    clay([((0.012, 0, 0.082), 0.026, (1.2, 0.9, 1)), ((-0.03, 0, 0.09), 0.03, (1.15, 0.95, 1))], red, o)
    clay([((-0.092, 0, 0.112), 0.047, (1, 1.05, 1))], red, o)
    for s in (-1, 1):
        for x, far in ((-0.045, -0.07), (-0.012, 0.0), (0.02, 0.07)):
            tube([(x, s * 0.02, 0.078), (x + far * 0.45, s * 0.062, 0.1), (x + far, s * 0.092, 0.005)], 0.0052, ink, o, smooth=False)
        tube([(-0.12, s * 0.02, 0.145), (-0.145, s * 0.036, 0.182), (-0.185, s * 0.042, 0.172)], 0.004, ink, o, smooth=False)
        tube([(-0.127, s * 0.018, 0.09), (-0.148, s * 0.016, 0.084), (-0.152, s * 0.003, 0.081)], 0.0055, ink, o)
        eye(o, (-0.112, s * 0.037, 0.126), 0.0115, out=(-0.4, s))


def ladybird():
    o = group(rot=(0, 0, -0.35), size=0.8)
    red, ink = smooth("d92e22", 0.22), smooth("1d1a1d", 0.3)
    ball(red, 1, (0.02, 0, 0.055), o, (0.1, 0.086, 0.075), n=44)
    ball(ink, 1, (0.018, 0, 0.05), o, (0.0985, 0.0835, 0.05), n=40)
    clay([((-0.083, 0, 0.055), 0.04, (0.9, 1.15, 0.95))], ink, o)
    tube([(0.02 + 0.1 * math.cos(a) * 1.004, 0, 0.055 + 0.075 * math.sin(a) * 1.004) for a in [0.15 + 0.11 * i for i in range(26)]], 0.0026, ink, o)
    for s in (-1, 1):
        for x, up_ in ((-0.03, 0.75), (0.035, 0.95), (0.075, 0.6)):
            c = Vector(((x - 0.02) / 0.1, s * math.sqrt(max(0.02, 1 - ((x - 0.02) / 0.1) ** 2 - up_**2 * 0.7)), up_ * 0.8))
            c.normalize()
            ball(ink, 1, (0.02 + 0.1 * c.x, 0.086 * c.y, 0.055 + 0.075 * c.z), o, (0.016, 0.014, 0.014), n=18)
        ball(mat("fbf7ec", 0.6), 0.0125, (-0.1, s * 0.026, 0.074), o, (0.7, 1, 0.8), n=14)
        eye(o, (-0.1145, s * 0.0215, 0.058), 0.0088, out=(-0.6, s * 0.6))
        tube([(-0.108, s * 0.012, 0.085), (-0.13, s * 0.024, 0.108), (-0.146, s * 0.026, 0.107)], 0.003, ink, o)
        for x in (-0.045, 0.01, 0.06):
            tube([(x, s * 0.06, 0.03), (x - 0.008, s * 0.102, 0.022), (x - 0.012, s * 0.112, 0.004)], 0.0048, ink, o, smooth=False)
    ball(ink, 1, (-0.052, 0, 0.1125), o, (0.017, 0.014, 0.011), n=18)


def butterfly():
    """a peacock with its wings open towards whoever looks"""
    o = group(rot=(0.12, 0, -0.25), size=0.9)
    rust, ink = mat("b9402a", 0.7), mat("2b1e1c", 0.75)
    clay(limb((0, 0, 0.06), (0, -0.004, 0.175), 0.0105, 0.013, 10) + [((0, -0.006, 0.192), 0.0165, (1, 1, 1))], ink, o)
    for s in (-1, 1):
        for shape, y in (([(0, 0.17), (0.035, 0.225), (0.1, 0.262), (0.142, 0.256), (0.138, 0.215), (0.122, 0.165), (0.06, 0.125), (0, 0.115)], 0.004), ([(0, 0.135), (0.06, 0.13), (0.112, 0.128), (0.12, 0.09), (0.098, 0.052), (0.06, 0.036), (0.022, 0.06), (0, 0.09)], 0.009)):
            pts = [(s * x, z) for x, z in shape]
            cut(pts if s < 0 else pts[::-1], y, rust, o, th=0.003, bevel=0.004)
        for x, z, r in ((0.11, 0.222, 0.026), (0.086, 0.083, 0.021)):
            for q, (c, k) in enumerate((("f0cf7a", 1), ("2f3f8f", 0.72), ("7fb4ee", 0.42), ("241a22", 0.24))):
                ball(mat(c, 0.6), 1, (s * x, -0.0035 - 0.0012 * q, z), o, (r * k, 0.0026, r * k), n=22)
        for k in range(3):
            ball(ink, 1, (s * (0.045 + 0.016 * k), -0.0035, 0.222 + 0.009 * k), o, (0.0065, 0.0028, 0.011), n=14)
        tube([(s * 0.006, -0.01, 0.204), (s * 0.024, -0.016, 0.24), (s * 0.04, -0.016, 0.262)], 0.0018, ink, o)
        ball(ink, 0.0044, (s * 0.04, -0.016, 0.263), o, n=10)
        eye(o, (s * 0.0085, -0.02, 0.195), 0.0068)


# --- the things of the meadow and of the river's day


def heap():
    """fallen leaves over whoever hides there"""
    leaves = [mat(c, 0.6) for c in ("e2812e", "f0a83a", "cf5a2c", "f3c04e", "b9602f", "a9a23c")]
    o = group()
    ball(mat("a4552a", 0.9), 1, (0, 0, 0), o, (0.165, 0.12, 0.185), n=30)
    for i in range(900):
        a, z = R.random() * 2 * P, R.random() ** 0.8
        r = math.sqrt(1 - z * z)
        way = Vector((r * math.cos(a), r * math.sin(a), z))
        at = Vector((0.178 * way.x, 0.126 * way.y, 0.192 * way.z + 0.004)) * R.uniform(0.95, 1.05)
        leaf = ball(leaves[i % 6], R.uniform(0.021, 0.033), tuple(at), o, (1, 0.6, 0.12), n=8)
        turn = (way + Vector([R.uniform(-0.55, 0.55) for _ in range(3)])).to_track_quat("Z", "Y")
        leaf.rotation_euler = turn.to_euler()
    for _ in range(46):
        a, far = R.random() * 2 * P, R.uniform(1.0, 1.35)
        leaf = ball(R.choice(leaves), 0.02, (0.178 * far * math.cos(a), 0.126 * far * math.sin(a), 0.005), o, (1, 0.6, 0.12), n=8)
        leaf.rotation_euler = (R.uniform(-0.2, 0.2), R.uniform(-0.2, 0.2), R.random() * 6)


def sign():
    """a board on a post, for a word or a sum among the leaves"""
    o = group(rot=(0, 0, 0))
    cyl(bark, 0.026, 0.62, (0, 0.03, 0.3), o, n=24, bevel=0.004)
    box(wood, (0.7, 0.035, 0.36), (0, 0, 0.44), o, bevel=0.022)
    box(pale, (0.64, 0.02, 0.3), (0, -0.012, 0.44), o, bevel=0.014)
    for x in (-0.29, 0.29):
        ball(mat("6b4a32", 0.5), 0.011, (x, -0.022, 0.55), o, (1, 0.6, 1), n=14)


def loose_leaf():
    o = group((0, 0, 0.05), (0, 0.5, 0.2))
    half = [(0.036 * math.sin(P * t) ** 0.8 * (1 + 0.16 * (i % 2)), 0.1 * t - 0.05) for i, t in enumerate([k / 12 for k in range(1, 12)])]
    outline = [(0, -0.05), *half, (0, 0.056), *[(-x, z) for x, z in reversed(half)]]
    cut(outline, 0, mat("e2812e", 0.6), o, th=0.003, bevel=0.0015)
    vein = mat("b05a26", 0.7)
    tube([(0, -0.006, -0.07), (0, -0.006, 0.045)], 0.0022, vein, o, smooth=False)
    for z in (-0.02, 0.0, 0.02):
        for s in (-1, 1):
            tube([(0, -0.006, z - 0.008), (s * 0.022, -0.006, z + 0.01)], 0.0014, vein, o, smooth=False)


def tree():
    o = group()
    clay(limb((0, 0, 0.02), (0.01, 0, 0.42), 0.06, 0.042, 14) + [((s * 0.055, -0.02, 0.012), 0.035, (1.4, 1, 0.7)) for s in (-1, 1)], bark, o, voxel=0.008)
    for i, (x, y, z, r) in enumerate(((0, 0, 0.72, 0.27), (-0.2, 0.02, 0.56, 0.2), (0.21, 0, 0.58, 0.21), (0.02, -0.12, 0.54, 0.18), (-0.1, -0.06, 0.76, 0.17), (0.13, -0.05, 0.79, 0.16))):
        link(bpy.data.objects.new("leaves", crown(("8fae3f", "9dbb48", "84a53a")[i % 3], i)), o, (x, y, z), (0, 0, i * 1.3), (r, r, r * 0.9))


def house():
    o = group(rot=(0, 0, -0.32))
    plank, trim, red = mat("b9804a", 0.8, bump=0.6, scale=30), mat("f6ecd8", 0.7), mat("b5402e", 0.75, bump=0.4, scale=40)
    box(mat("9a948a", 0.9, bump=0.6, scale=30), (0.56, 0.44, 0.04), (0, 0, 0.02), o, bevel=0.012)
    for i in range(7):
        box(plank, (0.5, 0.38, 0.0455), (0, 0, 0.065 + i * 0.047), o, bevel=0.012)
    cut([(-0.25, 0.375), (0.25, 0.375), (0, 0.6)], 0.0, plank, o, th=0.36, bevel=0.006)
    for s in (-1, 1):
        box(red, (0.4, 0.5, 0.034), (s * 0.147, 0, 0.503), o, (0, s * 0.74, 0), bevel=0.01)
        for k in range(1, 5):
            box(mat("993224", 0.8), (0.007, 0.504, 0.04), (s * 0.0745 * k * 0.98, 0, 0.655 - 0.0682 * k), o, (0, s * 0.74, 0), bevel=0.002)
    box(mat("8a837a", 0.9, bump=0.6, scale=30), (0.075, 0.075, 0.2), (0.14, 0.08, 0.6), o, bevel=0.008)
    front = -0.195
    box(trim, (0.155, 0.02, 0.255), (-0.1, front, 0.165), o, bevel=0.005)
    box(mat("4d7f8c", 0.6), (0.122, 0.02, 0.23), (-0.1, front - 0.008, 0.155), o, bevel=0.005)
    ball(mat("e9b84a", 0.3, metal=0.8), 0.01, (-0.055, front - 0.024, 0.15), o)
    box(trim, (0.15, 0.02, 0.15), (0.115, front, 0.215), o, bevel=0.005)
    box(mat("ffe7a6", 0.2, coat=0.6), (0.12, 0.02, 0.12), (0.115, front - 0.006, 0.215), o, bevel=0.003)
    for size in ((0.12, 0.02, 0.011), (0.011, 0.02, 0.12)):
        box(trim, size, (0.115, front - 0.011, 0.215), o, bevel=0.002)
    ball(trim, 0.034, (0, front + 0.01, 0.465), o, (1, 0.4, 1))


def soup():
    o = group((0, 0, 0.03))
    iron, soup_ = mat("3a3d44", 0.4, metal=0.5, coat=0.4), mat("e07a24", 0.25, coat=0.9)
    clay([((0, 0, 0.085), 0.09, (1.1, 1.1, 0.86))], iron, o)
    cyl(iron, 0.092, 0.026, (0, 0, 0.142), o, n=56, bevel=0.008)
    cyl(soup_, 0.08, 0.01, (0, 0, 0.152), o, n=56, bevel=0.003)
    for i, (x, y, c) in enumerate(((-0.035, -0.03, "e9a12c"), (0.03, -0.04, "6f9e3a"), (0.012, 0.02, "e9a12c"), (-0.03, 0.03, "6f9e3a"), (0.048, 0.012, "f3e2b0"), (-0.002, -0.022, "f3e2b0"))):
        ball(mat(c, 0.4, coat=0.5), 0.0145, (x, y, 0.158), o, (1, 1, 0.6), n=16)
    for s in (-1, 1):
        ring = [(s * (0.098 + 0.03 * math.sin(a)), 0, 0.118 + 0.028 * math.cos(a)) for a in [P * i / 8 for i in range(9)]]
        tube(ring, 0.0075, iron, o)
    for a in (0.5, 2.6, 4.7):
        cyl(iron, 0.014, 0.05, (0.055 * math.cos(a), 0.055 * math.sin(a), 0.0), o, r2=0.01, n=14)
    tube([(0.02, 0.01, 0.15), (0.06, 0.03, 0.25)], 0.0085, wood, o, smooth=False)


def train():
    """a small steam engine; it heads left"""
    o = group((0, 0, 0.02), (0, 0, 0.16))
    red, green, brass, iron = mat("c03a2c", 0.4, coat=0.6), mat("2a6b52", 0.4, coat=0.6), mat("e2ad45", 0.3, metal=0.8), mat("2f3138", 0.5, metal=0.3)
    box(iron, (0.42, 0.13, 0.03), (0, 0, 0.066), o, bevel=0.008)
    cyl(green, 0.062, 0.24, (-0.075, 0, 0.148), o, (0, P / 2, 0), n=48, bevel=0.01)
    cyl(iron, 0.064, 0.024, (-0.196, 0, 0.148), o, (0, P / 2, 0), n=48, bevel=0.006)
    for x in (-0.13, -0.05, 0.03):
        cyl(brass, 0.0645, 0.012, (x, 0, 0.148), o, (0, P / 2, 0), n=48, bevel=0.003)
    box(red, (0.13, 0.15, 0.17), (0.125, 0, 0.165), o, bevel=0.01)
    box(iron, (0.17, 0.18, 0.024), (0.125, 0, 0.26), o, bevel=0.01)
    box(mat("ffe7a6", 0.2, coat=0.6), (0.075, 0.156, 0.066), (0.125, 0, 0.203), o, bevel=0.006)
    cyl(iron, 0.021, 0.085, (-0.14, 0, 0.24), o, r2=0.028, n=30, bevel=0.004)
    cyl(red, 0.034, 0.018, (-0.14, 0, 0.283), o, n=30, bevel=0.005)
    ball(brass, 0.026, (-0.045, 0, 0.214), o, (1, 1, 1.1))
    ball(glow("ffe9b0", 3), 0.016, (-0.211, 0, 0.17), o, (0.6, 1, 1))
    for s in (-1, 1):
        for x, r in ((-0.15, 0.036), (-0.06, 0.036), (0.1, 0.05)):
            cyl(iron, r, 0.022, (x, s * 0.074, r), o, (P / 2, 0, 0), n=36, bevel=0.005)
            cyl(red, r * 0.72, 0.026, (x, s * 0.074, r), o, (P / 2, 0, 0), n=36, bevel=0.004)
            cyl(brass, r * 0.22, 0.032, (x, s * 0.074, r), o, (P / 2, 0, 0), n=20, bevel=0.003)
    cut([(-0.205, 0.075), (-0.262, 0.012), (-0.205, 0.012)], 0, red, o, th=0.12, bevel=0.006)


def smoke():
    puff = mat("f6f4ee", 0.95)
    clay([((0, 0, 0.05), 0.036, (1, 1, 0.9)), ((0.04, 0.01, 0.062), 0.028, (1, 1, 1)), ((-0.034, 0, 0.056), 0.026, (1, 1, 1))], puff, group())


def bare(draw, swap):
    """draws with other colours; a colour that `swap` takes away leaves out what is made of it, such as antlers"""
    own = {name: globals()[name] for name in ("mat", "fur", "clay", "tube", "ball")}
    globals().update(
        mat=lambda c, *a, **k: None if swap.get(c, c) is None else own["mat"](swap.get(c, c), *a, **k),
        fur=lambda c: None if swap.get(c, c) is None else own["fur"](swap.get(c, c)),
        clay=lambda parts, m, *a, **k: m and own["clay"](parts, m, *a, **k),
        tube=lambda at, r, m, *a, **k: m and own["tube"](at, r, m, *a, **k),
        ball=lambda m, *a, **k: m and own["ball"](m, *a, **k),
    )
    try:
        draw()
    finally:
        globals().update(own)


def young(draw, swap=None, spots=False, stripes=False):
    """a young one is its parent in its own colours; `joints.py` gives it a small body, a big head and its spots"""

    def made():
        bare(draw, swap or {})

    made.swap, made.spots, made.stripes = swap or {}, spots, stripes
    return made


def chick(down, back, bill, dark=None):
    """a ball of down with a bill: what the young of ducks and grouse look like"""

    def made():
        o = sitting(size=0.96)
        clay([((0, 0.006, 0.09), 0.078, (1, 1, 0.98)), ((0, -0.012, 0.195), 0.064, (1.04, 1, 0.96)), *limb((0, 0, 0.13), (0, -0.01, 0.17), 0.05, 0.046)], fur(down), o)
        clay([((0, 0.05, 0.1), 0.056, (1.1, 0.8, 1.05)), ((0, 0.018, 0.225), 0.05, (0.8, 0.9, 0.7)), *limb((0, 0.045, 0.14), (0, 0.03, 0.2), 0.034, 0.034)], fur(back), o)
        for s in (-1, 1):
            clay([((s * 0.074, 0.01, 0.096), 0.036, (0.42, 0.95, 1.1))], fur(back), o)
            eye(o, (s * 0.031, -0.067, 0.207), 0.0125)
            if dark:
                clay(limb((s * 0.04, -0.056, 0.206), (s * 0.058, -0.02, 0.212), 0.008, 0.007, 5), fur(dark), o)
            for k in (-1, 0, 1):
                ball(mat(bill, 0.5), 0.0095, (s * 0.032 + k * 0.014, -0.062, 0.008), o, (0.8, 1.7, 0.8), n=14)
        clay([((0, -0.083, 0.184), 0.017, (1.25, 1.3, 0.5))], mat(bill, 0.45, coat=0.4), o)

    return made


YOUNG = {
    "moose-bare": young(lambda: moose(False), {"5c4030": "a4683c", "b7a08a": "d9b48c"}),
    "roe-deer": young(roe_deer, {"8f7a66": "a8683a", "a98a63": None}, spots=True),
    "red-deer": young(red_deer, {"a8623a": "b0703e", "d3b489": None, "7d4427": "b0703e"}, spots=True),
    "boar": young(lambda: boar(False), {"4d3d33": "8a5a34", "7a6353": "c79a68", "fbf3df": None}, stripes=True),
    "wolf": young(wolf, {"7d7f86": "6d6259", "e9e4d8": "c9b9a2"}),
    "fox": young(fox, {"d9561e": "b86a35"}),
    "bear": young(bear, {"7a4a2c": "5f3a24", "d9aa74": "e3c08e"}),
    "lynx": young(lynx, {"c9985f": "d2ab78"}),
    "hare-brown": young(lambda: hare_in_summer()),
    "beaver": young(beaver, {"6e4327": "85532f"}),
    "hedgehog": young(hedgehog, {"5a3a26": "94765a", "6e4a30": "a98a6a", "8a623e": "c4a884"}),
    "badger": young(badger),
    "raccoon-dog": young(raccoon_dog),
    "otter": young(otter, {"6a4a33": "8a6749"}),
    "marten": young(marten, {"6b4327": "8a5c39"}),
    "stoat": young(stoat(False)),
    "mouse": young(mouse, {"8f95a3": "a3a8b3"}),
    "flying-squirrel": young(flying_squirrel),
    "owl": young(owl, {"8a5f3c": "c9c2b6", "6d4629": "b3aa9c", "f0d9b0": "f1ece1", "b98a58": "d6cfc2"}),
    "duck": chick("f2cf5b", "7d6236", "8a6a48", "5b4526"),
    "capercaillie": chick("e9c98a", "a8743f", "8d7f70"),
}
ALL = {
    **{f"young-{name}": draw for name, draw in YOUNG.items()},
    "hedgehog": hedgehog,
    "rabbit": rabbit,
    "frog": frog,
    "mouse": mouse,
    "owl": owl,
    "duck": duck,
    "snail": snail,
    "bear": bear,
    "fox": fox,
    "rooster": rooster,
    "bat": bat,
    "beaver": beaver,
    "moose": moose,
    "moose-bare": moose_in_winter,
    "hare": hare,
    "hare-brown": hare_in_summer,
    "flying-squirrel": flying_squirrel,
    "lynx": lynx,
    "woodpecker": woodpecker,
    "wolf": wolf,
    "boar": boar,
    "roe-deer": roe_deer,
    "marten": marten,
    "tit": tit,
    "bullfinch": bullfinch,
    "badger": badger,
    "raccoon-dog": raccoon_dog,
    "otter": otter,
    "stoat": stoat(False),
    "stoat-white": stoat(True),
    "mole": mole,
    "red-deer": red_deer,
    "capercaillie": capercaillie,
    "raven": raven,
    "jay": jay,
    "crane": crane,
    "cuckoo": cuckoo,
    "crossbill": crossbill,
    "hawk": hawk,
    "adder": adder,
    "lizard": lizard,
    "ant": ant,
    "ladybird": ladybird,
    "butterfly": butterfly,
    "magpie-1": magpie(1),
    "heap": heap,
    "leaf": loose_leaf,
    "sign": sign,
    "tree": tree,
    "house": house,
    "soup": soup,
    "train": train,
    "smoke": smoke,
}
# Those that blink, look round and call, and those that go: `-walk` or `-fly` to the left, with `-right` to the right.
LIVELY = ("hedgehog", "rabbit", "frog", "mouse", "owl", "duck", "snail", "bear", "fox", "rooster")
FOREST = (
    "beaver", "hare", "hare-brown", "moose", "moose-bare", "flying-squirrel", "lynx", "woodpecker",
    "wolf", "boar", "roe-deer", "marten", "tit", "bullfinch", "badger", "raccoon-dog",
    "otter", "stoat", "stoat-white", "mole", "red-deer", "capercaillie", "raven", "jay",
    "cuckoo", "crossbill", "hawk", "crane", "adder", "lizard", "ant", "ladybird", "butterfly",
)
WALKERS = ("beaver", "otter", "hare", "hare-brown", "moose", "moose-bare", "lynx", "wolf", "boar", "roe-deer", "red-deer", "marten")
FLYERS = ("owl", "woodpecker", "tit", "bullfinch", "raven", "jay", "cuckoo", "crossbill", "crane")
# Who is given something to eat in the camps, beside the squirrel; the others there live on animals.
EATERS = (
    "bear", "rabbit", "hedgehog", "owl", "fox", "frog", "moose", "badger", "roe-deer", "mole", "boar", "beaver", "otter",
    "raccoon-dog", "red-deer", "capercaillie", "woodpecker", "raven", "jay", "duck", "mouse",
)
# Of each strip: whose it is, whether it goes, and whether to the right (joints.py has what it does).
LIVING = {
    **{name: (name, False, False) for name in (*LIVELY, *FOREST)},
    **{f"{name}-right": (name, False, True) for name in LIVELY},
    **{f"{name}-walk": (name, True, False) for name in ("hedgehog", "frog", "bear", "fox", "mouse", "duck", *WALKERS)},
    **{f"{name}-walk-right": (name, True, True) for name in (*LIVELY, *WALKERS)},
    **{f"{name}-fly{way}": (name, "fly", bool(way)) for name in FLYERS for way in ("", "-right")},
    "squirrel": ("squirrel", False, False),
    "squirrel-right": ("squirrel", False, True),
    "squirrel-oops": ("squirrel", False, False),
    "squirrel-walk": ("squirrel", True, False),
    "squirrel-walk-right": ("squirrel", True, True),
    "bat": ("bat", True, False),
    "magpie": ("magpie", True, False),
    # Those in the camps eat, each to the side it faces there.
    **{f"{name}-eat": (name, "eat", False) for name in EATERS},
    "squirrel-right-eat": ("squirrel", "eat", True),
    # The young look one way and run both.
    **{f"young-{name}": (f"young-{name}", False, False) for name in YOUNG},
    **{f"young-{name}-walk": (f"young-{name}", True, False) for name in YOUNG},
    **{f"young-{name}-walk-right": (f"young-{name}", True, True) for name in YOUNG},
}
# Of the pictures larger than 240 by 240 units: width, height, share of the scale, and how high the camera looks.
SIZES = {"tree": (520, 560, 0.75, 0.36), "house": (420, 420, 0.8, 0.24), "heap": (320, 240, 1, 0.1), "sign": (240, 240, 1, 0.3), "train": (300, 240, 1, 0.1)}
# These fly or go by the river, where no ground lies right under them.
AIRY = ("bat", "magpie", "leaf", "smoke")

# A living one stands on its mark in a picture wide enough for its antlers and its shadow.
ROOM = (340, 300, 0.19)
YOUNG_ROOM = (230, 200, 0.12)

if __name__ == "__main__":  # objects.py draws some of these too
    import joints

    OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
    for name in PIECES or {**ALL, **LIVING}:
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o)
        R.seed(4)
        frames, pose, walks, mark = (), None, False, {}
        if name in LIVING:
            who, walks, right = LIVING[name]
            young = YOUNG.get(who.removeprefix("young-")) if who.startswith("young-") else None
            hands = ("oops" if "oops" in name else "happy") if who == "squirrel" else None
            draw = joints.squirrel(hands) if hands else magpie if who == "magpie" else ALL[who]
            frames, pose, ground = joints.acting(who.removeprefix("young-"), walks, right, draw, young, hands)
            w, h, up = YOUNG_ROOM if young else ROOM
            part = 1 if who == "squirrel" else 2 / 3  # a strip is drawn at 2 pixels a unit where a single picture has 3; the squirrel is small and shown large
            mark = {"goes": round(ground * PER_UNIT, 1), "rises": 0 if walks == "fly" else len(frames) - joints.CYCLE} if walks and walks != "eat" else {"rests": True}
        else:
            ALL[name]()
            w, h, part, up = SIZES.get(name, (240, 240, 1, 0.1))
        stands, flies = not name.startswith(AIRY), walks == "fly"
        if stands and not flies:
            catch_shadows()
        elif not stands:  # its point is the middle of the picture
            up = 0.1
        flat_camera(w, h, PER_UNIT, PITCH, (0, 0, up))
        sky()
        scale = float(SCALE) * part
        cycles(int(SAMPLES), round(w * scale), round(h * scale))
        sc.view_settings.exposure = 0.42
        sc.render.film_transparent = True
        alive.shoot_all(os.path.join(os.path.abspath(OUT), f"{name}.png"), frames, pose)
        if walks == "eat":  # where what it holds is, in units; one that bows has it before its nose, which pack.py sees
            pose(joints.BITE)
            held = joints.paw_at(pose.body) * PER_UNIT if who in joints.HOLDS else None
            a = math.radians(PITCH)
            mark = {"rests": True, "bites": joints.BITE, "right": right, "holds": held and [(-held.x if right else held.x), -(held.z * math.cos(a) + held.y * math.sin(a))]}
        # For pack.py: where in the picture the ground is, under its middle, in units.
        with open(os.path.join(os.path.abspath(OUT), f"{name}.json"), "w") as marks:
            json.dump({"share": part, "ground": up * PER_UNIT * math.cos(math.radians(PITCH)) if stands else None, **({"airy": True} if flies else {}), **mark}, marks)
        print("drawn", name, flush=True)
