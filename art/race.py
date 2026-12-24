"""Tehtesprint's finish. Blender -b --python art/race.py -- OUT_DIR SAMPLES SCALE PIECE...
SCALE is the pixels per unit, 230 units to a Blender unit (art/README.md)."""

import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenery import catch_shadows, flat_camera, sky  # noqa: E402
from kit import ball, cyl, cycles, mat, sc  # noqa: E402

PER_UNIT, PITCH = 230, 15


def finish():
    """one post; the game stands one on each side of the lanes"""
    white, red, tall = mat("fbf3e2", 0.5), mat("d8432f", 0.5), 0.74
    for i in range(9):
        cyl(red if i % 2 else white, 0.026, tall / 9, (0, 0, tall * (i + 0.5) / 9), None, n=24)
    ball(mat("f2b530", 0.4), 0.045, (0, 0, tall + 0.03), None, n=24)


ALL = {"finish": (finish, 120, 240, 0.36)}

if __name__ == "__main__":
    OUT, SAMPLES, SCALE, *PIECES = sys.argv[sys.argv.index("--") + 1 :]
    for name in PIECES or ALL:
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o)
        draw, w, h, up = ALL[name]
        draw()
        flat_camera(w, h, PER_UNIT, PITCH, (0, 0, up))
        catch_shadows()
        sky()
        cycles(int(SAMPLES), round(w * float(SCALE)), round(h * float(SCALE)))
        sc.view_settings.exposure = 0.42
        sc.render.film_transparent = True
        sc.render.filepath = os.path.join(os.path.abspath(OUT), f"{name}.png")
        bpy.ops.render.render(write_still=True)
        print("drawn", name, flush=True)
