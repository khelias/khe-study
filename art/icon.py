"""The app's icons from the drawn acorn: public/icon-*.png (art/README.md).
uv run --with pillow python art/icon.py ACORN.png"""

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

BIG = 1024
SKY = ((233, 243, 238), (143, 196, 214))
HILL = ((122, 178, 96), (63, 122, 74))
to = Path(__file__).resolve().parent.parent / "public"


def shade(colours):
    """a square from the first colour at the top to the second at the foot"""
    ramp = Image.linear_gradient("L").resize((BIG, BIG))
    return Image.composite(Image.new("RGB", ramp.size, colours[1]), Image.new("RGB", ramp.size, colours[0]), ramp)


def icon(acorn, height):
    """the acorn, `height` of the square, on a hill under the sky"""
    ground = shade(SKY)
    hill = Image.new("L", ground.size)
    ImageDraw.Draw(hill).ellipse((-BIG * 0.45, BIG * 0.66, BIG * 1.45, BIG * 2.1), fill=255)
    ground.paste(shade(HILL), mask=hill.filter(ImageFilter.GaussianBlur(1.5)))
    tall = round(BIG * height)
    nut = acorn.resize((round(acorn.width * tall / acorn.height), tall), Image.LANCZOS)
    x, y = (BIG - nut.width) // 2, round((BIG - tall) * 0.5)
    shadow = Image.new("L", ground.size)
    foot = y + tall
    ImageDraw.Draw(shadow).ellipse(
        (BIG / 2 - tall * 0.32, foot - tall * 0.09, BIG / 2 + tall * 0.42, foot + tall * 0.05), fill=120
    )
    ground.paste((22, 52, 38), mask=shadow.filter(ImageFilter.GaussianBlur(BIG * 0.018)))
    ground.paste(nut, (x, y), nut)
    return ground


drawn = Image.open(sys.argv[1]).convert("RGBA")
drawn = drawn.crop(drawn.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox())
for size in (180, 192, 512):
    icon(drawn, 0.74).resize((size, size), Image.LANCZOS).save(to / f"icon-{size}.png", optimize=True)
icon(drawn, 0.58).resize((512, 512), Image.LANCZOS).save(to / "icon-maskable-512.png", optimize=True)
