"""Puts every small picture of the app on one sheet: the pictures of Microsoft's Fluent Emoji (MIT) that stand for the
words, badges and stickers, with the lit world's own squirrel among them. art/words.json names each one's file; a picture that is
not in CACHE_DIR yet is downloaded from the pinned commit:
uv run --with pillow python art/sheet.py CACHE_DIR SQUIRREL.png (art/README.md)."""

import json
import math
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageOps

COMMIT = "1ffb34c752ecf5d402f04cfb4b392c77f57c54bc"
SOURCE = f"https://raw.githubusercontent.com/microsoft/fluentui-emoji/{COMMIT}/assets/"
CELL, GAP, COLUMNS = 144, 2, 18
here = Path(__file__).resolve().parent
to = here.parent / "src/components/pictures"
cache = Path(sys.argv[1])


def picture(path):
    file = cache / path.replace("/", "_").replace(" ", "_")
    if not file.exists():
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(urllib.request.urlopen(SOURCE + urllib.parse.quote(path), timeout=30).read())
    return Image.open(file).convert("RGBA")


def pair(paths):
    """two pictures side by side, for what the set draws only alone"""
    both = Image.new("RGBA", (256, 256))
    for i, path in enumerate(paths):
        one = picture(path).resize((166, 166), Image.LANCZOS)
        both.alpha_composite(ImageOps.mirror(one) if i and paths[0] == path else one, (i * 90, 52))
    return both


words = json.loads((here / "words.json").read_text())
with ThreadPoolExecutor(12) as pool:
    drawn = dict(zip(words, pool.map(lambda p: pair(p) if isinstance(p, list) else picture(p), words.values())))
squirrel = Image.open(sys.argv[2]).convert("RGBA")
squirrel = squirrel.crop(squirrel.getbbox())
drawn["🐿"] = ImageOps.pad(squirrel, (256, 256), color=(0, 0, 0, 0))

rows = math.ceil(len(drawn) / COLUMNS)
sheet = Image.new("RGBA", (COLUMNS * CELL, rows * CELL))
for i, one in enumerate(drawn.values()):
    size = CELL - 2 * GAP
    at = (i % COLUMNS * CELL + GAP, i // COLUMNS * CELL + GAP)
    sheet.alpha_composite(one.resize((size, size), Image.LANCZOS), at)
to.mkdir(parents=True, exist_ok=True)
sheet.save(to / "sheet.webp", quality=78, alpha_quality=80, method=6)
index = {"columns": COLUMNS, "rows": rows, "names": list(drawn)}
(to / "sheet.json").write_text(json.dumps(index, ensure_ascii=False) + "\n")
print(len(drawn), "pictures", (to / "sheet.webp").stat().st_size // 1024, "KB")
