"""The lit world behind the games, drawn piece by piece in Blender: every picture shares one camera, sun and water,
so the browser can put them together and move them (ADR 0008). Run it through art/render.sh.
PIECE OUT SAMPLES SCALE: PIECE is background or a name in PIECES, SCALE the pixels per stage unit."""

import json
import math
import os
import random
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector, noise

REPOS = Path(os.environ.get("KHE_REPOS") or Path(__file__).resolve().parents[2])
sys.path.insert(0, str(REPOS / "khe-sites" / "film"))
from kit import ball, box, clamp, cut, cyl, cycles, empty, fin, glow, lamp, lin, link, mat, sc, shoot, tube  # noqa: E402

PIECE, OUT, SAMPLES, SCALE = sys.argv[sys.argv.index("--") + 1 :][:4]
OUT = os.path.abspath(OUT)
SCALE = float(SCALE)
R = random.Random(7)

# The stage: 390 by 640 units, 300 of them to one Blender unit at the raft. The background adds sky above and is wide,
# since the raft crosses it.
STAGE_W, STAGE_H, PER_UNIT = 390, 640, 300
BACK_W, BACK_H = 1860, 844
CAMERA, TARGET = Vector((0, -4.5, 1.32)), Vector((0, 0, 0.33))

wood = mat("b9824c", 0.6, bump=0.5, scale=14)
dark_wood = mat("8d5a33", 0.65, bump=0.5, scale=14)
pale = mat("e2bd84", 0.55, bump=0.3, scale=14)
bark = mat("6b4a32", 0.8, bump=0.4, scale=30)
brass = mat("d9a441", 0.28, 1)
rope = mat("e4d3ab", 0.9)
cream = mat("fff6e2", 0.5)
black = mat("15120f", 0.15, coat=1)


def smooth(a, b, x):
    x = clamp((x - a) / (b - a))
    return x * x * (3 - 2 * x)


def lerp(a, b, t):
    return tuple(p + (q - p) * t for p, q in zip(a, b))


def rough(x, y, scale, seed):
    return noise.noise(Vector((x * scale, y * scale, seed)))


# --- the land: a lake across the front, a river into the hills, a bank on the right where the crossing ends


def river(y):
    return 0.35 + 0.75 * math.sin(0.9 * y - 0.5)


def shore(x, y):
    """how far inland the point is; negative is water"""
    far = y - (0.95 + 0.22 * rough(x, 0, 0.9, 4) + 0.10 * math.sin(x * 1.7))
    stream = abs(x - river(y)) - (0.30 + 0.25 * math.exp(-(((y - 1.0) / 0.7) ** 2)))
    right = x - (2.55 + 0.16 * rough(0, y, 1.3, 8) + 0.10 * y)
    return max(min(far, stream), right)


def height(x, y):
    e = shore(x, y)
    up = 0.09 + 0.15 * rough(x, y, 0.8, 3) + 0.03 * rough(x, y, 2.6, 9) + 0.2 * smooth(0.3, 2.4, e)
    up += 1.1 * smooth(4, 10, y) * (0.75 + rough(x, y, 0.45, 1))
    return -0.16 + (max(up, 0.05) + 0.16) * smooth(-0.12, 0.22, e)


