"""Lallipall in the lit world, with each of his hats: the game's own model (`him.mjs`) in the camp's sun.
Without a shadow, since he leaves the ground: `src/components/lallipall/` lays one under him.
Blender -b --python art/him.py -- MODEL_DIR OUT_DIR SAMPLES SCALE [HAT[@FACE]...]
SCALE is the pixels per unit, as under the oak (art/README.md)."""

import json
import math
import os
import sys
from pathlib import Path

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenery import flat_camera, sky  # noqa: E402  (it finds kit.py)
from kit import cycles, sc  # noqa: E402

PER_UNIT, PITCH = 230, 15
# The game's ball is 0.78 of its metres; here he is as tall as the squirrel.
RADIUS = 0.17
SIZE = RADIUS / 0.78
WIDE, HIGH = 150, 190
LOOKS_AT = 0.1
DEEPER, DARK = 1.35, 0.3

models, out, samples, scale, *only = sys.argv[sys.argv.index("--") + 1 :]
for path in sorted(Path(models).glob("*.glb")):
    if only and path.stem not in only and path.stem.split("@")[0] not in only:
        continue
    picture = os.path.join(os.path.abspath(out), f"{path.stem}.png")
    if os.path.exists(picture):
        continue
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    bpy.ops.import_scene.gltf(filepath=str(path))
    for o in bpy.context.scene.objects:
        if not o.parent:
            o.scale = [SIZE] * 3
    for m in bpy.data.materials:
        shader = m.node_tree and m.node_tree.nodes.get("Principled BSDF")
        if shader and not shader.inputs["Base Color"].links:
            # The world's film pales a colour that the game shows as it is.
            r, g, b, a = shader.inputs["Base Color"].default_value
            if max(r, g, b) < DARK:
                continue
            shader.inputs["Base Color"].default_value = (r**DEEPER, g**DEEPER, b**DEEPER, a)
    flat_camera(WIDE, HIGH, PER_UNIT, PITCH, (0, 0, LOOKS_AT))
    sky()
    cycles(int(samples), round(WIDE * float(scale)), round(HIGH * float(scale)))
    sc.view_settings.exposure = 0.42
    sc.render.film_transparent = True
    sc.render.filepath = picture
    bpy.ops.render.render(write_still=True)
    print("drawn", path.stem, flush=True)

# For pack.py: how far under the picture's middle he stands, in units; his model hangs round the ball's middle.
with open(os.path.join(os.path.abspath(out), "ground.json"), "w") as f:
    json.dump((LOOKS_AT + RADIUS) * PER_UNIT * math.cos(math.radians(PITCH)), f)
