"""What an animal's head and mouth are (`joints.py` moves the rest), and how the small ones without legs to speak of
are bent frame by frame. A script draws the frames as NAME@0.png, NAME@1.png and so on, and pack.py lays them out
(art/README.md)."""

import math

import bpy
import numpy as np

from scenery import black
from kit import glow, mat, sc, shoot

TAU = 2 * math.pi
SIDE = ("snail", "duck", "rooster", "lizard", "ant", "ladybird")  # built facing -x; the others face -y
# Where the head turns: how far forward and how high.
NECK = {
    "duck": (0.085, 0.15),
    "rooster": (0.065, 0.19),
    "snail": (0.115, 0.05),
    "frog": (0.024, 0.11),
    "hedgehog": (0.02, 0.06),
    "owl": (0.006, 0.15),
    "lizard": (0.08, 0.05),
    "ant": (0.055, 0.1),
    "ladybird": (0.055, 0.06),
    "adder": (0.01, 0.05),
    "crane": (0.05, 0.225),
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
    if name == "lizard":
        return up(0.07, 0.12, f)
    if name == "ant":
        return up(0.05, 0.075, f)
    if name == "ladybird":
        return up(0.045, 0.07, f)
    if name == "adder":
        return up(0.06, 0.19, z)
    if name == "crane":  # it stands so high that its body is where the heads of others are
        return up(0.205, 0.245, z)
    if name == "butterfly":
        return 0 * z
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
        p = found.setdefault(m.name, dict(m=m, v=[], c=[], eye=[], f=[], s=[], n=0))
        glint = m.name.split(".")[0] == LIGHT
        p["f"] += [[i + p["n"] for i in q.vertices] for q in me.polygons]
        p["s"] += [q.use_smooth for q in me.polygons]
        p["v"].append(v)
        p["c"].append(np.tile(v.mean(0), (len(v), 1)))
        p["eye"].append(np.full(len(v), 1.0 if m == black or m in YOLK else 2.0 if glint else 0.0))
        p["n"] += len(v)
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
        parts.append(dict(o=o, v=v, **{k: np.concatenate(p[k]) for k in ("c", "eye")}))
    return parts


def bend(name, part, w):
    """the mesh as it is at one moment, `w` as `joints.REST` has it"""
    blink, look, sing, walk = w["blink"], w["look"], w["call"], w["p"]
    v, c, side = part["v"].copy(), part["c"], name in SIDE
    if blink:
        k = part["eye"] == 1
        v[k, 2] = c[k, 2] + (v[k, 2] - c[k, 2]) * (1 - 0.86 * blink)
        k = part["eye"] == 2  # the light in the eye goes out behind it
        v[k] = c[k] + (0, 0 if side else 0.03, -0.02)
    # f forward, s sideways, z up
    f, s, z = (-v[:, 0], v[:, 1], v[:, 2]) if side else (-v[:, 1], v[:, 0], v[:, 2])
    nf, nz = NECK.get(name, (0.012, 0.15))
    of_head = head(name, f, z)
    if look:
        f, s = turn(f, s, look * of_head, nf, 0)
    if sing:
        f, z = turn(f, z, 0.34 * sing * of_head, nf, nz)
        z, s = z * (1 + 0.07 * sing), s * (1 - 0.02 * sing)
        # The rest of it stretches up too.
        z = z * (1 + 0.05 * sing)
        arms = up(0.075, 0.1, np.abs(s)) * up(0.12, 0.16, z) * (1 - of_head)
        z = z + 0.03 * sing * arms
    if walk is not None:
        f, s, z = step(name, walk, f, s, z, of_head)
    f, s, z = stir(name, w, f, s, z, of_head)
    back = np.stack((-f, s, z) if side else (s, -f, z), 1)
    part["o"].data.vertices.foreach_set("co", back.ravel())
    part["o"].data.update()


def stir(name, m, f, s, z, w):
    """what only a small one has to move as it rests: wings, feelers, a tail, a tongue"""
    swish, tilt, call = m["swish"], m["tilt"], m["call"]
    if name == "butterfly":
        # Its wings close towards us and open again; a call or a thought closes them further.
        a = 1.15 * max(abs(swish), 0.8 * call, 2.6 * tilt, 0.5 * m["blink"]) + 0.12
        out = np.maximum(np.abs(s) - 0.006, 0)
        return f + out * math.sin(a), np.sign(s) * (np.minimum(np.abs(s), 0.006) + out * math.cos(a)), z
    if name == "ant":
        feeler = up(0.128, 0.17, f) * up(0.1, 0.14, z)
        return f + 0.012 * swish * feeler, s + (0.02 * swish + 0.03 * tilt) * feeler * np.sign(s), z + (0.03 * swish + 0.05 * tilt - 0.02 * call) * feeler
    if name == "ladybird":
        shell = up(0.045, 0.075, z) * up(0.06, 0.03, f)
        return f, s * (1 + 0.1 * call * shell), z + 0.012 * call * shell + 0.02 * swish * up(0.1, 0.14, f)
    if name == "lizard":
        tail = up(-0.09, -0.24, f)
        return f, s + 0.05 * swish * tail, z + 0.02 * call * w
    if name == "adder":
        lies = 1 - up(0.03, 0.08, z)
        sway = 0.012 * swish * np.sin(26 * s) * lies
        return f + sway + 0.02 * call * w, s + 0.12 * tilt * w * up(0.05, 0.2, z), z + 0.012 * call * w
    return f, s, z


def step(name, p, f, s, z, w):
    """the share `p` of one wingbeat, or of one wave along a foot"""
    sn, cs = math.sin(TAU * p), math.cos(TAU * p)
    if name == "bat":
        a, out = 0.75 * sn, np.maximum(np.abs(s) - 0.036, 0)
        s = np.sign(s) * (np.minimum(np.abs(s), 0.036) + out * math.cos(a))
        return f - out * 0.35 * cs, s, z + out * math.sin(a) - 0.012 * sn
    if name == "snail":
        f, z = 0.02 + (f - 0.02) * (1 + 0.10 * cs), z * (1 - 0.05 * cs)
        f = f + 0.02 * sn * up(0.12, 0.2, z) * w
        return f + 0.006 * np.sin(40 * f + TAU * p) * (1 - up(0, 0.04, z)), s, z
    raise ValueError(name)


def shoot_all(png, frames=(), pose=None):
    """the picture as it stands, or one of every frame, for pack.py to lay side by side"""
    if not frames:
        return shoot(png)
    for i in range(len(frames)):
        pose(i)
        shoot(png.replace(".png", f"@{i}.png"))