def painted(roughness, **more):
    """a material that takes its colour from the mesh"""
    m = mat("808080", roughness, name=f"painted{roughness}", **more)
    a = m.node_tree.nodes.new("ShaderNodeVertexColor")
    a.layer_name = "c"
    m.node_tree.links.new(a.outputs[0], m.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
    return m


def sheet(xs, ys, z, colour, m):
    points = [(x, y) for y in ys for x in xs]
    n = len(xs)
    faces = [
        (j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i)
        for j in range(len(ys) - 1)
        for i in range(n - 1)
    ]
    me = bpy.data.meshes.new("sheet")
    me.from_pydata([(x, y, z(x, y)) for x, y in points], [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(faces))
    c = me.color_attributes.new("c", "FLOAT_COLOR", "POINT")
    c.data.foreach_set("color", np.array([colour(x, y) for x, y in points], np.float32).ravel())
    me.materials.append(m)
    return link(bpy.data.objects.new("sheet", me))


def ground_colour(x, y):
    n = 0.5 + 0.5 * rough(x, y, 1.7, 5) + 0.12 * rough(x, y, 9, 5)
    grass = lerp(lerp(lin("558a35"), lin("7fae3f"), clamp(n * 1.6)), lin("a6c94c"), smooth(0.5, 0.85, n))
    return lerp(lin("e6cc92"), grass, smooth(0.05, 0.17, shore(x, y) + 0.03 * rough(x, y, 7, 0)))


def water_colour(x, y):
    return lerp(lin("7cc9b8"), lin("1f7f98"), smooth(-0.05, -0.5, shore(x, y)))


def rippled(m):
    nt = m.node_tree
    add = nt.nodes.new
    at, stretch, n, b = (add("ShaderNode" + k) for k in ("TexCoord", "Mapping", "TexNoise", "Bump"))
    stretch.inputs["Scale"].default_value = (3.2, 8, 1)
    n.inputs["Scale"].default_value = 1.6
    n.inputs["Detail"].default_value = 3
    b.inputs["Strength"].default_value = 0.35
    b.inputs["Distance"].default_value = 0.03
    nt.links.new(at.outputs["Object"], stretch.inputs[0])
    nt.links.new(stretch.outputs[0], n.inputs[0])
    nt.links.new(n.outputs[0], b.inputs["Height"])
    nt.links.new(b.outputs[0], nt.nodes["Principled BSDF"].inputs["Normal"])
    return m


def spruce(colour, seed):
    q = random.Random(seed)
    bm = bmesh.new()
    n = 22
    bmesh.ops.create_cone(
        bm, segments=10, radius1=0.022, radius2=0.016, depth=0.14, matrix=Matrix.Translation((0, 0, 0.05))
    )
    for f in bm.faces:
        f.material_index = 1
    for tier in range(5):
        z = 0.09 + tier * 0.092
        r = 0.155 * (1 - tier * 0.17)
        top = bm.verts.new((0, 0, z + 0.17 - 0.008 * tier))
        turn = q.random() * 6
        rim, inner = [], []
        for i in range(n):
            a = turn + i * 2 * math.pi / n
            k = r * (1 if i % 2 else 0.8) * (1 + q.uniform(-0.05, 0.05))
            rim.append(bm.verts.new((k * math.cos(a), k * math.sin(a), z - (0.022 if i % 2 else 0))))
            inner.append(bm.verts.new((k * 0.55 * math.cos(a), k * 0.55 * math.sin(a), z + 0.062)))
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((rim[i], rim[j], inner[j], inner[i]))
            bm.faces.new((inner[i], inner[j], top))
        bm.faces.new(rim[::-1])
    me = bpy.data.meshes.new("spruce")
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat(colour, 0.8))
    me.materials.append(bark)
    return me


def crown(colour, seed):
    me = ball(mat(colour, 0.75, bump=0.6, scale=40), 1, (0, 0, -50), None, n=48).data
    for v in me.vertices:
        v.co *= 1 + 0.22 * noise.noise(v.co * 2.2 + Vector((seed * 7, 0, 0))) + 0.05 * noise.noise(v.co * 9)
    return me


def background():
    sheet(np.linspace(-9, 9, 420), np.linspace(-3.6, 12, 420), height, ground_colour, painted(0.95, bump=0.5, scale=90))
    sheet(np.linspace(-9, 9, 300), np.linspace(-4, 9, 240), lambda x, y: 0, water_colour, rippled(painted(0.07)))
    spruces = [spruce(c, i) for i, c in enumerate(("2f6b4a", "3a7a4c", "245a45", "4b8a4e"))]
    crowns = [crown(c, i) for i, c in enumerate(("c9b23c", "e09a34", "8fae3f", "d97a2c"))]
    birch = mat("efe9dc", 0.7)
    planted = []
    while len(planted) < 1500:
        x, y = R.uniform(-8, 8), R.uniform(-1.5, 11.5)
        if shore(x, y) < 0.2 or abs(x) > 2.2 + 0.75 * (y + 2):
            continue
        if y < 4 and rough(x, y, 0.9, 20) < -0.05 or (x > 2.3 and y < 1.1):
            continue
        if any((x - a) ** 2 + (y - b) ** 2 < 0.03 for a, b in planted[-500:]):
            continue
        planted.append((x, y))
        s, z = R.uniform(0.7, 1.25), height(x, y)
        turn = (0, 0, R.random() * 6)
        if R.random() < 0.82 or y > 5:
            link(bpy.data.objects.new("t", R.choice(spruces)), None, (x, y, z - 0.02), turn, (s, s, s * R.uniform(0.95, 1.2)))
        else:
            h = 0.3 * s
            cyl(birch, 0.014 * s, h, (x, y, z + h / 2), None, n=10)
            size = (0.12 * s, 0.12 * s, 0.155 * s)
            link(bpy.data.objects.new("c", R.choice(crowns)), None, (x, y, z + h + 0.07 * s), turn, size)
    stone = [mat(c, 0.9, bump=0.5, scale=20) for c in ("9a9c98", "b3afa6", "7f8583")]
    reed, tail = mat("8aa24a", 0.8), mat("6b4226", 0.8)
    edge = []
    while len(edge) < 260:
        x, y = R.uniform(-4.5, 4.5), R.uniform(-1.5, 4)
        if abs(shore(x, y)) < 0.05:
            edge.append((x, y))
    for i, (x, y) in enumerate(edge):
        if i % 4:
            s = R.uniform(0.015, 0.055)
            z = max(height(x, y), -0.03) + s * 0.15
            ball(R.choice(stone), s, (x, y, z), None, (R.uniform(0.8, 1.3), 1, 0.62), n=14)
            continue
        for k in range(6):
            a, b = x + R.uniform(-0.06, 0.06), y - 0.04 + R.uniform(-0.05, 0.05)
            h, lean = R.uniform(0.1, 0.22), R.uniform(-0.03, 0.03)
            tube([(a, b, -0.03), (a + lean * 0.4, b, h * 0.6), (a + lean, b, h)], 0.003, reed, None)
            if k == 0:
                cyl(tail, 0.008, 0.04, (a + lean, b, h), None, n=10)
    pad, petal = mat("5f9f4a", 0.5, coat=0.3), mat("f7c6d4", 0.6)
    for i in range(60):
        x, y = R.uniform(-3.4, 2.6), R.choice((R.uniform(0.35, 0.8), R.uniform(-1.9, -1.2)))
        if shore(x, y) > -0.1:
            continue
        cyl(pad, R.uniform(0.03, 0.065), 0.006, (x, y, 0.008), None, n=26)
        for k in range(7 if i % 4 == 0 else 0):
            at = (x + 0.014 * math.cos(k * 0.9), y + 0.014 * math.sin(k * 0.9), 0.022)
            ball(petal, 0.016, at, None, (0.7, 0.7, 1.2), n=10)
    harbour()
    red = mat("c8323f", 0.4, coat=0.4)
    for _ in range(90):
        x, y = R.uniform(-4, 4.5), R.uniform(0.8, 3.5)
        if shore(x, y) < 0.15:
            continue
        s, z = R.uniform(0.7, 1.2), height(x, y)
        cyl(cream, 0.008 * s, 0.035 * s, (x, y, z + 0.015 * s), None, n=12)
        ball(red, 0.022 * s, (x, y, z + 0.034 * s), None, (1, 1, 0.65), n=18)


def harbour():
    """the bank the raft crosses to: a flag, a tent and a fire"""
    at = lambda x, y: empty(None, (x, y, height(x, y)))
    o = at(2.82, 0.15)
    cyl(pale, 0.013, 0.8, (0, 0, 0.4), o, n=16)
    cut([(0, 0), (0.27, -0.075), (0, -0.15)], 0, mat("f2b632", 0.7), o, th=0.003, loc=(0.013, 0.79))
    o = at(3.25, 0.75)
    bm = bmesh.new()
    v = [
        bm.verts.new(p)
        for p in ((-0.2, -0.16, 0), (0.2, -0.16, 0), (0, -0.16, 0.29), (-0.2, 0.2, 0), (0.2, 0.2, 0), (0, 0.2, 0.29))
    ]
    for f in ((0, 3, 5, 2), (1, 2, 5, 4), (3, 4, 5), (0, 1, 2)):
        bm.faces.new([v[i] for i in f])
    fin(bm, mat("e08a2e", 0.8), "tent", o, (0, 0, 0), (0, 0, 0.35))
    o = at(2.98, 0.5)
    for a in range(3):
        cyl(bark, 0.014, 0.15, (0, 0, 0.02), o, (math.pi / 2, 0, a * 1.05), n=10)
    ball(glow("ff9a2e", 14), 0.036, (0, 0, 0.065), o, (1, 1, 1.7))
    lamp("POINT", o, (0, -0.05, 0.15), 1.6, (1, 0.55, 0.2), 0.03)


# --- the pieces


def shadowed_water():
    o = box(mat("3f7f86", 0.6), (6, 6, 0.001), (0, 0, 0), None, bevel=0)
    o.is_shadow_catcher = True


def raft():
    shadowed_water()
    o = empty(None, (0, 0, 0))
    for i in range(7):
        size, shift = 1.12 + R.uniform(-0.04, 0.03), R.uniform(-0.015, 0.015)
        cyl(wood if i % 2 else dark_wood, 0.05, size, (shift, -0.29 + i * 0.097, 0.03), o, (0, math.pi / 2, 0), n=32, bevel=0.009)
    for x in (-0.43, 0.43):
        box(pale, (0.06, 0.66, 0.022), (x, 0, 0.088), o, bevel=0.007)
        for i in range(7):
            cyl(rope, 0.0545, 0.026, (x + 0.05, -0.29 + i * 0.097, 0.03), o, (0, math.pi / 2, 0), n=32)
    cyl(pale, 0.12, 0.032, (0, 0.05, 0.098), o, n=56, bevel=0.009)
    cyl(pale, 0.026, PIVOT.z - 0.1, (0, 0.05, (PIVOT.z + 0.1) / 2), o, n=36, r2=0.018)


def beam():
    box(dark_wood, (2 * ARM + 0.05, 0.034, 0.04), PIVOT, None, bevel=0.013)
    cyl(brass, 0.028, 0.055, PIVOT, None, (math.pi / 2, 0, 0), n=36, bevel=0.005)
    ball(brass, 0.03, PIVOT + Vector((0, 0.03, 0.045)), None)
    for x in (-ARM, ARM):
        cyl(brass, 0.013, 0.05, PIVOT + Vector((x, 0, 0)), None, (math.pi / 2, 0, 0), n=24, bevel=0.003)


def pan():
    o = empty(None, PIVOT)
    for a in (0.35, 1.571, 2.79):
        tube([(0, 0, 0), (0.2 * math.cos(a), 0.2 * math.sin(a), 0.014 - DROP)], 0.0035, rope, o, smooth=False)
    ball(brass, 0.014, (0, 0, 0), o)
    cyl(brass, 0.15, 0.03, (0, 0, -DROP), o, r2=0.215, n=80, bevel=0.005)
    cyl(mat("b9832c", 0.35, 1), 0.2, 0.002, (0, 0, 0.0152 - DROP), o, n=80)


def pier():
    shadowed_water()
    for i in range(9):
        size = (0.102, 0.36, 0.034)
        box(pale if i % 3 else wood, size, (-0.436 + i * 0.109, -0.98, 0.09 + R.uniform(-0.003, 0.003)), None, (0, 0, R.uniform(-0.012, 0.012)), bevel=0.007)
    for x in (-0.40, 0.40):
        cyl(dark_wood, 0.034, 0.3, (x, -1.13, 0.0), None, n=24, bevel=0.006)


def weight(colour, size):
    def draw():
        m = mat(colour, 0.38, coat=0.5)
        o = link(bpy.data.objects.new("weight", None), None, (0, 0, 0), (0, 0, 0), size)
        cyl(m, 0.12, 0.17, (0, 0, 0.085), o, n=72, r2=0.098, bevel=0.016)
        cyl(m, 0.034, 0.035, (0, 0, 0.183), o, n=36)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.036, minor_radius=0.0105, major_segments=48, minor_segments=16)
        ring = bpy.context.object
        ring.data.materials.append(brass)
        ring.parent = o
        ring.location = (0, 0, 0.228)
        ring.rotation_euler = (math.pi / 2, 0, 0)
        for p in ring.data.polygons:
            p.use_smooth = True

    return draw


