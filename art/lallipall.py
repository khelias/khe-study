"""Lallipall's animals: those of Oma mets as light meshes with a colour a corner, for the live 3D.
Blender -b --python art/lallipall.py -- [NAME...] (art/README.md)."""

import array
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import animals  # noqa: E402
import bpy  # noqa: E402

ONLY = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
OUT = os.path.join(HERE, "../src/games/lallipall/stage/beasts")
# How each is drawn, and about how many triangles it may have.
BEASTS = {
    "hedgehog": (animals.hedgehog, 7000),
    "frog": (animals.frog, 4500),
    "moose": (animals.moose, 6500),
    "bear": (animals.bear, 5000),
    "hare": (animals.hare, 5000),
    "crane": (animals.crane, 5000),
}
SMALL = 260


def srgb(v):
    return round(255 * max(0, min(1, 12.92 * v if v < 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055)))


def colour(material):
    for node in material.node_tree.nodes if material and material.node_tree else ():
        socket = {"BSDF_PRINCIPLED": "Base Color", "EMISSION": "Color"}.get(node.type)
        if socket:
            return tuple(srgb(c) for c in node.inputs[socket].default_value[:3])
    return (200, 200, 200)


def triangles(mesh):
    return sum(len(p.vertices) - 2 for p in mesh.polygons)


def solid_parts():
    """Every object as it is drawn, with its modifiers, in the world's measures."""
    graph = bpy.context.evaluated_depsgraph_get()
    parts = []
    for o in list(bpy.data.objects):
        if o.type not in ("MESH", "CURVE"):
            continue
        mesh = bpy.data.meshes.new_from_object(o.evaluated_get(graph), depsgraph=graph)
        if not mesh or not mesh.polygons:
            continue
        mesh.transform(o.matrix_world)
        part = bpy.data.objects.new("part", mesh)
        bpy.context.collection.objects.link(part)
        parts.append((part, colour(o.material_slots[0].material if o.material_slots else None), triangles(mesh)))
    return parts


def lighter(part, ratio):
    part.modifiers.new("d", "DECIMATE").ratio = ratio


for name, (draw, budget) in BEASTS.items():
    if ONLY and name not in ONLY:
        continue
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    draw()
    bpy.context.view_layer.update()
    parts = solid_parts()
    big = sum(n for _, _, n in parts if n > SMALL) or 1
    small = sum(n for _, _, n in parts if n <= SMALL)
    places, colours, corners = array.array("f"), bytearray(), array.array("H")
    for part, shade, n in parts:
        if n > SMALL:
            lighter(part, min(1, max(60 / n, (budget - min(small, budget * 0.5)) / big)))
        elif small > budget * 0.5:
            lighter(part, max(0.12, budget * 0.5 / small))
        part.modifiers.new("t", "TRIANGULATE")
        bpy.context.view_layer.update()
        mesh = part.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        base = len(places) // 3
        # Blender has z up and its animals look along -y; the game has y up and they look along +z.
        for v in mesh.vertices:
            places.extend((v.co.x, v.co.z, -v.co.y))
            colours.extend(shade)
        for p in mesh.polygons:
            corners.extend(base + i for i in p.vertices)
    count = len(places) // 3
    assert count < 65536, name
    scale = max(abs(v) for v in places)
    # Read by src/games/lallipall/stage/scene/beasts.ts.
    with open(os.path.join(OUT, name + ".bin"), "wb") as f:
        f.write(array.array("I", [count, len(corners)]).tobytes() + array.array("f", [scale]).tobytes())
        f.write(array.array("h", (round(v / scale * 32767) for v in places)).tobytes())
        f.write(bytes(colours) + b"\0" * (count * 9 % 2) + corners.tobytes())
    print("wrote", name, len(corners) // 3, "triangles")
