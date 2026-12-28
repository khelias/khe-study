"""Tähistaevas at night: `camp`, the clearing under the sky, `owl` by its fire, and the ten figures that go home to their
stars, each as glass (NAME-glass) and alive (NAME, in frames):
Blender -b --python art/stars.py -- OUT_DIR SAMPLES SCALE PIECE...
A figure is modelled on the plane of its own stars, in the game's tangent plane (`sky/frame.ts`): a unit is a tenth of
a degree and a hundred of them a Blender unit. POINTS are those stars, in the order of the game's lines, as
`stars.json` has them (art/README.md)."""

import json
import math
import os
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import alive  # noqa: E402
import joints  # noqa: E402
from animals import owl  # noqa: E402
from scenery import (  # noqa: E402
    bark,
    black,
    brass,
    catch_shadows,
    clay,
    dark_wood,
    flat_camera,
    group,
    haze,
    lerp,
    limb,
    painted,
    pale,
    rippled,
    rough,
    sheet,
    smooth,
    spruce,
    wood,
)
from kit import ball, clamp, cut, cyl, cycles, empty, glow, lamp, lin, link, mat, sc, shoot, surroundings, tube  # noqa: E402

OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
OUT, SCALE = os.path.abspath(OUT), float(SCALE)
POINTS = json.loads(Path(__file__).with_name("stars.json").read_text())
P = math.pi
R = random.Random(5)
FRAMES = 4  # rest, halfway, all the way and a blink; the game plays them there and back
GLASS = None

white = mat("f7f5ee", 0.7, bump=0.2, scale=60)
gold = mat("f7c244", 0.3, 0.45)
skin = mat("f6cda6", 0.75)
red = mat("b9333a", 0.75, bump=0.2, scale=90)
blue = mat("3d66ad", 0.75, bump=0.2, scale=90)
linen = mat("efe6d2", 0.85, bump=0.25, scale=90)
brown = mat("6d4a33", 0.8, bump=0.2, scale=90)
straw = mat("e6b95a", 0.8, bump=0.3, scale=90)
beak = mat("ee8a2c", 0.45, coat=0.4)


# --- what a figure is made of; as glass every part is the one material


def m(material):
    return GLASS or material


def V(p, y=0.0):
    """a place on the figure's plane; a smaller y is nearer the eye"""
    return Vector((p[0] / 100, y, -p[1] / 100))


def soft(o, parts, material, voxel=0.008):
    clay(parts, m(material), o, voxel)


def bone(a, b, r0, r1, n=24, flat=1.0):
    return [(at, r, (1, flat, 1)) for at, r, _ in limb(a, b, r0, r1, n)]


def eyes(o, at, half, r, blink, along=Vector((1, 0, 0))):
    if GLASS:
        return
    for s in (-1, 1):
        p = Vector(at) + along * half * s
        ball(black, r, tuple(p), o, (0.95, 0.6, 0.18 if blink else 1.15))
        if not blink:
            ball(glow("ffffff", 2), r * 0.32, tuple(p + Vector((-r * 0.3, -r * 0.66, r * 0.42))), o, n=12)


def feather(o, material, at, way, long, wide, y):
    f = ball(m(material), 1, (0, 0, 0), o, (long, 0.022, wide), n=28)
    f.rotation_euler = (0, -math.atan2(way.z, way.x), 0)
    f.location = Vector(at) + way * long * 0.8 + Vector((0, y, 0))


def wing(o, material, root, bow, tip, back, long=0.185, count=15):
    """a bent arm with a row of long feathers behind it and short ones over them"""
    line = [root.lerp(bow, t) * (1 - t) + bow.lerp(tip, t) * t for t in np.linspace(0, 1, 60)]
    soft(o, [(tuple(q), 0.085 - 0.055 * k / 59, (1, 0.7, 1)) for k, q in enumerate(line)], material)
    out = (tip - bow).normalized()
    for k in range(count):
        t = k / (count - 1)
        way = (back * (1 - 0.45 * t) + out * 0.75 * t**1.6).normalized()
        feather(o, material, line[int(8 + t * 50)], way, long - 0.05 * t, 0.046, 0.02 + 0.003 * (k % 2))
    for k in range(10):
        t = k / 9
        feather(o, material, line[int(6 + t * 44)], back, long * (0.55 - 0.16 * t), 0.04, -0.012)