def clay(parts, m, par, voxel=0.0045):
    """balls melted into one soft shape"""
    bm = bmesh.new()
    for at, r, scale in parts:
        one = bmesh.new()
        bmesh.ops.create_uvsphere(one, u_segments=24, v_segments=14, radius=r)
        bmesh.ops.scale(one, vec=scale, verts=one.verts)
        bmesh.ops.translate(one, vec=at, verts=one.verts)
        me = bpy.data.meshes.new("part")
        one.to_mesh(me)
        one.free()
        bm.from_mesh(me)
    o = fin(bm, m, "clay", par, (0, 0, 0), (0, 0, 0), smooth=True)
    melt = o.modifiers.new("melt", "REMESH")
    melt.mode = "VOXEL"
    melt.voxel_size = voxel
    melt.use_smooth_shade = True
    soft = o.modifiers.new("soft", "SMOOTH")
    soft.iterations = 10
    soft.factor = 0.6


def limb(a, b, r0, r1, n=7):
    a, b = Vector(a), Vector(b)
    return [(tuple(a.lerp(b, i / (n - 1))), r0 + (r1 - r0) * i / (n - 1), (1, 1, 1)) for i in range(n)]


def squirrel(pose):
    def draw():
        fur, light = mat("cf6a2c", 0.75, bump=0.3, scale=120), mat("fbe6c6", 0.8)
        o = link(bpy.data.objects.new("squirrel", None), None, (0, 0, 0), (0, 0, -0.22), SQUIRREL)
        paws = {
            "hold": ((-0.052, -0.05, 0.215), (0.03, -0.062, 0.235)),
            "happy": ((-0.115, -0.02, 0.215), (0.115, -0.02, 0.215)),
            "oops": ((-0.030, -0.100, 0.150), (0.030, -0.100, 0.150)),
        }[pose]
        ears = 0.7 if pose == "oops" else 0.12
        body = [
            ((0, 0, 0.075), 0.062, (1.05, 0.95, 1.15)),
            ((0, -0.004, 0.125), 0.048, (1, 0.95, 1)),
            ((0, -0.014, 0.205), 0.072, (1.12, 1, 0.94)),
            ((0, -0.066, 0.186), 0.032, (1.15, 0.9, 0.8)),
            ((-0.040, -0.045, 0.018), 0.027, (0.9, 1.6, 0.6)),
            ((0.040, -0.045, 0.018), 0.027, (0.9, 1.6, 0.6)),
        ]
        for side, paw in zip((-1, 1), paws):
            body += limb((side * 0.046, -0.01, 0.135), paw, 0.017, 0.0145)
            body += limb((side * 0.046, 0.002, 0.258), (side * (0.050 + 0.05 * ears), 0.006, 0.312 - 0.03 * ears), 0.02, 0.008, 5)
        clay(body, fur, o)
        bend = [(0.05, 0.03, 0.03), (0.09, 0.05, 0.045), (0.12, 0.09, 0.057), (0.13, 0.145, 0.066), (0.125, 0.20, 0.069), (0.125, 0.255, 0.064), (0.15, 0.30, 0.05)]
        clay([((0.03, y, z), r, (0.95, 1, 1)) for y, z, r in bend], fur, o)
        clay([((0.03, 0.17, 0.315), 0.036, (0.95, 1, 1)), ((0.03, 0.195, 0.30), 0.022, (0.95, 1, 1))], light, o)
        clay([((0, -0.040, 0.083), 0.043, (0.88, 0.55, 1.25))], light, o)
        clay([((0, -0.083, 0.178), 0.024, (1.25, 0.75, 0.75))], light, o)
        for side in (-1, 1):
            tall = 1.3 if pose == "oops" else 1.15
            ball(black, 0.0135, (side * 0.034, -0.0785, 0.214), o, (0.95, 0.6, tall))
            ball(glow("ffffff", 2), 0.0042, (side * 0.034 - 0.004, -0.0865, 0.220), o, n=12)
            ball(mat("f2a07a", 0.8), 0.013, (side * 0.058, -0.066, 0.188), o, (0.9, 0.45, 0.6))
        ball(mat("4a2417", 0.3, coat=0.8), 0.0095, (0, -0.103, 0.190), o, (1.25, 0.8, 0.85))
        if pose == "hold":
            top = Vector((-0.052, -0.05, PIVOT.z / SQUIRREL))
            tube([(-0.052, -0.062, 0.13), (-0.052, -0.066, 0.215), tuple(top)], 0.006, rope, o, smooth=False)
        elif pose == "happy":
            ball(mat("7a2f22", 0.6), 0.013, (0, -0.0985, 0.166), o, (1, 0.45, 0.8))

    return draw


