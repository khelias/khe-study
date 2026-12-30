"""What every picture of the lit world is made with: its materials, trees, water, sun and mist, and the squirrel
(art/README.md). The modelling helpers under it are khe-sites' film/kit.py."""

import math
import os
import random
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector, noise

REPOS = Path(os.environ.get("KHE_REPOS") or Path(__file__).resolve().parents[2])
sys.path.insert(0, str(REPOS / "khe-sites" / "film"))
from kit import ball, clamp, fin, glow, lamp, lin, link, mat, sc, tube  # noqa: E402

wood = mat("b9824c", 0.6, bump=0.5, scale=14)
dark_wood = mat("8d5a33", 0.65, bump=0.5, scale=14)
pale = mat("e2bd84", 0.55, bump=0.3, scale=14)
bark = mat("6b4a32", 0.8, bump=0.4, scale=30)
brass = mat("d9a441", 0.28, 1)
rope = mat("e4d3ab", 0.9)
cream = mat("fff6e2", 0.5)
black = mat("15120f", 0.15, coat=1)


def fur(colour):
    return mat(colour, 0.75, bump=0.3, scale=120)


def smooth(a, b, x):
    x = clamp((x - a) / (b - a))
    return x * x * (3 - 2 * x)


def lerp(a, b, t):
    return tuple(p + (q - p) * t for p, q in zip(a, b))


def rough(x, y, scale, seed):
    return noise.noise(Vector((x * scale, y * scale, seed)))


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


def feather(o, root, tip, wide, face_to, m):
    """a long flat leaf of a feather from `root` to `tip`"""
    root, tip = Vector(root), Vector(tip)
    along = tip - root
    side = along.cross(Vector(face_to)).normalized()
    out = side.cross(along).normalized()
    one = ball(m, 1, tuple(root.lerp(tip, 0.5)), o, (1, 1, 1), n=28)
    turn = Matrix((side, out, along.normalized())).transposed()
    one.rotation_euler = turn.to_euler()
    one.scale = (wide, 0.0075, along.length * 0.56)
    return one


def limb(a, b, r0, r1, n=7):
    a, b = Vector(a), Vector(b)
    return [(tuple(a.lerp(b, i / (n - 1))), r0 + (r1 - r0) * i / (n - 1), (1, 1, 1)) for i in range(n)]


SQUIRREL = 0.94
PAWS = {
    "happy": ((-0.115, -0.02, 0.215), (0.115, -0.02, 0.215)),
    "oops": ((-0.030, -0.100, 0.150), (0.030, -0.100, 0.150)),
    "hang": ((-0.046, -0.030, 0.352), (0.046, -0.030, 0.352)),
    "carry": ((-0.108, -0.024, 0.292), (0.108, -0.024, 0.292)),
    "low": ((-0.030, -0.050, 0.095), (0.030, -0.050, 0.095)),
    "holds": ((-0.034, -0.112, 0.138), (0.034, -0.112, 0.138)),
}


def squirrel(pose, hands=None):
    def draw():
        fur, light = mat("cf6a2c", 0.75, bump=0.3, scale=120), mat("fbe6c6", 0.8)
        o = link(bpy.data.objects.new("squirrel", None), None, (0, 0, 0), (0, 0, -0.22), SQUIRREL)
        paws = PAWS[hands or pose]
        ears = {"oops": 0.7, "carry": 0.95}.get(pose, 0.12)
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
            body += limb(
                (side * 0.046, 0.002, 0.258), (side * (0.050 + 0.05 * ears), 0.006, 0.312 - 0.03 * ears), 0.02, 0.008, 5
            )
        clay(body, fur, o)
        bend = [
            (0.05, 0.03, 0.03),
            (0.09, 0.05, 0.045),
            (0.12, 0.09, 0.057),
            (0.13, 0.145, 0.066),
            (0.125, 0.20, 0.069),
            (0.125, 0.255, 0.064),
            (0.15, 0.30, 0.05),
        ]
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
        if pose in ("happy", "hang", "carry"):
            ball(mat("7a2f22", 0.6), 0.013, (0, -0.0985, 0.166), o, (1, 0.45, 0.8))

    return draw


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


def clear_air():
    """takes `haze` out again, before the next picture of the same run"""
    for m in bpy.data.materials:
        nt = m.node_tree
        b = nt.nodes.get("Principled BSDF") if nt else None
        if b:
            out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
            nt.links.new(b.outputs[0], out.inputs[0])


def flat_camera(w, h, per_unit, pitch, target=(0, 0, 0)):
    """a camera without perspective: a piece looks the same wherever the browser puts it. The picture is `w` by `h`
    units, `per_unit` of them to one Blender unit, with `target` in its middle"""
    cam = bpy.data.cameras.new("flat")
    cam.type = "ORTHO"
    cam.sensor_fit = "HORIZONTAL" if w >= h else "VERTICAL"
    cam.ortho_scale = max(w, h) / per_unit
    cam.clip_end = 200
    a = math.radians(pitch)
    eye = link(bpy.data.objects.new("flat", cam), None, Vector(target) + Vector((0, -math.cos(a), math.sin(a))) * 30)
    eye.rotation_euler = (math.pi / 2 - a, 0, 0)
    sc.camera = eye


def catch_shadows(z=0.0):
    """the ground under a piece: only its shadow stays in the picture"""
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, size=4)
    o = fin(bm, mat("3f7f86", 0.6), "ground", None, (0, 0, z), (0, 0, 0))
    o.is_shadow_catcher = True
    return o


def group(at=(0, 0, 0), rot=(0, 0, 0), size=1, par=None):
    return link(bpy.data.objects.new("group", None), par, at, rot, size)


def put_under(o, draw):
    """what `draw` makes stands under `o`"""
    before = set(sc.collection.objects)
    draw()
    for one in set(sc.collection.objects) - before:
        if not one.parent:
            one.parent = o