def doll(at, angle, tall, shirt, legs, hair, wave=0.0, blink=0, side=1, skirt=None):
    """a child with its head at `at` and its feet `tall` away, turned by `angle` from standing"""
    o = group(tuple(at), (0, angle, 0), tall)
    head = Vector((0, -0.02, 0))
    soft(o, [((0, 0, 0.0), 0.15, (1, 0.95, 1.02))], skin, 0.007)
    soft(o, [((0, 0.035, 0.035), 0.156, (1.05, 0.95, 1.0)), ((0, -0.045, 0.115), 0.075, (1.6, 0.9, 0.6))], hair, 0.007)
    eyes(o, head + Vector((0, -0.135, -0.012)), 0.052, 0.021, blink)
    if not GLASS:
        for s in (-1, 1):
            ball(mat("f0a08a", 0.8), 0.022, (s * 0.09, -0.122, -0.052), o, (1, 0.5, 0.7))
    soft(o, bone((0, 0, -0.2), (0, 0, -0.5), 0.095, 0.125 if skirt else 0.105), shirt)
    for s in (-1, 1):
        if skirt is None:
            soft(o, bone((s * 0.055, 0, -0.5), (s * 0.085, 0, -0.93), 0.066, 0.052), legs)
        soft(o, [((s * 0.09, -0.03, -0.965), 0.058, (1, 1.35, 0.7))], brown)
        lift = wave if s == side else 0.0
        hand = Vector((s * (0.3 - 0.02 * lift), -0.03, -0.36 + 0.42 * lift))
        soft(o, bone((s * 0.075, 0, -0.23), hand, 0.048, 0.038), shirt)
        soft(o, [(tuple(hand), 0.045, (1, 1, 1))], skin)
    if skirt:
        soft(o, bone((0, 0, -0.5), (0, 0, -0.84), 0.13, 0.2, flat=0.7), skirt)
    return o


# --- the figures; `k` goes from 0 to 1 as they move, `blink` shuts their eyes


def cart(points, k, bowl, shaft, wheels):
    """a wagon: `bowl` its box from the joint of the shaft round, `shaft` the stars before it"""
    o = group()
    joint, low, far, high = (points[i] for i in bowl)
    n = 5
    for i in range(n):
        t0, t1 = i / n + 0.012, (i + 1) / n - 0.012
        q = [V(joint).lerp(V(low), t0), V(high).lerp(V(far), t0), V(high).lerp(V(far), t1), V(joint).lerp(V(low), t1)]
        cut([(v.x, v.z) for v in q], 0, m(wood if i % 2 else pale), o, th=0.03, bevel=0.006)
    for p, q in ((joint, low), (high, far), (joint, high), (low, far)):
        tube([V(p, -0.05), V(q, -0.05)], 0.024, m(dark_wood), o, smooth=False)
    pole = [points[i] for i in shaft] + [joint]
    tube([V(p, -0.02) for p in pole], 0.026, m(dark_wood), o, smooth=False)
    first = V(pole[0], -0.02)
    across = (V(pole[1]) - V(pole[0])).normalized().cross(Vector((0, 1, 0))) * 0.17
    tube([first - across, first + across], 0.02, m(pale), o, smooth=False)
    a, b = V(low), V(far)
    middle = (V(joint) + V(low) + V(far) + V(high)) / 4
    out = (b - a).cross(Vector((0, 1, 0))).normalized()
    if out.dot((a + b) / 2 - middle) < 0:
        out = -out
    r = wheels
    for t in (0.2, 0.86):
        w = group(tuple(a.lerp(b, t) + out * r * 0.85 + Vector((0, -0.1, 0))), (P / 2, 0, 0), 1, o)
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=r * 0.13, major_segments=60)
        rim = bpy.context.object
        rim.data.materials.append(m(dark_wood))
        rim.parent, rim.location = w, (0, 0, 0)
        for face in rim.data.polygons:
            face.use_smooth = True
        cyl(m(brass), r * 0.23, 0.07, (0, 0, 0), w)
        for i in range(4):
            turn = i * P / 4 + 0.2 + k * P / 6
            c, s = math.cos(turn) * r * 0.95, math.sin(turn) * r * 0.95
            tube([(-c, -s, 0), (c, s, 0)], r * 0.075, m(pale), w, smooth=False)


def ursa_major(p, k, blink):
    cart(p, k, (3, 4, 5, 6), (0, 1, 2), 0.185)


def ursa_minor(p, k, blink):
    cart(p, k, (3, 6, 5, 4), (0, 1, 2), 0.15)