PIVOT, ARM, DROP, SQUIRREL = Vector((0, 0.0, 0.87)), 0.4, 0.5, 0.94
PIECES = {
    "raft": raft,
    "beam": beam,
    "pan": pan,
    "pier": pier,
    "weight-1": weight("e89a10", 0.74),
    "weight-2": weight("2d62b8", 0.84),
    "weight-5": weight("c8323f", 0.96),
    "weight-10": weight("73389a", 1.08),
    "weight-known": weight("1f5a45", 1.0),
    "squirrel-hold": squirrel("hold"),
    "squirrel-happy": squirrel("happy"),
    "squirrel-oops": squirrel("oops"),
}


def sky():
    w = bpy.data.worlds.new("sky")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    at, axis, ramp = (nt.nodes.new("ShaderNode" + k) for k in ("TexCoord", "SeparateXYZ", "ValToRGB"))
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0, lin("d6ecf5")
    e[1].position, e[1].color = 0.45, lin("3f8ad0")
    for p, c in ((0.05, "b9def2"), (0.16, "7cbde8")):
        e.new(p).color = lin(c)
    nt.links.new(at.outputs["Generated"], axis.inputs[0])
    nt.links.new(axis.outputs[2], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], nt.nodes["Background"].inputs[0])
    nt.nodes["Background"].inputs[1].default_value = 1.15
    sun = lamp("SUN", None, (0, 0, 5), 4.6, (1, 0.80, 0.56))
    sun.data.angle = 0.03
    sun.rotation_euler = Vector((0.80, 0.42, -0.52)).to_track_quat("-Z", "Y").to_euler()


