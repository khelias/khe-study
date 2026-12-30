"""Cuts each drawn piece to its picture and writes it as webp, with where it sits on the stage:
uv run --with pillow python art/pack.py SET DRAWN_DIR, a SET being one of the functions at the end (art/README.md)."""

import json
import math
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter, ImageMath

FAINT = 10
WHAT, drawn = sys.argv[1], Path(sys.argv[2])
source = Path(__file__).resolve().parents[1] / "src"
components = source / "components"


def solid(alpha, faint=FAINT):
    """without the faintest part of a shadow, whose cut edge would show"""
    return alpha.point(lambda a: max(0, a - faint) * 255 // (255 - faint))


def folder(name, under=components):
    to = under / name
    to.mkdir(parents=True, exist_ok=True)
    return to


def drawings():
    """each piece's name and pictures: one, or the frames NAME@0.png, NAME@1.png and so on of a living one, opened one
    piece at a time, since all the animals at once would fill the memory"""
    found = {}
    for path in drawn.glob("*.png"):
        name, _, frame = path.stem.partition("@")
        found.setdefault(name, []).append((int(frame or 0), path))
    for name in sorted(found):
        yield name, [Image.open(path) for _, path in sorted(found[name])]


def cut_strip(pictures, box, columns=None):
    """the same box of every frame, side by side or `columns` to a row, each with a clear edge so that none shows in
    the next one"""
    left, top, right, bottom = box
    if len(pictures) > 1:
        left, right = left - 2, right + 2
    if columns:
        top, bottom = top - 2, bottom + 2
    wide, high, columns = right - left, bottom - top, columns or len(pictures)
    strip = Image.new("RGBA", (wide * columns, high * math.ceil(len(pictures) / columns)))
    for i, picture in enumerate(pictures):
        strip.paste(picture.crop((left, top, right, bottom)), (i % columns * wide, i // columns * high))
    return strip, (left, top, wide, high)


def marked():
    """what the scripts wrote beside their pictures, by the piece"""
    return {path.stem: json.loads(path.read_text()) for path in drawn.glob("*.json")}


def columns_of(mark):
    """how many frames of one that lives go to a row; None for one that does not"""
    return 6 if "rests" in mark else (5 if mark["rises"] else 4) if "goes" in mark else None


def save(strip, path, mark=None, **webp):
    """A grid of frames goes as AVIF, half of what WebP takes. An older picture of the same piece goes."""
    if columns_of(mark or {}):
        path.with_suffix(".webp").unlink(missing_ok=True)
        strip.save(path.with_suffix(".avif"), quality=58, speed=3)
    else:
        strip.save(path.with_suffix(".webp"), method=6, **webp)


def union(boxes):
    lefts, tops, rights, bottoms = zip(*boxes)
    return min(lefts), min(tops), max(rights), max(bottoms)


def place_of(box, scale, frames, mark=None):
    """left, top, width and height in units, and how many frames where there are more than one; of one that lives also how
    many go to a row, and of one that goes how far a cycle takes it and in how many frames it gets up"""
    place = [round(n / scale, 1) for n in box] + ([frames] if frames > 1 else [])
    if columns := columns_of(mark or {}):
        place += [columns] + ([mark["goes"], mark["rises"]] if "goes" in mark else [])
    return place


def write_json(path, value):
    path.write_text(json.dumps(value, indent=2) + "\n")


def merged(to, before, places):
    """the places of the pieces drawn this time over those of the others that still have a picture"""
    kept = {name: box for name, box in before.items() if any((to / f"{name}.{kind}").exists() for kind in ("webp", "avif"))}
    return dict(sorted({**kept, **places}.items()))


def write_places(to, places):
    path = to / "places.json"
    write_json(path, merged(to, json.loads(path.read_text()) if path.exists() else {}, places))


def pieces():
    to, places = folder("world/art"), {}
    for name, pictures in drawings():
        if name == "background":
            pictures[0].convert("RGB").save(to / "background.webp", quality=80, method=6)
            continue
        scale = pictures[0].width / 390
        fade = Image.new("L", (390, 1), 255)
        for x in range(20):
            fade.putpixel((389 - x, 0), x * 255 // 20)  # the raft's shadow runs off the stage on the right
        for picture in pictures:
            alpha = solid(picture.getchannel("A"))
            picture.putalpha(ImageChops.multiply(alpha, fade.resize(alpha.size)))
        strip, box = cut_strip(pictures, union(p.getchannel("A").getbbox() for p in pictures))
        strip.save(to / f"{name}.webp", quality=84, method=6)
        places[name] = place_of(box, scale, len(pictures))
    before = json.loads((to / "places.json").read_text())
    marks = drawn / "marks.json"  # comes with the beam
    before["marks"] = json.loads(marks.read_text()) if marks.exists() else before["marks"]
    before["pieces"] = merged(to, before["pieces"], places)
    write_json(to / "places.json", before)


def scenes():
    to, places = folder("scenes"), {}
    for path in sorted(drawn.glob("*.png")):
        Image.open(path).convert("RGB").save(to / f"{path.stem}.webp", quality=80, method=6)
        places[path.stem] = json.loads(path.with_suffix(".json").read_text())
    write_json(to / "places.json", places)


def objects():
    to = folder("pictures/objects")
    for path in sorted(drawn.glob("*.png")):
        picture = Image.open(path)
        picture.putalpha(solid(picture.getchannel("A")))
        picture.save(to / f"{path.stem}.webp", quality=84, method=6)


def flat(to, full, whole=(), shade=None, shares=None, tiles=(), feet=None, quality=82, marks=None):
    """pieces drawn by a camera without perspective, each kept as its box round the point it stands on, in units;
    `shade` says from where to where, right of that point, a piece's long shadow fades away, `shares` which were drawn
    at a share of the scale, `tiles` which stand side by side and so keep all
    their width, `feet` how far under its point a piece is seen, and `marks` what `marked` says of each"""
    places = {}
    for name, pictures in drawings():
        if name in whole:
            continue
        mark = (marks or {}).get(name, {})
        width, height = pictures[0].size
        scale = full * (shares or {}).get(name, 1)
        keep = Image.new("L", (width, 1), 255)
        if shade and (span := shade(name, pictures)):
            start, end = span
            across = [(x - width / 2) / scale for x in range(width)]
            keep.putdata([round(255 * min(1, max(0, (end - x) / (end - start)))) for x in across])
        keep = keep.resize((width, height))
        if columns_of(mark) and name in (feet or {}):  # the haze before its feet goes too: a grid pays for it in every frame
            under = Image.new("L", (1, height), 255)
            under.putdata([round(255 * min(1, max(0, (feet[name] - (y - height / 2) / scale) / 10))) for y in range(height)])
            keep = ImageChops.multiply(keep, under.resize((width, height)))
        for picture in pictures:
            picture.putalpha(ImageChops.multiply(solid(picture.getchannel("A")), keep))
        left, top, right, bottom = union(p.getchannel("A").getbbox() for p in pictures)
        if name in tiles:
            left, right = 0, width
        if name in (feet or {}):
            bottom = min(bottom, math.ceil(height / 2 + feet[name] * scale))
        strip, (left, top, *size) = cut_strip(pictures, (left, top, right, bottom), columns_of(mark))
        save(strip, to / name, mark, quality=quality)
        places[name] = place_of((left - width / 2, top - height / 2, *size), scale, len(pictures), mark)
    return places


def background(name, to):
    if (drawn / f"{name}.png").exists():
        Image.open(drawn / f"{name}.png").convert("RGB").save(to / f"{name}.webp", quality=74, method=6)


def ships():
    to = folder("battlelearn/art", source / "games")
    write_places(to, flat(to, 3, ("lake",)))
    background("lake", to)


def choir():
    """Öine metsakoor's clearing, whose sky stays open, and `marks.json` as its places"""
    to = folder("forestChoir/art", source / "games")
    for path in drawn.glob("*.png"):
        Image.open(path).save(to / f"{path.stem}.webp", quality=74, method=6)
    write_places(to, json.loads((drawn / "marks.json").read_text()))


def oak():
    to = folder("oak/art")
    # Drawn at the scale art/README.md names; the wide ones at a share of it (SIZES in oak.py).
    def shade(name, _):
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
        if not (drawn / f"{name}.png").exists():
            continue
        picture = Image.open(drawn / f"{name}.png")
        picture.putalpha(solid(picture.getchannel("A")))
        left, top, right, bottom = picture.getbbox()
        if name == "leaves":  # its upper edge is always over the screen's
            top = max(top, round(picture.height * 0.12))
        picture.crop((left, top, right, bottom)).save(to / f"{name}.webp", quality=78, method=6)
        scale = picture.width / width
        box = (left - picture.width / 2, top - picture.height / 2, right - left, bottom - top)
        places[name] = [round(n / scale, 1) for n in box]
    write_places(to, places)
    background("clearing", to)


def run():
    to = folder("shapeDash/art", source / "games")
    strips = ("far", "middle", "near", "pool")
    # As WIDE in run.py.
    slope = ("climb-6", "climb-8", "wave", "way-out")
    ends = ("pool-left", "pool-right", "foot-left", "foot-right")
    shares = {**dict.fromkeys(slope, 0.6), **dict.fromkeys(("rope-post", "foot", *ends), 0.7)}
    # The game shows the slope to 105 units under the boards, and the highest of eight waves stands 280 over them.
    feet = {**dict.fromkeys(slope, 110), "wave": 390}
    places = flat(to, 3.5, strips, shares=shares, tiles=(*slope, "foot", "rope-beam"), feet=feet, marks=marked())
    for name in strips:
        if not (drawn / f"{name}.png").exists():
            continue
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
    write_places(to, places)


def animals():
    to = folder("animals/art")
    marks = marked()
    shares = {name: mark["share"] for name, mark in marks.items()}

    def shade(name, pictures):
        """The long shadow of what stands on the ground fades from the body's own right edge on."""
        if marks[name]["ground"] is None or marks[name].get("airy"):
            return None
        body = union(p.getchannel("A").point(lambda a: 255 if a > 250 else 0).getbbox() for p in pictures)
        end = (body[2] - pictures[0].width / 2) / (3 * shares[name])
        return end, end + (62 if shares[name] == 1 else 50)

    feet = {name: mark["ground"] + 17 for name, mark in marks.items() if columns_of(mark) and mark["ground"] is not None and not mark.get("airy")}
    places = flat(to, 3, (), shade, shares, feet=feet, marks=marks)
    for name, box in places.items():
        box[1] = round(box[1] - (marks[name]["ground"] or 0), 1)
    write_places(to, places)
    path = folder("camp/art") / "meals.json"
    before = json.loads(path.read_text()) if path.exists() else {}
    write_json(path, dict(sorted({**before, **{name.removesuffix("-eat"): meal(name, mark) for name, mark in marks.items() if "bites" in mark}}.items())))


def meal(name, mark):
    """where the food of one that eats is, from the point it stands on: in its paws, or before its nose on the ground"""
    if mark["holds"]:
        x, y = mark["holds"]
        return {"at": [round(x, 1), round(y - 3, 1)], "held": True}
    picture = Image.open(drawn / f"{name}@{mark['bites']}.png")
    scale = 3 * mark["share"]
    left, _, right, bottom = picture.getchannel("A").point(lambda a: 255 if a > 250 else 0).getbbox()
    x = (right if mark["right"] else left) - picture.width / 2
    low = (bottom - picture.height / 2) / scale - mark["ground"]
    return {"at": [round(x / scale + (9 if mark["right"] else -9), 1), round(min(8, low + 1), 1)], "held": False}


def him():
    """Lallipall with each hat, round the point he stands on: the foot of his ball"""
    to = folder("lallipall/art")
    foot = json.loads((drawn / "ground.json").read_text())
    places = flat(to, 3, quality=72)
    for box in places.values():
        box[1] = round(box[1] - foot, 1)
    write_places(to, places)


def forest():
    """Oma mets' clearing and things by season, and the signs; the long shadows fade as the animals' do."""
    to = folder("ownForest/art", source / "games")
    marks = {path.stem: json.loads(path.read_text()) for path in drawn.glob("*.json")}
    clearings = [path.stem for path in drawn.glob("clearing-*.png")]
    scale = 3 if any(name.startswith("sign-") for name in marks) else 2  # as in art/README.md

    def shade(name, pictures):
        body = union(p.getchannel("A").point(lambda a: 255 if a > 250 else 0).getbbox() for p in pictures)
        end = (body[2] - pictures[0].width / 2) / scale
        return end, end + 54

    places = flat(to, scale, clearings, shade)
    for name, box in places.items():
        box[1] = round(box[1] - marks[name]["ground"], 1)
    write_places(to, places)
    for name in clearings:
        background(name, to)


def deeds():
    """what the animals' deeds need (`deeds.py`, `foods.py`, `own.py`), each round the point it stands on; the long shadows
    fade as the forest's do"""
    to = folder("ownForest/art/pieces", source / "games")
    marks = {path.stem: json.loads(path.read_text()) for path in drawn.glob("*.json")}

    def shade(name, pictures):
        body = union(p.getchannel("A").point(lambda a: 255 if a > 250 else 0).getbbox() for p in pictures)
        end = (body[2] - pictures[0].width / 2) / 3
        return end, end + 54

    places = flat(to, 3, (), shade)
    for name, box in places.items():
        box[1] = round(box[1] - marks[name]["ground"], 1)
    write_places(to, places)


def bridge():
    to = folder("unitConversion/art", source / "games")
    # A laid log is stretched to its length, so it keeps its ends; the share as SHARES in bridge.py.
    write_places(to, flat(to, 3, shares={"shore": 0.42}, tiles=("shore",)))


def race():
    """The track repeats from side to side, and its grass fades into the clearing's."""
    to = folder("factDrill/art", source / "games")
    for name, (picture,) in drawings():
        alpha = solid(picture.getchannel("A"), 10)
        if name == "track":
            wide, high = picture.size
            fade = Image.new("L", (1, high))
            fade.putdata([min(255, min(y, high - 1 - y) * 255 // round(high * 0.24)) for y in range(high)])
            picture.putalpha(ImageChops.multiply(alpha, fade.resize((wide, high))))
        else:
            picture.putalpha(alpha.point(lambda a: a if a > 235 else round(a * 0.6)))
        picture.save(to / f"{name}.webp", quality=74, method=6)


def railway():
    to, places = folder("pattern/art", source / "games"), {}
    for name, pictures in drawings():
        if name.startswith("ring"):
            pictures[0].convert("RGB").save(to / f"{name}.webp", quality=64, method=6)
            continue
        # Each way it turns, in rows of COLUMNS; what shadow is left fades before the drawing's edge.
        side = pictures[0].width
        edge = [min(255, min(x, side - 1 - x) * 255 // round(side * 0.07)) for x in range(side)]
        across, down = Image.new("L", (side, 1)), Image.new("L", (1, side))
        across.putdata(edge)
        down.putdata(edge)
        fade = ImageChops.multiply(across.resize((side, side)), down.resize((side, side)))
        for picture in pictures:
            alpha = solid(picture.getchannel("A"), 26)
            picture.putalpha(ImageChops.multiply(alpha, fade))
        left, top, right, bottom = union(p.getchannel("A").getbbox() for p in pictures)
        left, top, right, bottom = left - 1, top - 1, right + 1, bottom + 1
        wide, high = right - left, bottom - top
        grid = Image.new("RGBA", (wide * COLUMNS, high * -(-len(pictures) // COLUMNS)))
        for i, picture in enumerate(pictures):
            grid.paste(picture.crop((left, top, right, bottom)), (i % COLUMNS * wide, i // COLUMNS * high))
        grid.save(to / f"{name}.webp", quality=60, method=6)
        places[name] = place_of((left - side / 2, top - side / 2, wide, high), 2, len(pictures))
    write_places(to, places)


def fall():
    """The squirrel stands on the ground, a leaf hangs round its middle; heights as `target` in fall.py."""
    to, places, marks = folder("wordCascade/art", source / "games"), {}, marked()
    for name, pictures in drawings():
        living = name.startswith("catcher")
        side = pictures[0].width
        scale = side / (190 if living else 100)
        for picture in pictures:
            alpha = solid(picture.getchannel("A"), 10)
            picture.putalpha(alpha.point(lambda a: a if a > 235 else round(a * 0.6)))
            if living:  # its long shadow fades before the drawing's edge
                fade = Image.new("L", (side, 1), 255)
                for x in range(side):
                    fade.putpixel((x, 0), max(0, min(255, round((side * 0.97 - x) * 255 / (side * 0.22)))))
                shown = picture.getchannel("A")
                light = ImageChops.multiply(shown, fade.resize((side, side)))
                picture.putalpha(ImageChops.lighter(light, shown.point(lambda a: a if a > 235 else 0)))
        box = union(p.getchannel("A").getbbox() for p in pictures)
        mark = marks.get(name, {})
        strip, (left, top, wide, high) = cut_strip(pictures, box, columns_of(mark))
        save(strip, to / name, mark, quality=78)
        foot = side / 2 + (0.27 * 230 * math.cos(math.radians(15)) * scale if living else 0)
        places[name] = place_of((left - side / 2, top - foot, wide, high), scale, len(pictures), mark)
    write_places(to, places)


def grid_of(to, name, pictures, lift):
    """Pictures of 150 units a side, cut to what is drawn and laid in rows of COLUMNS; returns their place."""
    side = pictures[0].width
    scale = side / 150
    for picture in pictures:
        alpha = solid(picture.getchannel("A"), 10)
        if name == "shade":  # one flat tone, and the game says how dark
            most = alpha.getextrema()[1]
            alpha = alpha.point(lambda a, most=most: min(255, round(a * 400 / most)))
        else:  # the shadows lighter, as in the soft light of the other games
            alpha = alpha.point(lambda a: a if a > 235 else round(a * 0.6))
        picture.putalpha(alpha)
    left, top, right, bottom = union(p.getchannel("A").getbbox() for p in pictures)
    wide, high = right - left, bottom - top
    grid = Image.new("RGBA", (wide * min(COLUMNS, len(pictures)), high * -(-len(pictures) // COLUMNS)))
    for i, picture in enumerate(pictures):
        grid.paste(picture.crop((left, top, right, bottom)), (i % COLUMNS * wide, i // COLUMNS * high))
    grid.save(to / f"{name}.webp", quality=74, method=6)
    foot = side / 2 + lift * 230 * math.cos(math.radians(50)) * scale
    return [round(n / scale, 1) for n in (left - side / 2, top - foot, wide, high)]


def robo():
    """Each round the point it stands on; the robot's ways and frames in rows of COLUMNS."""
    to, places = folder("roboPath/art", source / "games"), {}
    for name, pictures in drawings():
        places[name] = grid_of(to, name, pictures, 0.12)
    write_places(to, places)


def snake():
    """Each round the point it stands on; the head's ways and faces in rows of COLUMNS."""
    to, places = folder("mathSnake/art", source / "games"), {}
    for name, pictures in drawings():
        if name in ("meadow", "trees"):
            picture = pictures[0] if name == "trees" else pictures[0].convert("RGB")
            picture.save(to / f"{name}.webp", quality=70, method=6)
            continue
        # The lift is the height of `target` in snake.py.
        places[name] = grid_of(to, name, pictures, 0.08 if name == "head" else 0.05)
    write_places(to, places)


def stars():
    """A figure lies in the units of its stars' plane, so that it fits them; the owl on the ground, by its height."""
    to, places = folder("starMapper/art", source / "games"), {}
    reach = json.loads((drawn / "reach.json").read_text())
    for name, pictures in drawings():
        if name == "camp":
            pictures[0].save(to / "camp.webp", quality=72, method=6)
            continue
        who = name.partition("-")[0]
        side = pictures[0].width
        if name == "owl":
            for picture in pictures:  # without its long shadow, since the fire is beside it
                picture.putalpha(picture.getchannel("A").point(lambda a: a if a > 235 else 0))
        else:
            for picture in pictures:
                picture.putalpha(solid(picture.getchannel("A"), 4))
        box = union(p.getchannel("A").getbbox() for p in pictures)
        mark = {"rests": True} if name == "owl" else {}
        strip, (left, top, *size) = cut_strip(pictures, box, columns_of(mark))
        save(strip, to / name, mark, quality=70, alpha_quality=80)
        scale = side / 200 if name == "owl" else side / (2 * reach[who])
        places[name] = place_of((left - side / 2, top - side / 2, *size), scale, len(pictures), mark)
    write_places(to, places)
    if (drawn / "marks.json").exists():
        write_json(to / "camp.json", json.loads((drawn / "marks.json").read_text()))


def cast(picture, land):
    """a drawn shadow once the land's own shade is taken off"""
    own = ImageMath.lambda_eval(
        lambda a: 255 - (255 - a["all"]) * 255 / a["max"](255 - a["land"], 1), all=picture.getchannel("A"), land=land
    )
    return solid(own.convert("L"), 14)


def save_scene(scene, to, quality):
    """the scene itself; and how the land shades itself there"""
    Image.open(drawn / f"{scene}.png").convert("RGB").save(to / f"{scene}.webp", quality=quality, method=6)
    return Image.open(drawn / f"{scene}-nothing.png").getchannel("A")


def save_layer(to, picture, scale, name):
    """what of the picture is not clear, and where it lies on the phone in the scene's units"""
    left, top, right, bottom = picture.getchannel("A").getbbox()
    picture.crop((left, top, right, bottom)).save(to / f"{name}.webp", quality=82, method=6)
    return place_of([left - 735 * scale, top, right - left, bottom - top], scale, 1)


def write_things(path, marks, things):
    before = json.loads(path.read_text()).get("things", {}) if path.exists() else {}
    write_json(path, {**marks, "things": merged(path.parent, before, things)})


def camps():
    """The four places of the child's camp, their things and the animals' spots. Of each thing: its shadow, which lies
    under all that stands in the camp; its parts as `left, top, width, height, foot` in the scene's units, where the
    foot says what stands before what; and a small picture of it to pick from."""
    to, things = folder("camp/art"), {}
    scenes = sorted(path.stem.removesuffix("-nothing") for path in drawn.glob("*-nothing.png"))
    for scene in scenes:
        land = save_scene(scene, to, 78)
        for path in sorted(drawn.glob(f"{scene}-*@shade.png")):
            name = path.stem.removesuffix("@shade")
            feet = json.loads((drawn / f"{name}.json").read_text())
            parts = [Image.open(drawn / f"{name}@{i}.png").convert("RGBA") for i in range(len(feet))]
            whole = Image.new("RGBA", parts[0].size)
            for picture in parts:
                picture.putalpha(solid(picture.getchannel("A")))
            for _, picture in sorted(zip(feet, parts), key=lambda one: one[0]):
                whole.alpha_composite(picture)
            scale = whole.width / 1860
            left, _, _, bottom = box = whole.getchannel("A").getbbox()
            card = whole.crop(box)
            card.thumbnail((288, 288), Image.LANCZOS)
            card.save(folder("camp/cards") / f"{name}.webp", quality=84, method=6)
            shade = Image.open(path).convert("RGBA")
            # The sun stands in front on the left, so what is dark further that way is noise on the water.
            soft, keep = round(16 * scale), Image.new("L", shade.size)
            keep.paste(255, (left, 0, shade.width, bottom))
            shade.putalpha(ImageChops.multiply(cast(shade, land), keep.filter(ImageFilter.GaussianBlur(soft / 2))))
            things[name] = {
                "shade": save_layer(to, shade, scale, f"{name}-shade"),
                "parts": [
                    [*save_layer(to, picture, scale, f"{name}-{i + 1}" if i else name), foot]
                    for i, (picture, foot) in enumerate(zip(parts, feet))
                ],
            }
    write_things(to / "places.json", {"spots": json.loads((drawn / f"{scenes[0]}.json").read_text())}, things)


def basket():
    """Its long shadow would be cut off at the picture's side: it is made lighter, and gone before the edge."""
    picture = Image.open(drawn / "basket.png").convert("RGBA")
    red, green, blue, alpha = picture.split()
    lit = ImageChops.lighter(ImageChops.lighter(red, green), blue).point(lambda v: 255 if v > 12 else 0)
    thing = ImageChops.lighter(lit, alpha.point(lambda a: 255 if a > 245 else 0))
    thing = ImageChops.multiply(thing, alpha.point(lambda a: 255 if a > 60 else 0))
    thing = thing.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
    fade, edge = Image.new("L", picture.size), picture.width * 0.16
    fade.putdata([
        round(115 * min(1, x / edge, (picture.width - 1 - x) / edge, (picture.height - 1 - y) / edge * 3))
        for y in range(picture.height)
        for x in range(picture.width)
    ])
    picture.putalpha(Image.composite(alpha, ImageChops.multiply(alpha, fade), thing))
    picture.save(folder("camp/art") / "basket.webp", quality=88, method=6)


def river():
    """The map, a full camp of each place over it, the raft and its way."""
    to, places = folder("camp/art"), {}
    land = save_scene("map", to, 66)  # its small trees weigh the most
    for one in sorted(drawn.glob("map-*.png")):
        if one.stem.endswith(("-nothing", "-all")):
            continue
        picture = Image.open(one)
        picture.putalpha(cast(picture, land))
        scale = picture.width / 1860
        # A shadow is all black and never quite solid.
        red, green, blue, alpha = picture.split()
        lit = ImageChops.lighter(ImageChops.lighter(red, green), blue).point(lambda v: 255 if v > 12 else 0)
        thing = ImageChops.lighter(lit, alpha.point(lambda a: 255 if a > 245 else 0))
        thing = ImageChops.multiply(thing, alpha.point(lambda a: 255 if a > 40 else 0))
        lowest = thing.filter(ImageFilter.MinFilter(3)).getbbox()[3] + 2 + round(16 * scale)
        # The sun stands in front, so no shadow falls lower than this: what does is noise on the water.
        # From so high the long shadows would lie as dark holes among the trees.
        picture.putalpha(Image.composite(alpha, alpha.point(lambda a: a * 2 // 5), thing))
        picture.paste((0, 0, 0, 0), (0, min(lowest, picture.height), picture.width, picture.height))
        places[one.stem] = save_layer(to, picture, scale, one.stem)
    write_things(to / "map.json", json.loads((drawn / "map.json").read_text()), places)


COLUMNS = 8  # as in the train's paintTrain.ts and the snake's pictures.ts
SETS = (
    animals,
    basket,
    bridge,
    camps,
    choir,
    fall,
    forest,
    him,
    deeds,
    objects,
    oak,
    pieces,
    race,
    railway,
    river,
    robo,
    run,
    scenes,
    ships,
    snake,
    stars,
)
{make.__name__: make for make in SETS}[WHAT]()