def cygnus(p, k, blink):
    """a swan along the Milky Way: Deneb the tail, Sadr the breast, Albireo the head"""
    o = group()
    a, b, c, d = V(p[0]), V(p[1]), V(p[2]), V(p[3])
    nape = V((70, 86))
    on = (b - a).normalized()
    skull = V((84, 94))
    parts = bone(a + on * 0.08, a.lerp(b, 0.55), 0.05, 0.15, 30) + bone(a.lerp(b, 0.5), b.lerp(c, 0.35), 0.155, 0.095, 40)
    parts += bone(b.lerp(c, 0.3), c, 0.10, 0.056, 40) + bone(c, nape, 0.056, 0.046, 50) + bone(nape, skull, 0.05, 0.082, 16)
    soft(o, parts, white)
    for deg in (-22, -8, 8, 22):
        feather(o, white, a + on * 0.16, Matrix.Rotation(math.radians(deg), 3, "Y") @ -on, 0.14, 0.045, 0.02)
    for tip, bow in ((p[4], (-74, 6)), (p[5], (8, -68))):
        # the beat: the tips come back a little, the shoulders stay
        wing(o, white, b, V(bow) - on * 0.10 * k, V(tip) - on * 0.26 * k, -on)
    way = (d - nape).normalized()
    soft(o, bone(skull + way * 0.06, skull + way * 0.19, 0.042, 0.017, 14), beak, 0.005)
    if not GLASS:
        soft(o, bone(skull + way * 0.05, skull + way * 0.07, 0.05, 0.043, 4), black, 0.005)
    eyes(o, skull + Vector((-0.005, -0.074, 0.02)), 0.0, 0.017, blink)


def cassiopeia(p, k, blink):
    """the queen on her throne: the W is the top of its back"""
    o = group()
    a, b = V(p[0]), V(p[4])
    along = (b - a).normalized()
    down = along.cross(Vector((0, 1, 0))).normalized()
    if down.z > 0:
        down = -down
    back = [V(q, 0.06) for q in p] + [b + down * 0.62, a + down * 0.72]
    cut([(q.x, q.z) for q in back], 0.06, m(red), o, th=0.035, bevel=0.012)
    tube([V(q, 0.02) for q in p], 0.034, m(gold), o, smooth=False)
    for q, end in ((a, 1.12), (b, 1.02)):
        tube([q + Vector((0, 0.02, 0)), q + down * end + Vector((0, 0.02, 0))], 0.034, m(gold), o, smooth=False)
    seat = a.lerp(b, 0.5) + down * 0.74
    soft(o, bone(seat - along * 0.5 + Vector((0, -0.05, 0)), seat + along * 0.5 + Vector((0, -0.05, 0)), 0.09, 0.09, 40), red)
    for s in (-1, 1):
        arm = seat + along * s * 0.6
        tube([arm - down * 0.22 + Vector((0, 0.04, 0)), arm - down * 0.22 + Vector((0, -0.2, 0))], 0.035, m(gold), o, smooth=False)
        tube([arm - down * 0.22 + Vector((0, -0.18, 0)), arm + down * 0.33 + Vector((0, -0.18, 0))], 0.03, m(gold), o, smooth=False)
    upright = math.atan2(-down.x, -down.z)
    queen = doll(seat - down * 0.47 + Vector((0, -0.12, 0)), upright, 0.72, blue, blue, brown, wave=k, blink=blink, skirt=blue)
    for i in range(5):
        x = (i - 2) * 0.055
        tube([(x, -0.04, 0.12), (x * 1.25, -0.045, 0.235 - 0.02 * abs(i - 2))], 0.017, m(gold), queen, smooth=False)


