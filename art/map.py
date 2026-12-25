"""The river that goes on from camp to camp, seen from above: the land with a tent at each place, a full camp of each to
lay over it, and the raft: Blender -b --python art/map.py -- map OUT_DIR SAMPLES SCALE [PIECE...] (art/README.md)."""

import json
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import animals  # noqa: E402
import bank  # noqa: E402
import camp  # noqa: E402
from bank import LOOKS, OUT, PIECES, fire, look_from, tent  # noqa: E402
from scenery import (  # noqa: E402
    crown,
    dark_wood,
    group,
    haze,
    lerp,
    painted,
    put_under,
    rippled,
    rough,
    sheet,
    sky,
    smooth,
    spruce,
    squirrel,
    wood,
)
from kit import clamp, cyl, empty, lin, link, mat, sc  # noqa: E402

R = random.Random(11)
PLACES = ("summer", "autumn", "winter", "sea")
STOPS = [(0.74, -1.75), (-0.86, 0.35), (0.86, 2.5), (-0.84, 4.75)]
BORDERS = (-0.65, 1.45, 3.65)  # where one place's land goes over into the next
SIZE = 0.68
MIDDLE = (1.12, -0.42)  # of a camp, in camp.py's land


def river(y):
    return 0.42 * math.sin(1.45 * y + 0.25)


def half_width(y):
    return 0.27 + 0.05 * math.sin(y * 2.3) + 14 * smooth(5.4, 6.6, y)


def inland(x, y):
    return abs(x - river(y)) - half_width(y)


def height(x, y):
    e = inland(x, y)
    flat = min(smooth(0.5, 0.95, math.hypot(x - a, y - b)) for a, b in STOPS)
    up = 0.1 + flat * (0.07 * rough(x, y, 0.8, 3) + 0.03 * rough(x, y, 2.6, 9))
    return -0.16 + (max(up, 0.05) + 0.16) * smooth(-0.1, 0.18, e)


def place_at(x, y):
    """how far into which place's land a point is, 0 to 3"""
    along = y + 0.12 * rough(x, y, 2, 8)
    return sum(smooth(b - 0.22, b + 0.22, along) for b in BORDERS)


def blend(x, y, colour):
    at = place_at(x, y)
    one = min(int(at), 2)
    return lerp(colour(LOOKS[PLACES[one]]), colour(LOOKS[PLACES[one + 1]]), at - one)


def ground_colour(x, y):
    n = 0.5 + 0.5 * rough(x, y, 1.7, 5) + 0.12 * rough(x, y, 9, 5)

    def of(look):
        dark, middle, light = (lin(c) for c in look[0])
        return lerp(lerp(dark, middle, clamp(n * 1.6)), light, smooth(0.5, 0.85, n))

    shore = blend(x, y, lambda look: lin(look[1]))
    return lerp(shore, blend(x, y, of), smooth(0.05, 0.14, inland(x, y) + 0.03 * rough(x, y, 7, 0)))


def water_colour(x, y):
    deep = smooth(-0.03, -0.24, inland(x, y))
    return blend(x, y, lambda look: lerp(lin(look[3][0]), lin(look[3][1]), deep))


def wood_of_each():
    """trees everywhere but on the water, at the camps and between those and the eye"""
    spruces = [[spruce(c, 10 * p + i) for i, c in enumerate(LOOKS[place][4][:3])] for p, place in enumerate(PLACES)]
    crowns = [[crown(c, 10 * p + i) for i, c in enumerate(LOOKS[place][5][:3])] for p, place in enumerate(PLACES)]
    leafy, birch, planted = (0.1, 0.72, 0.0, 0.25), mat("efe9dc", 0.7), []
    for _ in range(9000):
        x, y = R.uniform(-9, 9), R.uniform(-5, 6)
        if inland(x, y) < 0.2:
            continue
        if any(math.hypot(x - a, y - b) < 0.8 or (abs(x - a) < 0.7 and b - 1.15 < y < b) for a, b in STOPS):
            continue
        if any((x - a) ** 2 + (y - b) ** 2 < 0.05 for a, b in planted):
            continue
        at = min(3, int(place_at(x, y) + R.random()))
        if PLACES[at] == "sea" and R.random() < 0.6:
            continue
        planted.append((x, y))
        s, z, turn = R.uniform(0.6, 1.0), height(x, y), (0, 0, R.random() * 6)
        if R.random() < leafy[at]:
            h = 0.28 * s
            cyl(birch, 0.014 * s, h, (x, y, z + h / 2), None, n=10)
            size = (0.13 * s, 0.13 * s, 0.16 * s)
            link(bpy.data.objects.new("c", R.choice(crowns[at])), None, (x, y, z + h + 0.07 * s), turn, size)
        else:
            tree = R.choice(spruces[at])
            link(bpy.data.objects.new("t", tree), None, (x, y, z - 0.02), turn, (s, s, s * 1.05))


