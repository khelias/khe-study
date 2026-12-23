"""Cuts each drawn piece to its picture and writes it as webp, with where it sits on the stage:
uv run --with pillow python art/pack.py pieces|scenes|objects|ships|run|oak|animals DRAWN_DIR (art/README.md)."""

import json
import math
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

FAINT = 10
WHAT, drawn = sys.argv[1], Path(sys.argv[2])
source = Path(__file__).resolve().parents[1] / "src"
components = source / "components"


def solid(alpha):
    """without the faintest part of a shadow, whose cut edge would show"""
    return alpha.point(lambda a: max(0, a - FAINT) * 255 // (255 - FAINT))


def folder(name, under=components):
    to = under / name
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


def flat(to, full, whole=(), shade=None, shares=None, tiles=(), feet=None):
    """pieces drawn by a camera without perspective, each kept as its box round the point it stands on, in units;
    `shade` says from where to where, right of that point, a piece's long shadow fades away, `shares` which were drawn
    at a share of the scale, `tiles` which stand side by side and so keep all
    their width, and `feet` how far under its point a piece is seen"""
    places = {}
    for path in sorted(drawn.glob("*.png")):
        picture = Image.open(path)
        if path.stem in whole:
            continue
        scale = full * (shares or {}).get(path.stem, 1)
        alpha = solid(picture.getchannel("A"))
        if shade and (span := shade(path.stem)):
            start, end = span
            keep = Image.new("L", (picture.width, 1))
            across = [(x - picture.width / 2) / scale for x in range(picture.width)]
            keep.putdata([round(255 * min(1, max(0, (end - x) / (end - start)))) for x in across])
            alpha = ImageChops.multiply(alpha, keep.resize(alpha.size))
        picture.putalpha(alpha)
        left, top, right, bottom = alpha.getbbox()
        if path.stem in tiles:
            left, right = 0, picture.width
        if path.stem in (feet or {}):
            bottom = min(bottom, math.ceil(picture.height / 2 + feet[path.stem] * scale))
        picture.crop((left, top, right, bottom)).save(to / f"{path.stem}.webp", quality=82, method=6)
        middle = (picture.width / 2, picture.height / 2)
        box = (left - middle[0], top - middle[1], right - left, bottom - top)
        places[path.stem] = [round(n / scale, 1) for n in box]
    return places


def ships():
    to = folder("battlelearn/art", source / "games")
    write_json(to / "places.json", flat(to, 3, ("lake",)))
    Image.open(drawn / "lake.png").convert("RGB").save(to / "lake.webp", quality=74, method=6)


def oak():
    to = folder("oak/art")
    # Drawn at the scale art/README.md names; the wide ones at a share of it (SIZES in oak.py).
    def shade(name):
        """a block's shadow would else lie over the next one's letter"""
        kind, _, rest = name.partition("-")
        width = {"letter": 60, "syllable": 96}
        if kind == "block":
            return width[rest] / 2 + 6, width[rest] / 2 + 44
        if kind == "log":
            what, count = rest.split("-")
            end = (int(count) * (width[what] + 6) - 6) / 2 + 28
            return end + 4, end + 60
        return (84, 190) if kind == "stump" else None

    places = flat(to, 3, ("clearing", "leaves", "trunk"), shade)
    for name, width in (("leaves", 1700), ("trunk", 420)):
        picture = Image.open(drawn / f"{name}.png")
        picture.putalpha(solid(picture.getchannel("A")))
        left, top, right, bottom = picture.getbbox()
        if name == "leaves":  # its upper edge is always over the screen's
            top = max(top, round(picture.height * 0.12))
        picture.crop((left, top, right, bottom)).save(to / f"{name}.webp", quality=78, method=6)
        scale = picture.width / width
        box = (left - picture.width / 2, top - picture.height / 2, right - left, bottom - top)
        places[name] = [round(n / scale, 1) for n in box]
    write_json(to / "places.json", places)
    Image.open(drawn / "clearing.png").convert("RGB").save(to / "clearing.webp", quality=74, method=6)


def run():
    to = folder("shapeDash/art", source / "games")
    strips = ("far", "middle", "near", "pool")
    # As WIDE in run.py.
    slope = ("climb-6", "climb-8", "wave", "way-out")
    ends = ("pool-left", "pool-right", "foot-left", "foot-right")
    shares = {**dict.fromkeys(slope, 0.6), **dict.fromkeys(("rope-post", "foot", *ends), 0.7)}
    # The game shows the slope to 105 units under the boards, and the highest of eight waves stands 280 over them.
    feet = {**dict.fromkeys(slope, 110), "wave": 390}
    places = flat(to, 3.5, strips, shares=shares, tiles=(*slope, "foot", "rope-beam"), feet=feet)
    for name in strips:
        strip = Image.open(drawn / f"{name}.png")
        if name == "far":  # the tops of its trees fade into the sky, their feet into the mist the middle strip begins in
            rows = [y / strip.height for y in range(strip.height)]
            tops, feet = Image.new("L", (1, strip.height)), Image.new("L", (1, strip.height))
            tops.putdata([round(255 * min(1, max(0, (y - 0.19) / 0.14))) for y in rows])
            feet.putdata([round(255 * min(1, max(0, (y - 0.22) / 0.1))) for y in rows])
            alpha = ImageChops.multiply(strip.getchannel("A"), tops.resize(strip.size))
            strip = Image.composite(Image.new("RGBA", strip.size, (205, 218, 222, 255)), strip, feet.resize(strip.size))
            strip.putalpha(alpha)
            wide = Image.new("RGBA", (strip.width * 3, strip.height))
            for i in range(3):
                wide.paste(strip, (i * strip.width, 0))
            strip = wide.filter(ImageFilter.GaussianBlur(2)).crop((strip.width, 0, strip.width * 2, strip.height))
        # All of its width, or it would not repeat; the empty air over and under it goes.
        _, top, _, bottom = strip.getchannel("A").getbbox()
        strip.crop((0, top, strip.width, bottom)).save(to / f"{name}.webp", quality=76, method=6)
        scale = strip.width / 1520
        box = (-strip.width / 2, top - strip.height / 2, strip.width, bottom - top)
        places[name] = [round(n / scale, 1) for n in box]
    write_json(to / "places.json", places)


def animals():
    to = folder("animals/art")
    marks = {path.stem: json.loads(path.read_text()) for path in drawn.glob("*.json")}
    shares = {name: mark["share"] for name, mark in marks.items()}

    def shade(name):
        """The long shadow of what stands on the ground fades from the body's own right edge on."""
        if marks[name]["ground"] is None:
            return None
        picture = Image.open(drawn / f"{name}.png")
        body = picture.getchannel("A").point(lambda a: 255 if a > 250 else 0).getbbox()
        end = (body[2] - picture.width / 2) / (3 * shares[name])
        return end, end + 62 / shares[name]

    places = flat(to, 3, (), shade, shares)
    for name, box in places.items():
        box[1] = round(box[1] - (marks[name]["ground"] or 0), 1)
    write_json(to / "places.json", places)


{"animals": animals, "pieces": pieces, "scenes": scenes, "objects": objects, "ships": ships, "run": run, "oak": oak}[WHAT]()