def orion(p, k, blink):
    """the thresher: the red belt is the three stars, over one shoulder the flail, in the other hand the rake"""
    o = group()
    left, right, head = V(p[0]), V(p[1]), V(p[7])
    belt = [V(p[i], -0.13) for i in (2, 4, 3)]
    chest, waist = left.lerp(right, 0.5), belt[1].copy()
    waist.y = 0
    soft(o, bone(left + Vector((0.06, 0, -0.03)), right - Vector((0.06, 0, 0.03)), 0.11, 0.11) + bone(chest, waist, 0.19, 0.15, 40, 0.75), linen)
    soft(o, bone(belt[0] + Vector((-0.03, 0.05, -0.02)), belt[2] + Vector((0.05, 0.05, 0.02)), 0.06, 0.06, 20), red)
    for hip, foot in ((belt[0], V(p[5])), (belt[2], V(p[6]))):
        start = Vector((hip.x, 0, hip.z - 0.04))
        soft(o, bone(start, foot + Vector((0, 0, 0.05)), 0.115, 0.07, 40), brown)
        soft(o, [((foot.x, -0.05, foot.z), 0.085, (1.1, 1.5, 0.7))], dark_wood)
    skull = head + Vector((0, 0, 0.03))
    soft(o, [(tuple(skull), 0.155, (1, 0.95, 1.02))], skin)
    soft(o, [(tuple(skull + Vector((0, -0.03, -0.088))), 0.13, (1.08, 0.98, 0.92))], straw)
    ball(m(skin), 0.03, tuple(skull + Vector((0, -0.158, -0.038))), o)
    soft(o, bone(skull + Vector((-0.24, 0.0, 0.07)), skull + Vector((0.24, 0.0, 0.07)), 0.035, 0.035, 30) + [(tuple(skull + Vector((0, 0.01, 0.12))), 0.135, (1, 1, 0.75))], straw)
    eyes(o, skull + Vector((0, -0.14, -0.005)), 0.055, 0.02, blink)
    hand = V((-92, -96), -0.06)
    soft(o, bone(left, hand, 0.085, 0.055), linen)
    soft(o, [(tuple(hand), 0.065, (1, 1, 1))], skin)
    top = hand + Vector((-0.10, 0, 0.62))
    tube([hand + Vector((0.05, 0, -0.32)), top], 0.022, m(pale), o, smooth=False)
    swing = Vector((math.cos(0.5 - 1.5 * k), 0, math.sin(0.5 - 1.5 * k))) * -1
    ball(m(brass), 0.035, tuple(top), o)
    tube([top + swing * 0.05, top + swing * 0.42], 0.04, m(dark_wood), o, smooth=False)
    grip = V((78, 2), -0.06)
    soft(o, bone(right, grip, 0.085, 0.055), linen)
    soft(o, [(tuple(grip), 0.065, (1, 1, 1))], skin)
    foot, high = grip + Vector((0.05, 0, -0.85)), grip + Vector((-0.02, 0, 0.95))
    tube([foot, high], 0.022, m(pale), o, smooth=False)
    tube([high + Vector((-0.24, 0, 0)), high + Vector((0.24, 0, 0))], 0.024, m(dark_wood), o, smooth=False)
    for i in range(6):
        x = high + Vector((-0.2 + 0.08 * i, 0, 0))
        tube([x, x + Vector((0, 0, 0.11))], 0.013, m(dark_wood), o, smooth=False)


def lyra(p, k, blink):
    """a lyre on the four stars that make its frame; Vega is its jewel"""
    o = group()
    tl, tr, br, bl = V(p[5]), V(p[2]), V(p[3]), V(p[4])
    down = ((bl - tl) + (br - tr)).normalized()
    side = (tr - tl).normalized()
    soft(o, bone(bl + down * 0.01, br + down * 0.01, 0.056, 0.056, 60), wood, 0.004)
    for s, low, high in ((-1, bl, tl), (1, br, tr)):
        out = side * s
        tube([low, low.lerp(high, 0.35) + out * 0.085, high + out * 0.03, high - down * 0.10 + out * 0.075, high - down * 0.13 + out * 0.03], 0.021, m(gold), o)
    tube([tl - side * 0.05, tr + side * 0.05], 0.016, m(dark_wood), o, smooth=False)
    for i in range(5):
        a, b = tl.lerp(tr, (i + 0.5) / 5), bl.lerp(br, (i + 0.5) / 5)
        shake = side * 0.012 * (1 if i % 2 else -1) * k
        tube([a + Vector((0, -0.02, 0)), a.lerp(b, 0.5) + shake * 2 + Vector((0, -0.03, 0)), b + Vector((0, -0.05, 0))], 0.0042, m(glow("ffe9a8", 1.6)), o)
    tube([tr + side * 0.05, V(p[1]), V(p[0])], 0.012, m(gold), o)
    ball(m(mat("9fd4ff", 0.08, coat=1)), 0.036, tuple(V(p[0])), o)


