"""What makes a drawn animal alive: its solid model is bent frame by frame, so that it blinks, looks round, sings and
walks. A script draws the frames as NAME@0.png, NAME@1.png and so on, and pack.py lays them side by side
(art/README.md). `src/engine/alive.ts` says which frame shows when, so the order here is its order too."""

import math

import bpy
import numpy as np
from mathutils import Matrix

from scenery import black
from kit import ball, glow, mat, sc, shoot

TAU = 2 * math.pi
SIDE = ("snail", "duck", "rooster")  # built facing -x; the others face -y
HOPS = ("rabbit", "hare", "hare-brown", "frog")
# Where the head turns: how far forward and how high.
NECK = {
    "duck": (0.085, 0.15),
    "rooster": (0.065, 0.19),
    "snail": (0.115, 0.05),
    "frog": (0.024, 0.11),
    "hedgehog": (0.02, 0.06),
    "owl": (0.006, 0.15),
}
MOUTH = {
    "bear": ((0, -0.099, 0.171), (0.017, 0.009, 0.013)),
    "mouse": ((0, -0.104, 0.172), (0.011, 0.008, 0.01)),
    "frog": ((0, -0.087, 0.113), (0.032, 0.009, 0.013)),
    "duck": ((-0.146, 0, 0.17), (0.026, 0.017, 0.007)),
    "rooster": ((-0.124, 0, 0.231), (0.018, 0.008, 0.006)),
    "owl": ((0, -0.088, 0.163), (0.012, 0.008, 0.012)),
}
# The frog's and the owl's big eyes close as the black ones do.
LIGHT = glow("ffffff", 2).name.split(".")[0]  # each eye has its own of this name
YOLK = [mat("f5b52a", 0.25, coat=0.9), mat("f6e27a", 0.3, coat=0.8)]

POSES = [
    dict(),
    dict(blink=1),
    dict(look=0.22),
    dict(look=0.42),
    dict(look=0.55),
    dict(look=-0.22),
    dict(look=-0.42),
    dict(look=-0.55),
    dict(sing=0.5),
    dict(sing=1),
]
BLINK = POSES[:2]
STEPS = [dict(walk=k / 8) for k in range(8)]


