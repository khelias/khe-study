# The lit world's pictures and the app's sounds

Every scene, thing and icon of the app is drawn in Blender ([ADR 0008](../docs/decisions/0008-lit-world-in-pictures.md),
[ADR 0009](../docs/decisions/0009-nupukas-one-lit-shell.md)). Nothing here is
deployed or needed by a build: the finished pictures are committed under
`src/components/` and `public/`.

It runs on a Mac with Blender 5.3, beside a checkout of khe-sites, whose
`film/kit.py` holds the modelling helpers (last used at khe-sites `b4b251a`);
`KHE_REPOS` names their folder when it is elsewhere. `scenery.py` has what the
scenes share: materials, trees, land, water, the squirrel, the sun. Below,
`draw` stands for

    /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python

Keep each folder below for its own set, since `pack.py` writes every picture in
it. The arguments after `--` are named at the top of each script.

## Kaalud

The pieces land in `src/components/world/art/`, with `places.json` saying where
each sits on the stage of 390 by 640 units and where the scale turns and hangs.
The whole set takes about two minutes.

    art/render.sh /tmp/world 32 2 background
    art/render.sh /tmp/world 64 2.5 raft pier beam pan
    art/render.sh /tmp/world 64 3 weight-1 weight-2 weight-5 weight-10 weight-known
    art/render.sh /tmp/world 64 3 squirrel-hold squirrel-happy squirrel-oops
    uv run --with pillow python art/pack.py pieces /tmp/world

## The home and arrival scenes

Drawn wide, so one picture serves a phone and a desktop. Each also writes where
things stand in it, which `pack.py` gathers into `scenes/places.json`.

    draw art/home.py -- home /tmp/scenes/home.png 128 2
    draw art/home.py -- arrival /tmp/scenes/arrival.png 128 2
    uv run --with pillow python art/pack.py scenes /tmp/scenes

## A thing per game

A game is a function in `objects.py` named as its mechanic; a name after the
size draws only that one.

    draw art/objects.py -- /tmp/things 96 320
    uv run --with pillow python art/pack.py objects /tmp/things

The acorn is the app's mark, not a thing on a page, so it is drawn on its own:

    draw art/objects.py -- /tmp/mark 128 1000 acorn
    uv run --with pillow python art/icon.py /tmp/mark/acorn.png

`public/favicon.svg` is drawn by hand after it.

## The small pictures

`words.json` names the Fluent Emoji file for each emoji in the packs, badges and
stickers. `sheet.py` downloads the missing ones from the pinned commit into the
folder given, adds our squirrel and writes `src/components/pictures/sheet.webp`.

    uv run --with pillow python art/sheet.py /tmp/fluent /tmp/world/squirrel-happy.png

## The sounds

`art/sounds.py` computes every sound of the app (wood, water, a kannel's
strings) into `src/assets/sounds/`; `src/engine/audio.ts` says when each is
played. No recording is used, so no licence is needed. It runs on a Mac, whose
`afconvert` writes the files:

    uv run --with numpy python art/sounds.py