def pegasus(p, k, blink):
    """a winged horse whose shoulder, rump and hooves are the great square"""
    o = group()
    hoof, breast, rump, heel = V(p[0]), V(p[1]), V(p[2]), V(p[3])
    coat = mat("f3efe6", 0.75, bump=0.2, scale=70)
    mane = mat("8fb1de", 0.7, bump=0.4, scale=70)
    a, b = rump + Vector((0.1, 0, -0.16)), breast + Vector((-0.1, 0, -0.2))
    soft(o, bone(a, b, 0.27, 0.27, 40, 0.8) + bone(b, breast + Vector((0.16, 0, 0.26)), 0.2, 0.12, 30, 0.8), coat, 0.011)
    skull = breast + Vector((0.22, -0.02, 0.42))
    nod = Vector((0.02 * k, 0, -0.03 * k))
    soft(o, [(tuple(skull + nod), 0.165, (1, 0.85, 1))] + bone(skull + nod, skull + nod + Vector((0.24, -0.02, -0.12)), 0.13, 0.10, 20), coat)
    for s in (0, 1):
        soft(o, bone(skull + nod + Vector((-0.07 + 0.09 * s, 0.03 - 0.07 * s, 0.13)), skull + nod + Vector((-0.09 + 0.1 * s, 0.03 - 0.07 * s, 0.27)), 0.042, 0.012, 10), coat)
    eyes(o, skull + nod + Vector((0.06, -0.142, 0.03)), 0.0, 0.026, blink)
    if not GLASS:
        ball(mat("e6a99c", 0.8), 0.018, tuple(skull + nod + Vector((0.27, -0.10, -0.11))), o)
    crest = [(tuple(skull + nod + Vector((-0.08 - 0.035 * i, 0.03, 0.17 - 0.105 * i))), 0.095, (0.9, 0.7, 1.1)) for i in range(7)]
    soft(o, crest, mane)
    soft(o, bone(rump + Vector((-0.1, 0, -0.05)), rump + Vector((-0.3, 0, -0.42 + 0.08 * k)), 0.085, 0.12, 20) + bone(rump + Vector((-0.3, 0, -0.42 + 0.08 * k)), rump + Vector((-0.24, 0, -0.78 + 0.12 * k)), 0.12, 0.02, 20), mane)
    for top, foot, y in ((b, hoof, -0.09), (b + Vector((-0.2, 0, 0)), hoof + Vector((-0.27, 0, 0.06)), 0.1), (a, heel, -0.09), (a + Vector((0.2, 0, 0)), heel + Vector((0.29, 0, 0.06)), 0.1)):
        t, f = Vector((top.x, y, top.z - 0.08)), Vector((foot.x, y, foot.z))
        soft(o, bone(t, f + Vector((0, 0, 0.08)), 0.115, 0.07, 30), coat)
        soft(o, [(tuple(f + Vector((0, 0, 0.01))), 0.075, (1.05, 1, 0.75))], brown)
    root = Vector((0.12, -0.26, breast.z - 0.02))
    wing(o, coat, root, root + Vector((-0.2, 0, 0.52 - 0.22 * k)), root + Vector((-0.72, 0, 0.82 - 0.6 * k)), Vector((-0.93, 0, -0.37)).normalized(), long=0.25)


def leo(p, k, blink):
    """a lion: the sickle is its mane, Regulus the front paw, Denebola the end of its tail"""
    o = group()
    coat, dark = mat("e3a64a", 0.75, bump=0.25, scale=70), mat("a85a26", 0.8, bump=0.5, scale=60)
    paw, hip, tail, thigh = V(p[0]), V(p[6]), V(p[7]), V(p[8])
    chest = V(p[1]).lerp(V(p[2]), 0.5)
    soft(o, bone(hip + Vector((0.08, 0, -0.18)), chest + Vector((0.0, 0, 0.02)), 0.27, 0.29, 50, 0.8), coat, 0.012)
    for top, foot, y in ((chest, paw, -0.14), (chest + Vector((-0.12, 0, 0)), paw + Vector((-0.34, 0, -0.02)), 0.1), (hip, V((-100, 78)), -0.14), (hip, V((-66, 76)), 0.1)):
        t, f = Vector((top.x, y, top.z - 0.12)), Vector((foot.x, y, foot.z))
        soft(o, bone(t, f, 0.135, 0.09, 30) + [(tuple(f + Vector((0.04, -0.05, -0.02))), 0.095, (1.35, 1.2, 0.7))], coat, 0.010)
    sway = Vector((0, 0, 0.16 * k))
    tube([hip + Vector((-0.12, 0, -0.08)), hip.lerp(tail, 0.35) + Vector((0, 0, 0.16)), hip.lerp(tail, 0.75) + sway, tail + sway * 0.6], 0.038, m(coat), o)
    soft(o, bone(tail + sway * 0.5 + Vector((0.07, 0, 0.0)), tail + sway * 0.6 + Vector((-0.08, 0, 0.02)), 0.09, 0.03, 12), dark)
    face = V((74, -26), -0.2)
    for i in range(16):
        t = i * P / 8 + 0.05 * k
        r = 0.31 + 0.02 * (i % 2)
        soft(o, bone(face + Vector((0, 0.14, 0)), face + Vector((math.cos(t) * r, 0.12, math.sin(t) * r)), 0.14, 0.085, 10), dark, 0.012)
    soft(o, [(tuple(face), 0.225, (1.05, 0.8, 0.98))] + [(tuple(face + Vector((s * 0.055, -0.15, -0.075))), 0.075, (1.1, 0.9, 0.85)) for s in (-1, 1)], coat)
    for s in (-1, 1):
        soft(o, [(tuple(face + Vector((s * 0.17, 0.0, 0.19))), 0.075, (1, 0.7, 1))], coat)
    eyes(o, face + Vector((0, -0.172, 0.045)), 0.085, 0.027, blink)
    if not GLASS:
        ball(mat("5a2f22", 0.4, coat=0.6), 0.032, tuple(face + Vector((0, -0.225, -0.035))), o, (1.3, 0.8, 0.8))


