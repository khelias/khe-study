"""Lallipall's logo and the app's icons, flat: the word with his face for the dot of its i, and the face alone
(art/README.md). The word is Bagel Fat One (OFL), kept as outlines, so the app loads no font for it.
uv run --with fonttools --with uharfbuzz python art/logo.py BagelFatOne-Regular.ttf"""

import subprocess
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parent.parent
SKIN, EAR, HAIR, LOCK, INK = "#f9bd98", "#ee9c78", "#7a4128", "#965537", "#17324d"
MOUTH, TONGUE, CHEEK, WOOL, KNIT, SUN = "#5e1a1c", "#e4685c", "#f28c78", "#b9bc84", "#939860", "#ffc22e"
TIGHT, FACE, LIFT, EDGE = -0.015, 0.6, 0.05, 0.12  # in ems: letter spacing, the face, its gap over the i, the outline


def line(d, colour, width):
    return f'<path d="{d}" fill="none" stroke="{colour}" stroke-width="{width}" stroke-linecap="round"/>'


def pair(y, r, colour, xs, extra=""):
    return "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{colour}"{extra}/>' for x in xs)


def ears(colour):
    return "".join(f'<ellipse cx="{x}" cy="57" rx="7.5" ry="9.5" fill="{colour}"/>' for x in (6, 94))


def tilted(inside):
    """he leans to the left, as in the word; the face is a circle of 88 in a square of 100"""
    return f'<g transform="rotate(-13 50 54)">{inside}</g>'


def head(inside):
    clip = '<clipPath id="head"><circle cx="50" cy="54" r="44"/></clipPath>'
    return f'{clip}<g clip-path="url(#head)"><path d="M0 0H100V100H0Z" fill="{SKIN}"/>{inside}</g>'


TUFTS = "M47 12C46 4 42 -1 36 -3M51 11C52 3 51 -4 47 -9M55 12C58 5 60 0 65 -3"


def face():
    cheeks = "".join(f'<ellipse cx="{x}" cy="69" rx="6.5" ry="5.5" fill="{CHEEK}" opacity=".7"/>' for x in (18, 82))
    return tilted(
        line(TUFTS, HAIR, 4.6)
        + ears(EAR)
        + head(
            f'<path d="M-2 41C20 39 44 35 66 24C74 32 88 39 102 42V-4H-2Z" fill="{HAIR}"/>'
            + line("M14 31C32 29 48 24 62 16M25 21C36 19 46 16 54 12", LOCK, 2.6)
            + f'<path d="M0 82C22 92 78 92 100 82V104H0Z" fill="{WOOL}"/>'
            + line("M0 82C22 92 78 92 100 82", KNIT, 2.4)
        )
        + cheeks
        + pair(55, 11.5, "#fff", (35, 65))
        + pair(56.5, 6.6, INK, (39, 69))
        + pair(54, 2.2, "#fff", (41.3, 71.3))
        + line("M22 43C27 39.5 34 39 41 41.5M59 40.5C66 38 73 38.5 78 42", LOCK, 4.8)
        + '<path d="M34 71C44 73.5 56 73.5 66 71C68 71 69 72.5 68.5 74.5C66 84.5 59 89.5 50 89.5C41 89.5 34 84.5 31.5 '
        + f'74.5C31 72.5 32 71 34 71Z" fill="{MOUTH}"/>'
        + '<path d="M36.5 71.6C45 73.5 55 73.5 63.5 71.6L62.5 76C54 78 46 78 37.5 76Z" fill="#fff"/>'
        + f'<path d="M40 86.3C44 81.5 56 81.5 60 86.3C54 90.5 46 90.5 40 86.3Z" fill="{TONGUE}"/>'
        + f'<ellipse cx="50" cy="65" rx="6.5" ry="5" fill="{EAR}"/>'
    )