def pitch(i):
    """a camp's own land, laid small and flat at its place on the river"""
    (x, y), up = STOPS[i], 0.1
    return group((x - MIDDLE[0] * SIZE, y - MIDDLE[1] * SIZE, up), (0, 0, 0), SIZE)


def empty_camp():
    fire(*camp.FIRE)
    tent(0.52, 0.02, turn=0.25, s=1.25)


BY_THE_WATER = (camp.boat, camp.fishing, camp.ice_hole)  # a camp left of the river has its shore on the other side
LIVING = {
    "bear": (1.08, -0.2, 0),
    "owl": (1.7, -0.36, 0),
    "rabbit": (1.31, -0.66, 0.4),
    "hedgehog": (1.14, -0.96, 0.2),
    "fox": (1.76, -1.24, 0.3),
    "frog": (0.8, -1.2, -0.2),
}


def full_camp(place):
    for thing in camp.THINGS[place]:
        if thing not in BY_THE_WATER:
            thing()
    for who, (x, y, turn) in LIVING.items():
        put_under(group((x, y, 0), (0, 0, turn), 1.15), getattr(animals, who))


def raft(x, y):
    o = empty(None, (x, y, 0))
    o.rotation_euler = (0, 0, 0.45)
    for i in range(6):
        log = (0, -0.17 + i * 0.068, 0.025)
        cyl(wood if i % 2 else dark_wood, 0.036, 0.5, log, o, (0, math.pi / 2, 0), n=24, bevel=0.006)
    squirrel("happy")()
    rider = bpy.data.objects["squirrel"]
    rider.location, rider.scale = (x, y, 0.06), (1.2,) * 3


def landing(i):
    """where the raft lies at a camp: on the water beside it"""
    y = STOPS[i][1] - 0.12
    return river(y), y


# camp.py's things stand on its own land; here that is flat.
camp.height = lambda x, y: 0
bank.height = camp.height

sheet(np.linspace(-14, 14, 700), np.linspace(-5, 9, 520), height, ground_colour, painted(0.95, bump=0.5, scale=90))
sheet(np.linspace(-14, 14, 420), np.linspace(-5, 14, 300), lambda x, y: 0, water_colour, rippled(painted(0.07)))
wood_of_each()
for i in range(len(STOPS)):
    put_under(pitch(i), empty_camp)
sky()
haze(14.4, 20, 0.75)
on_screen = look_from(Vector((0, -7.6, 11)), Vector((0, 1.2, 0)), 62)
eye = sc.camera.location


def spot(x, y, z=0.0):
    """a point on the picture, and how large things are there beside the first landing"""
    size = (Vector((*landing(0), 0)) - eye).length / (Vector((x, y, z)) - eye).length
    return [round(n, 1) for n in on_screen((x, y, z))] + [round(size, 3)]


ys = [np.linspace(landing(i)[1], landing(i + 1)[1], 13) for i in range(len(STOPS) - 1)]
marks = {
    "stops": [spot(x, y, 0.1) for x, y in STOPS],
    "legs": [[spot(river(y), y) for y in leg] for leg in ys],
}
os.makedirs(OUT, exist_ok=True)
with open(os.path.join(OUT, "map.json"), "w") as f:
    json.dump(marks, f)
if not PIECES or "map" in PIECES:
    camp.draw("map")
ground = [o for o in bpy.data.objects if o.name.startswith("sheet")]
before = set(bpy.data.objects)
if "all" in PIECES:  # the whole map at once, to look at
    for i, place in enumerate(PLACES):
        put_under(pitch(i), lambda: full_camp(place))  # noqa: B023
    raft(*landing(1))
    camp.draw("map-all")
    sys.exit()
camp.alone(before, ground)
camp.draw("map-nothing")
for i, piece in enumerate((*PLACES, "raft")):
    if PIECES and piece not in PIECES:
        continue
    if piece == "raft":
        raft(*landing(0))
    else:
        put_under(pitch(i), lambda: full_camp(piece))  # noqa: B023
    camp.draw_round(f"map-{piece}", before, on_screen)