def corona_borealis(p, k, blink):
    """a crown whose rim is the half ring of stars"""
    o = group()
    rim = [V(q) for q in p]
    n = len(rim)
    a, b = rim[0], rim[-1]
    up = Vector((b.z - a.z, 0, a.x - b.x)).normalized()
    if up.dot(rim[3] - a) > 0:
        up = -up
    top = []
    for i in range(n * 2 - 1):
        t = i / (n * 2 - 2)
        q = a.lerp(b, t)
        tip = q + up * (0.24 if i % 2 == 0 else 0.07) + (q - a.lerp(b, 0.5)) * 0.12
        # An outer tip is blunt, or it runs out past its pearl.
        blunt = (b - a).normalized() * 0.05 * ((i == 0) - (i == n * 2 - 2))
        top += [tip, tip + blunt] if i == 0 else [tip + blunt, tip] if blunt.length else [tip]
    cut([(q.x, q.z) for q in rim + top[::-1]], 0.02, m(gold), o, th=0.022, bevel=0.008)
    tube([q + Vector((0, -0.02, 0)) for q in rim], 0.026, m(gold), o, smooth=False)
    for i, q in enumerate([top[0], *top[3:-2:2], top[-1]]):
        ball(m(white), 0.026 + (0.006 * k if i % 2 else 0), tuple(q), o)
    for i, q in enumerate(rim[1:-1]):
        jewel = mat("d8344a", 0.1, coat=1) if i % 2 else mat("4fa3e0", 0.1, coat=1)
        ball(m(jewel), 0.024, tuple(q.lerp(a.lerp(b, (i + 1) / (n - 1)), 0.42) + Vector((0, -0.03, 0))), o, (1, 0.6, 1.2))


def gemini(p, k, blink):
    """two children hand in hand, their heads Castor and Pollux"""
    for head, foot, shirt, legs, hair, side in ((V(p[0]), V(p[4]), red, blue, straw, 1), (V(p[1]), V(p[7]), blue, brown, brown, -1)):
        way = foot - head
        doll(head, math.atan2(-way.x, -way.z), way.length / 1.0, shirt, legs, hair, wave=0.35 + 0.65 * k, blink=blink, side=side)


FIGURES = (ursa_major, ursa_minor, cassiopeia, orion, cygnus, lyra, pegasus, leo, corona_borealis, gemini)
# How far each reaches from its middle, in units, with its creature.
REACH = dict(ursa_major=175, ursa_minor=140, cassiopeia=135, orion=185, cygnus=135, lyra=62, pegasus=175, leo=220, corona_borealis=68, gemini=185)


# --- the camp


def height(x, y):
    h = 0.02 * rough(x, y, 2.4, 3) + 0.10 * math.exp(-(x**2 / 9 + (y + 0.1) ** 2 / 1.6))
    h -= 0.34 * smooth(1.3, 2.6, y) * (1 - smooth(6.5, 8.2, y + 0.5 * math.sin(x * 0.6)))
    return h + 0.9 * smooth(8, 15, y) * (0.7 + rough(x, y, 0.3, 1))


def grass(x, y):
    n = 0.5 + 0.5 * rough(x, y, 1.7, 5) + 0.12 * rough(x, y, 9, 5)
    return lerp(lerp(lin("4d8038"), lin("6f9f3f"), clamp(n * 1.6)), lin("93b84c"), smooth(0.5, 0.85, n))