def small_face():
    """what is left of him in a browser's tab"""
    return tilted(
        line("M47 14C46 5 42 0 35 -2M53 13C54 5 57 -1 63 -5", HAIR, 7)
        + head(f'<path d="M-4 40C20 39 45 34 66 22C75 32 88 38 104 41V-6H-4Z" fill="{HAIR}"/>')
        + pair(53, 13.5, "#fff", (35, 65))
        + pair(54, 7.6, INK, (39.5, 69.5))
        + '<path d="M31 69H69C71.5 69 73 71 72.5 73.5C70 85 61 91 50 91C39 91 30 85 27.5 73.5C27 71 28.5 69 31 69Z" '
        + f'fill="{INK}"/>'
    )


def round_him(width):
    """white round the face, so that it lies clear of the letters and of whatever is behind"""
    return tilted(
        f'<g fill="#fff" stroke="#fff" stroke-width="{width}"><circle cx="50" cy="54" r="44"/>{ears("#fff")}</g>'
        + line(TUFTS, "#fff", 4.6 + width)
    )


def write(path, box, inside):
    x, y, w, h = (round(n, 1) for n in box)
    path.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x:g} {y:g} {w:g} {h:g}">{inside}</svg>\n')


def word(font_file):
    font, shaped = TTFont(font_file), hb.Buffer()
    em, glyphs = font["head"].unitsPerEm, font.getGlyphSet()
    shaped.add_str("Lallıpall")
    shaped.guess_segment_properties()
    hb.shape(hb.Font(hb.Face(hb.Blob.from_file_path(font_file))), shaped)
    unit, at, letters, boxes = 1000 / em, 0, SVGPathPen(glyphs, ntos=lambda n: f"{n:.0f}"), []
    for info, pos in zip(shaped.glyph_infos, shaped.glyph_positions):
        glyph, move = glyphs[font.getGlyphName(info.codepoint)], Transform(unit, 0, 0, -unit, at, 0)
        glyph.draw(TransformPen(letters, move))
        bounds = BoundsPen(glyphs)
        glyph.draw(TransformPen(bounds, move))
        boxes.append(bounds.bounds)
        at += pos.x_advance * unit + TIGHT * 1000
    left, top, right, _ = boxes[4]
    size = FACE * 1000
    x, y = (left + right) / 2 - size / 2, top - LIFT * 1000 - size * 1.1 + 0.12 * size
    him = f'<g transform="translate({x:.0f} {y:.0f}) scale({size / 100:g})">{round_him(18)}{face()}</g>'
    outline, d = EDGE * 1000, letters.getCommands()
    foot = max(box[3] for box in boxes) + outline / 2
    # the tufts reach a fifth of the face over it, with the white round them
    box = (boxes[0][0] - outline / 2, y - 0.23 * size, 0, 0)
    box = (*box[:2], boxes[-1][2] + outline / 2 - box[0], foot - box[1])
    # each contour by itself, so that the eyes of a and p fill too
    edge = "".join(f'<path d="{one}Z"/>' for one in d.split("Z") if one)
    edge = f'<g fill="#fff" stroke="#fff" stroke-width="{outline:g}" stroke-linejoin="round">{edge}</g>'
    write(root / "src/components/lallipall/logo.svg", box, f'{edge}<path d="{d}" fill="{INK}"/>{him}')


def tile(drawn, share, corner=0):
    """a face taking `share` of a yellow square of 100"""
    middle = f"translate({50 - 50 * share:.4g} {54 - 48 * share:.4g}) scale({share:g})"
    return f'<rect width="100" height="100" rx="{corner}" fill="{SUN}"/><g transform="{middle}">{drawn}</g>'


def png(name, size, inside):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{inside}</svg>'
    to = str(root / "public" / name)
    subprocess.run(["rsvg-convert", "-w", str(size), "-h", str(size), "-o", to], input=svg.encode(), check=True)


word(sys.argv[1])
write(root / "public/favicon.svg", (0, 0, 100, 100), tile(small_face(), 0.8, 22))
for size in (180, 192, 512):
    png(f"icon-{size}.png", size, tile(face(), 0.78))
png("icon-maskable-512.png", 512, tile(face(), 0.62))