def haze(near, far, most):
    """morning mist by distance, in every material, since a real volume renders many times slower"""
    for m in bpy.data.materials:
        nt = m.node_tree
        b = nt.nodes.get("Principled BSDF") if nt else None
        if not b:
            continue
        add, join = nt.nodes.new, nt.links.new
        seen, span, path, both, mist, mix = (
            add("ShaderNode" + k) for k in ("CameraData", "MapRange", "LightPath", "Math", "Emission", "MixShader")
        )
        span.interpolation_type = "SMOOTHSTEP"
        span.inputs[1].default_value, span.inputs[2].default_value, span.inputs[4].default_value = near, far, most
        both.operation = "MULTIPLY"
        mist.inputs[0].default_value, mist.inputs[1].default_value = lin("b4dcf2"), 1.7
        join(seen.outputs["View Z Depth"], span.inputs[0])
        join(span.outputs[0], both.inputs[0])
        join(path.outputs["Is Camera Ray"], both.inputs[1])
        join(both.outputs[0], mix.inputs[0])
        join(b.outputs[0], mix.inputs[1])
        join(mist.outputs[0], mix.inputs[2])
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        join(mix.outputs[0], out.inputs[0])


wide = PIECE == "background"
w, h = (BACK_W, BACK_H) if wide else (STAGE_W, STAGE_H)
cam = bpy.data.cameras.new("camera")
eye = link(bpy.data.objects.new("camera", cam), None, CAMERA)
eye.rotation_euler = (TARGET - CAMERA).to_track_quat("-Z", "Y").to_euler()
sc.camera = eye
cam.sensor_fit, cam.sensor_height = "VERTICAL", 36
cam.lens = 36 * (TARGET - CAMERA).length * PER_UNIT / h
cam.shift_y = (h - STAGE_H) / 2 / h  # the background's extra height is all sky