def telescope(x, y):
    o = group((x, y, height(x, y)), (0, 0, 0.5))
    for a in (0.4, 2.5, 4.6):
        tube([(0, 0, 0.27), (0.15 * math.cos(a), 0.12 * math.sin(a), 0.0)], 0.012, dark_wood, o, smooth=False)
    ball(brass, 0.03, (0, 0, 0.28), o)
    g = group((0, 0, 0.32), (0, 0.75, 0), 1, o)
    navy = mat("2d4f9e", 0.35, coat=0.6)
    cyl(navy, 0.055, 0.26, (0, 0, 0.1), g, bevel=0.006)
    cyl(brass, 0.066, 0.045, (0, 0, 0.235), g, bevel=0.008)
    cyl(navy, 0.04, 0.13, (0, 0, -0.09), g, bevel=0.005)
    cyl(brass, 0.046, 0.03, (0, 0, -0.16), g, bevel=0.006)


def fire(x, y):
    o = empty(None, (x, y, height(x, y)))
    for a in range(4):
        cyl(bark, 0.019, 0.23, (0, 0, 0.025), o, (P / 2, 0, a * 0.8), n=12)
    for a in range(9):
        at = (0.135 * math.cos(a * 0.7), 0.135 * math.sin(a * 0.7), 0.012)
        ball(mat("8d8f8c", 0.9, bump=0.5, scale=20), 0.032, at, o, (1, 1, 0.7), n=14)
    for x, y, h, c, k in ((0, 0, 0.13, "ff5a08", 1.6), (-0.035, -0.01, 0.085, "ff7a12", 1.9), (0.036, -0.01, 0.095, "ff6a0c", 1.8), (0, -0.035, 0.06, "ffb52e", 3)):
        clay(limb((x, y, 0.03), (x * 0.5, y, 0.03 + h), 0.036, 0.004, 9), glow(c, k), o)
    lamp("POINT", o, (0, -0.06, 0.17), 9, (1, 0.55, 0.22), 0.05)


def night(sky, power, sun, sun_colour, way):
    """the whole sky's light and one from far off, which shines the way it is given"""
    surroundings(sky, power)
    return lamp("SUN", None, (0, 0, 5), sun, sun_colour, at=Vector((0, 0, 5)) + Vector(way))


def moonlight():
    night("3a64b4", 0.42, 1.5, (0.62, 0.78, 1), (0.65, 0.55, -0.62)).data.angle = 0.02


OWL_AT = (-0.40, -0.40)


def camp():
    sheet(np.linspace(-14, 14, 420), np.linspace(-2.4, 16, 420), height, grass, painted(0.95, bump=0.5, scale=90))
    sheet(np.linspace(-16, 16, 200), np.linspace(1, 9, 120), lambda x, y: -0.16, lambda x, y: lin("2c6f92"), rippled(painted(0.06)))
    spruces = [spruce(c, i) for i, c in enumerate(("2f6b4a", "3a7a4c", "245a45", "4b8a4e"))]
    done = []
    while len(done) < 1500:
        x, y = R.uniform(-13, 13), R.uniform(-0.6, 14)
        near = y < 1.5
        if near and (abs(x) < 1.25 + 0.2 * y or R.random() < 0.55) or 1.5 <= y < 8.3:
            continue
        if any((x - a) ** 2 + (y - b) ** 2 < 0.05 for a, b in done[-400:]):
            continue
        done.append((x, y))
        s = R.uniform(0.7, 1.2) * (1.55 if near else 1.9)
        link(bpy.data.objects.new("t", R.choice(spruces)), None, (x, y, height(x, y) - 0.03), (0, 0, R.random() * 6), (s, s, s * R.uniform(1, 1.25)))
    for _ in range(1600):
        x, y = R.uniform(-2.2, 2.2), R.uniform(-1.5, 1.3)
        z, h = height(x, y), R.uniform(0.025, 0.06)
        blade = [(x, y, z - 0.01), (x + R.uniform(-0.01, 0.01), y, z + h * 0.6), (x + R.uniform(-0.03, 0.03), y, z + h)]
        tube(blade, 0.0022, mat(R.choice(("6f9f3f", "86ad49", "5c8c3a")), 0.9), None)
    fire(0, -0.42)
    telescope(-0.62, 0.10)
    moonlight()
    night_haze()
    eye_at, looks = Vector((0, -3.15, 0.62)), Vector((0, 0, 1.10))
    cam = bpy.data.cameras.new("camera")
    eye = link(bpy.data.objects.new("camera", cam), None, eye_at)
    eye.rotation_euler = (looks - eye_at).to_track_quat("-Z", "Y").to_euler()
    sc.camera = eye
    cam.sensor_fit, cam.sensor_height, cam.lens = "VERTICAL", 36, 42
    cycles(int(SAMPLES), round(1860 * SCALE), round(924 * SCALE))
    sc.view_settings.exposure = 0.55
    bpy.context.view_layer.update()

    def on_screen(at):
        q = world_to_camera_view(sc, eye, Vector(at))
        return (round((q.x - 0.5) * 1860, 1), round((1 - q.y) * 924, 1))

    foot = (*OWL_AT, height(*OWL_AT))
    (x, y), (_, crown) = on_screen(foot), on_screen((foot[0], foot[1], foot[2] + 0.3))
    flame = on_screen((0, -0.42, height(0, -0.42) + 0.08))
    marks = {"owl": {"x": x, "y": y, "size": round((y - crown) / 0.3, 1)}, "fire": {"x": flame[0], "y": flame[1]}, "horizon": on_screen((0, 1e4, eye_at.z))[1]}
    with open(os.path.join(OUT, "marks.json"), "w") as f:
        json.dump(marks, f)