def up(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def head(name, f, z):
    """how far a point belongs to the head: `f` is how far forward it is, `z` how high"""
    if name == "duck":
        return up(0.125, 0.165, z) * up(0.02, 0.05, f)
    if name == "rooster":
        return up(0.165, 0.215, z) * up(-0.02, 0.03, f)
    if name == "snail":
        return up(0.04, 0.09, z) * up(0.07, 0.1, f)
    if name == "hedgehog":
        return up(0.02, 0.09, f)
    if name == "frog":
        return up(0.085, 0.13, z)
    if name in ("beaver", "moose", "moose-bare", "boar", "mole", "red-deer"):  # its teeth or its long nose hang lower than the rest
        return np.maximum(up(0.14, 0.175, z), up(0.074, 0.088, f) * up(0.1, 0.118, z))
    if name in ("squirrel", "flying-squirrel", "capercaillie"):  # its tail stands behind the head
        return up(0.14, 0.175, z) * up(-0.075, -0.045, f)
    return up(0.14, 0.175, z)


def turn(a, b, angle, ca, cb):
    co, si = np.cos(angle), np.sin(angle)
    return ca + (a - ca) * co - (b - cb) * si, cb + (a - ca) * si + (b - cb) * co


def bake(name, root):
    """one mesh per material, in the model's own measures, and what the bending needs to know of each point"""
    if name in MOUTH:
        ball(mat("a83a34", 0.6), 1, MOUTH[name][0], root, MOUTH[name][1], n=20).name = "mouth"
    if name == "duck":
        for s in (-1, 1):
            ball(mat("e9a12c", 0.5), 1, (-0.01, s * 0.035, 0.007), root, (0.034, 0.024, 0.007), n=16).name = "foot"
    bpy.context.view_layer.update()
    graph, back = bpy.context.evaluated_depsgraph_get(), root.matrix_world.inverted()
    found = {}
    for o in list(sc.collection.objects):
        if o.type not in ("MESH", "CURVE"):
            continue
        me = o.evaluated_get(graph).to_mesh()
        m = o.data.materials[0]
        v = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get("co", v)
        t = np.array(back @ o.matrix_world)
        v = v.reshape(-1, 3) @ t[:3, :3].T + t[:3, 3]
        p = found.setdefault(m.name, dict(m=m, v=[], c=[], eye=[], kind=[], f=[], s=[], n=0))
        glint = m.name.split(".")[0] == LIGHT
        p["f"] += [[i + p["n"] for i in q.vertices] for q in me.polygons]
        p["s"] += [q.use_smooth for q in me.polygons]
        p["v"].append(v)
        p["c"].append(np.tile(v.mean(0), (len(v), 1)))
        p["eye"].append(np.full(len(v), 1.0 if m == black or m in YOLK else 2.0 if glint else 0.0))
        p["kind"].append(np.full(len(v), {"mouth": 1, "foot": 2}.get(o.name.split(".")[0], 0)))
        p["n"] += len(v)
    place = root.matrix_world.copy()
    for o in list(bpy.data.objects):
        if o.type != "CAMERA":
            bpy.data.objects.remove(o)
    parts = []
    for p in found.values():
        me = bpy.data.meshes.new("part")
        v = np.concatenate(p["v"])
        me.from_pydata(v.tolist(), [], p["f"])
        me.materials.append(p["m"])
        me.polygons.foreach_set("use_smooth", p["s"])
        o = bpy.data.objects.new("part", me)
        parts.append(dict(o=o, v=v, **{k: np.concatenate(p[k]) for k in ("c", "eye", "kind")}))
    return place, parts


def bend(name, part, blink=0, look=0, sing=0, walk=None):
    v, c, side = part["v"].copy(), part["c"], name in SIDE
    if blink:
        k = part["eye"] == 1
        v[k, 2] = c[k, 2] + (v[k, 2] - c[k, 2]) * (1 - 0.86 * blink)
        k = part["eye"] == 2  # the light in the eye goes out behind it
        v[k] = c[k] + (0, 0 if side else 0.03, -0.02)
    mouth, feet = part["kind"] == 1, part["kind"] == 2
    if mouth.any():  # shut, it is a point inside the head
        v[mouth] = c[mouth] + (v[mouth] - c[mouth]) * (1, 1, sing) if sing else c[mouth] * (1, 1, 0) + (0, 0, 0.06)
    if feet.any() and walk is None:
        v[feet] = (0, 0, 0.05)
    # f forward, s sideways, z up
    f, s, z = (-v[:, 0], v[:, 1], v[:, 2]) if side else (-v[:, 1], v[:, 0], v[:, 2])
    nf, nz = NECK.get(name, (0.012, 0.15))
    w = head(name, f, z)
    if look:
        f, s = turn(f, s, look * w, nf, 0)
    if sing:
        f, z = turn(f, z, 0.34 * sing * w, nf, nz)
        z, s = z * (1 + 0.07 * sing), s * (1 - 0.02 * sing)
        # The rest of it stretches up too, with its arms and the squirrel's tail.
        z = z * (1 + 0.05 * sing)
        arms = up(0.075, 0.1, np.abs(s)) * up(0.12, 0.16, z) * (1 - w)
        z = z + 0.03 * sing * arms
        tail = up(-0.05, -0.09, f) if name == "squirrel" else 0
        s = s + 0.05 * sing * tail * up(0.05, 0.3, z)
    if walk is not None:
        f, s, z = step(name, walk, f, s, z, w)
    back = np.stack((-f, s, z) if side else (s, -f, z), 1)
    part["o"].data.vertices.foreach_set("co", back.ravel())
    part["o"].data.update()


def step(name, p, f, s, z, w):
    """the share `p` of one step of each leg, one hop or one wingbeat"""
    sn, cs, side = math.sin(TAU * p), math.cos(TAU * p), name in SIDE
    if name == "bat":
        a, out = 0.75 * sn, np.maximum(np.abs(s) - 0.036, 0)
        s = np.sign(s) * (np.minimum(np.abs(s), 0.036) + out * math.cos(a))
        return f - out * 0.35 * cs, s, z + out * math.sin(a) - 0.012 * sn
    if name == "snail":
        f, z = 0.02 + (f - 0.02) * (1 + 0.10 * cs), z * (1 - 0.05 * cs)
        f = f + 0.02 * sn * up(0.12, 0.2, z) * w
        return f + 0.006 * np.sin(40 * f + TAU * p) * (1 - up(0, 0.04, z)), s, z
    if name in HOPS:
        tall = np.interp(p, [0, 0.12, 0.3, 0.7, 0.9, 1], [0.86, 1.06, 1.09, 1.0, 1.03, 0.86])
        lean = np.interp(p, [0, 0.15, 0.5, 0.85, 1], [0, -0.26, -0.06, 0.16, 0])
        foot, air = 1 - up(0.03, 0.075, z), math.sin(math.pi * p)
        z, s = z * tall, s / math.sqrt(tall)
        f, z = turn(f, z, lean * (1 - foot), 0.0, 0.03)
        f = f + np.interp(p, [0, 0.2, 0.6, 0.9, 1], [0, -0.055, -0.035, 0.035, 0]) * foot
        z = z + 0.012 * air * foot
        ear = up(0.27, 0.39, z) * (name in ("rabbit", "hare", "hare-brown"))
        return f - ear * np.interp(p, [0, 0.2, 0.5, 0.8, 1], [0, 0.06, 0.03, -0.02, 0]), s, z - 0.02 * ear * air
    leg = {"rooster": 0.09, "duck": 0.015}.get(name, 0.045)
    foot = np.clip(1 - z / leg, 0, 1) if name == "rooster" else 1 - up(leg * 0.45, leg, z)
    which = np.where(s > 0, 1, -1)
    lift = 0.016 if name in ("owl", "duck", "hedgehog", "bear", "moose", "moose-bare", "beaver", "boar") else 0.01
    stride = 0.042 if name == "rooster" else 0.03
    # The body rolls over the leg it stands on, and turns a little against the step.
    bs, bz = turn(s, z, {"duck": 0.13, "owl": 0.13, "rooster": 0.05}.get(name, 0.09) * -sn, 0, 0)
    bf, bs = turn(f, bs, 0 if side else 0.12 * cs * (up(0.03, 0.09, z) - 1.7 * w), 0, 0)
    bz = bz + lift + 0.008 * abs(sn)
    tail = up(0.075, 0.13, np.abs(s)) * (name in ("fox", "mouse", "beaver", "lynx", "wolf", "marten")) * (1 - w)
    bf, bz = bf + 0.03 * sn * tail, bz + 0.014 * cs * tail
    if side:
        bf = bf + 0.018 * math.cos(2 * TAU * p) * w
    f = bf * (1 - foot) + (f + which * cs * stride) * foot
    z = bz * (1 - foot) + (z + np.maximum(which * sn, 0) * 0.028) * foot
    return f, bs * (1 - foot) + s * foot, z


def grow(name, part):
    """a young one's head is large for its body"""
    nf, nz = NECK.get(name, (0.012, 0.15))
    v, c = part["v"], part["c"]
    w = head(name, -v[:, 1], v[:, 2])
    # An eye or a nose grows as one piece, with the head it sits on.
    whole = np.abs(v - c).max() < 0.05
    if whole or (part["eye"] > 0).all():
        w = head(name, -c[:, 1], c[:, 2])
    by, neck = (1 + (0.0 if name == "chick" else 0.24) * w)[:, None], np.array((0, -nf, nz))
    part["v"], part["c"] = neck + (v - neck) * by, neck + (c - neck) * by


def living(name, frames, right=False):
    """Takes what was just drawn as `name` and gives back a function that bends it into frame `i`. It faces left as
    drawn, or right; in a walk it turns further round, to go where it looks."""
    young, name = name.startswith("young-"), name.removeprefix("young-")
    if young and name in ("duck", "capercaillie"):  # a chick is built as the others are, facing us
        name = "chick"
    empties = [o for o in sc.collection.objects if o.type == "EMPTY"]
    root = next((o for o in empties if o.name.startswith("squirrel")), None)
    place, parts = bake(name, root or next(o for o in empties if not o.parent))
    if young:
        place = place @ Matrix.Scale(0.68, 4)
        for p in parts:
            grow(name, p)
    walks = "walk" in frames[-1] and name != "bat"
    angle = 0 if name in (*SIDE, "bat", "squirrel") else 0.95 if walks else 0.6 if right else 0
    outer = Matrix.Rotation(angle if right else -angle, 4, "Z") @ Matrix.Diagonal((-1 if right else 1, 1, 1, 1))
    for p in parts:
        sc.collection.objects.link(p["o"])
        p["o"].matrix_world = outer @ place

    def pose(i):
        for p in parts:
            bend(name, p, **frames[i])

    return pose


def shoot_all(png, frames=(), pose=None):
    """the picture as it stands, or one of every frame, for pack.py to lay side by side"""
    if not frames:
        return shoot(png)
    for i in range(len(frames)):
        pose(i)
        shoot(png.replace(".png", f"@{i}.png"))
