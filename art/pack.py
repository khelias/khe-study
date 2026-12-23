"""Cuts each drawn piece to its picture and writes it as webp, with where it sits on the stage:
uv run --with pillow python art/pack.py pieces|scenes|objects DRAWN_DIR (art/README.md)."""

import json
import sys
from pathlib import Path

from PIL import Image, ImageChops

FAINT = 10
WHAT, drawn = sys.argv[1], Path(sys.argv[2])
components = Path(__file__).resolve().parents[1] / "src/components"


def solid(alpha):
    """without the faintest part of a shadow, whose cut edge would show"""
    return alpha.point(lambda a: max(0, a - FAINT) * 255 // (255 - FAINT))


def folder(name):
    to = components / name
    to.mkdir(parents=True, exist_ok=True)
    return to


def write_json(path, value):
    path.write_text(json.dumps(value, indent=2) + "\n")


def pieces():
    to, places = folder("world/art"), {}
    for path in sorted(drawn.glob("*.png")):
        picture = Image.open(path)
        if path.stem == "background":
            picture.convert("RGB").save(to / "background.webp", quality=80, method=6)
            continue
        scale = picture.width / 390
        alpha = solid(picture.getchannel("A"))
        fade = Image.new("L", (390, 1), 255)
        for x in range(20):
            fade.putpixel((389 - x, 0), x * 255 // 20)  # the raft's shadow runs off the stage on the right
        alpha = ImageChops.multiply(alpha, fade.resize(alpha.size))
        picture.putalpha(alpha)
        left, top, right, bottom = alpha.getbbox()
        picture.crop((left, top, right, bottom)).save(to / f"{path.stem}.webp", quality=84, method=6)
        places[path.stem] = [round(n / scale, 1) for n in (left, top, right - left, bottom - top)]
    write_json(to / "places.json", {"marks": json.loads((drawn / "marks.json").read_text()), "pieces": places})


def scenes():
    to, places = folder("scenes"), {}
    for path in sorted(drawn.glob("*.png")):
        Image.open(path).convert("RGB").save(to / f"{path.stem}.webp", quality=80, method=6)
        places[path.stem] = json.loads(path.with_suffix(".json").read_text())
    write_json(to / "places.json", places)


def objects():
    to = folder("pictures/objects")
    for path in sorted(drawn.glob("*.png")):
        if path.stem == "acorn":  # the app's mark, for icon.py
            continue
        picture = Image.open(path)
        picture.putalpha(solid(picture.getchannel("A")))
        picture.save(to / f"{path.stem}.webp", quality=84, method=6)


{"pieces": pieces, "scenes": scenes, "objects": objects}[WHAT]()
