"""Cuts each drawn piece to its picture and writes it as webp, with where it sits on the stage:
uv run --with pillow python art/pack.py DRAWN_DIR (art/README.md)."""

import json
import sys
from pathlib import Path

from PIL import Image, ImageChops

FAINT = 10
drawn = Path(sys.argv[1])
to = Path(__file__).resolve().parents[1] / "src/components/world/art"
to.mkdir(parents=True, exist_ok=True)
places = {}
for path in sorted(drawn.glob("*.png")):
    picture = Image.open(path)
    if path.stem == "background":
        picture.convert("RGB").save(to / "background.webp", quality=80, method=6)
        continue
    scale = picture.width / 390
    # a shadow fades out over the whole stage, and its cut edge would show as a line in the water
    alpha = picture.getchannel("A").point(lambda a: max(0, a - FAINT) * 255 // (255 - FAINT))
    fade = Image.new("L", (390, 1), 255)
    for x in range(20):
        fade.putpixel((389 - x, 0), x * 255 // 20)  # the raft's shadow runs off the stage on the right
    alpha = ImageChops.multiply(alpha, fade.resize(alpha.size))
    picture.putalpha(alpha)
    left, top, right, bottom = alpha.getbbox()
    picture.crop((left, top, right, bottom)).save(to / f"{path.stem}.webp", quality=84, method=6)
    places[path.stem] = [round(n / scale, 1) for n in (left, top, right - left, bottom - top)]
marks = json.loads((drawn / "marks.json").read_text())
(to / "places.json").write_text(json.dumps({"marks": marks, "pieces": places}, indent=2) + "\n")