(background if wide else PIECES[PIECE])()
if PIECE not in ("background", "raft", "pier"):  # what surrounds a piece lights it from below, unseen
    below = box(mat("3f7f86", 0.6), (30, 30, 0.01), (0, 0, -0.02), None, bevel=0)
    below.visible_camera = False
sky()
if wide:
    haze(6.2, 14, 0.78)
    cam.dof.use_dof = True
    cam.dof.focus_distance = 5.2
    cam.dof.aperture_fstop = 0.9
cycles(int(SAMPLES), round(w * SCALE), round(h * SCALE))
sc.view_settings.exposure = 0.42
sc.render.film_transparent = not wide
bpy.context.view_layer.update()


def on_stage(p):
    q = world_to_camera_view(sc, eye, Vector(p))
    return [round(q.x * w, 1), round((1 - q.y) * h, 1)]


if PIECE == "beam":
    marks = {
        "pivot": on_stage(PIVOT),
        "arm": round(on_stage(PIVOT + Vector((ARM, 0, 0)))[0] - on_stage(PIVOT)[0], 1),
        "plate": round(on_stage(PIVOT - Vector((0, 0.03, DROP - 0.016)))[1] - on_stage(PIVOT)[1], 1),
        "pier": on_stage((0, -1.0, 0.107))[1],
        "foot": on_stage((0, 0, 0)),
    }
    with open(os.path.join(os.path.dirname(OUT), "marks.json"), "w") as f:
        json.dump(marks, f)
shoot(OUT)
