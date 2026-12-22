# The lit world's pictures and the app's sounds

The scene behind Kaalud, drawn piece by piece in Blender ([ADR 0008](../docs/decisions/0008-lit-world-in-pictures.md)).
Nothing here is deployed or needed by a build: the pictures are committed in
`src/components/world/art/`, with `places.json` saying where each sits on the
stage of 390 by 640 units and where the scale turns and hangs.

It runs on a Mac with Blender 5.3, beside a checkout of khe-sites, whose
`film/kit.py` holds the modelling helpers (last used at khe-sites `b4b251a`);
`KHE_REPOS` names their folder when it is elsewhere.

    art/render.sh /tmp/world 32 2 background
    art/render.sh /tmp/world 64 2.5 raft pier beam pan
    art/render.sh /tmp/world 64 3 weight-1 weight-2 weight-5 weight-10 weight-known
    art/render.sh /tmp/world 64 3 squirrel-hold squirrel-happy squirrel-oops
    uv run --with pillow python art/pack.py /tmp/world

The arguments are the folder, the samples, the pixels per stage unit and the
pieces. The whole set takes about two minutes. `pack.py` writes every piece in
the folder, so keep the set together. `beam` also writes the points the game
moves the pieces about, which `pack.py` puts in `places.json`.

## The sounds

`art/sounds.py` computes every sound of the app (wood, water, a kannel's
strings) into `src/assets/sounds/`; `src/engine/audio.ts` says when each is
played. No recording is used, so no licence is needed. It runs on a Mac, whose
`afconvert` writes the files:

    uv run --with numpy python art/sounds.py