def night_haze():
    haze(5, 19, 0.8)
    for material in bpy.data.materials:
        for node in material.node_tree.nodes if material.node_tree else ():
            if node.type == "EMISSION":
                node.inputs[0].default_value, node.inputs[1].default_value = lin("3f6f9e"), 1


def night_owl():
    frames, pose, _ = joints.acting("owl", False, True, owl)
    flat_camera(200, 200, 230, 8, (0, 0, 0.17))
    catch_shadows()
    moonlight()
    lamp("POINT", None, (0.42, -0.2, 0.2), 5, (1, 0.55, 0.22), 0.05)
    cycles(int(SAMPLES), round(200 * SCALE), round(200 * SCALE))
    sc.view_settings.exposure = 0.55
    return frames, pose


def glass():
    """a figure not yet at home: only its rim shines"""
    material = bpy.data.materials.new("glass")
    material.use_nodes = True
    nt = material.node_tree
    nt.nodes.clear()
    face, ramp, shine, clear, mix, out = (
        nt.nodes.new("ShaderNode" + k)
        for k in ("LayerWeight", "ValToRGB", "Emission", "BsdfTransparent", "MixShader", "OutputMaterial")
    )
    face.inputs[0].default_value = 0.45
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.05, (0.16, 0.16, 0.16, 1)
    e[1].position, e[1].color = 0.85, (0.95, 0.95, 0.95, 1)
    shine.inputs[0].default_value = lin("bfe0ff")
    join = nt.links.new
    join(face.outputs["Facing"], ramp.inputs[0])
    join(ramp.outputs[0], mix.inputs[0])
    join(clear.outputs[0], mix.inputs[1])
    join(shine.outputs[0], mix.inputs[2])
    join(mix.outputs[0], out.inputs[0])
    return material


def figure(draw, k=0.0, blink=0):
    draw(POINTS[draw.__name__], k, blink)
    reach = REACH[draw.__name__] / 100
    cam = bpy.data.cameras.new("flat")
    cam.type, cam.ortho_scale = "ORTHO", 2 * reach
    sc.camera = link(bpy.data.objects.new("flat", cam), None, (0, -10, 0), (P / 2, 0, 0))
    night("6f95d8", 0.55, 2.6, (1, 0.86, 0.62), (0.5, 0.75, -0.55))
    cycles(int(SAMPLES), round(300 * SCALE), round(300 * SCALE))
    sc.view_settings.exposure = 0.8


def clear():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "reach.json"), "w") as f:
        json.dump(REACH, f)
    names = {f.__name__: f for f in FIGURES}
    for name in PIECES or ["camp", "owl", *names, *(f"{n}-glass" for n in names)]:
        clear()
        R.seed(5)
        png = os.path.join(OUT, f"{name}.png")
        who, _, as_glass = name.partition("-")
        if name == "camp":
            camp()
            sc.render.film_transparent = True
            shoot(png)
        elif name == "owl":
            frames, pose = night_owl()
            sc.render.film_transparent = True
            alive.shoot_all(png, frames, pose)
        elif as_glass:
            GLASS = glass()
            figure(names[who])
            sc.render.film_transparent = True
            shoot(png)
            GLASS = None
        else:
            for i in range(FRAMES):
                clear()
                figure(names[who], (0, 0.5, 1, 0)[i], i == 3)
                sc.render.film_transparent = True
                shoot(png.replace(".png", f"@{i}.png"))
        print("drawn", name, flush=True)
