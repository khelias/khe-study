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

## Living pieces

An animal or the squirrel is drawn as frames, `NAME@0.png`, `NAME@1.png` and so on, which `pack.py` lays in one
picture. `joints.py` gives it a body with joints: the head is the one its own script draws, and trunk, legs and tail
are built anew in every frame from a few measures of that animal (`BUILDS`), so that a planted foot stays where it is. At rest it has
24 frames (a blink in halves, a look each way, a call, a tilt of the head, the tail), on its way four in which it gets up
and sixteen of one stride, to the left (`-walk`) and to the right (`-walk-right`), or sixteen of a wingbeat, and at its food twelve (`-eat`); the order is
that of `src/engine/alive.ts`. How far a stride goes is written beside the box, and the script stops when a planted foot of a
four-legged one or a bird would slide; the frog's leap and the snail's creep have a measure given by hand. `alive.py` has the heads, and bends the small ones that have no legs to speak of. The pieces with
joints are packed as AVIF, since they are six times the frames of the old row.

A frame that is already in the folder is not drawn again, so a changed one needs a new folder. `pack.py` leaves the
pieces of a game that are not in the folder as they were, so one piece can be drawn anew on its own.

## Kaalud

The pieces land in `src/components/world/art/`, with `places.json` saying where
each sits on the stage of 390 by 640 units and where the scale turns and hangs.
The whole set takes about two minutes.

    art/render.sh /tmp/world 32 2 background
    art/render.sh /tmp/world 64 2.5 raft pier beam pan
    art/render.sh /tmp/world 64 3 weight-1 weight-2 weight-5 weight-10 weight-known
    uv run --with pillow python art/pack.py pieces /tmp/world

## Laevade uputamine and Kujundite jooks

Both are drawn by a camera without perspective, so a piece fits anywhere. The
scale is pixels per unit of the game: 66 units to a square of the board, 190 to
a Blender unit in the run. `pack.py` writes them beside each game's view
(`src/games/battlelearn/art/`, `src/games/shapeDash/art/`) at the scales named
here, with `places.json` for where a piece lies round the point it stands on.
With no names a script draws everything, and `pack.py` packs what it finds; the run's three strips are drawn on
their own, at a lower scale, and `pack.py` makes its water and slope smaller.

    draw art/ships.py -- /tmp/ships 64 3
    uv run --with pillow python art/pack.py ships /tmp/ships
    draw art/run.py -- /tmp/run 64 3.5
    draw art/run.py -- /tmp/run 96 1.7 far middle near
    uv run --with pillow python art/pack.py run /tmp/run
    npx prettier --write 'src/games/*/art/places.json'

## The squirrel's oak

Sõnameister, Silbimeister and Tähedetektiiv share it. Drawn like the two above,
60 units to a letter block, but the clearing, which has perspective; `pack.py`
writes to `src/components/oak/art/` and fades the blocks' long shadows.

    draw art/oak.py -- /tmp/oak 64 3
    uv run --with pillow python art/pack.py oak /tmp/oak
    npx prettier --write src/components/oak/art/places.json

## The animals

The animals, the squirrel of every game but the run and Sõnakosk, the magpie, the leaf heap, the sign, the tree, the house, the soup and the
train, in units of the oak, for the games on its clearing. Each is drawn with a
json beside it that says where the ground is; `-walk` is one on its feet, `-fly` a bird on the wing, and `-eat` one at
its food, for those who are given some in the camps (`EATERS`). `pack.py`
writes to `src/components/animals/art/`, and where the food of an `-eat` is to `src/components/camp/art/meals.json`. All of them take about an hour and a half with two Blenders, each with half of
the names after the scale.

    draw art/animals.py -- /tmp/animals 48 3
    uv run --with 'pillow>=12' python art/pack.py animals /tmp/animals
    npx prettier --write src/components/animals/art/places.json src/components/camp/art/meals.json

## The learner's forest

Oma mets' clearing and the things in it, each in four seasons, and what the
animals leave behind; `pack.py` writes to `src/games/ownForest/art/`. The
clearing has the oak's measures. Things and signs are drawn at different scales,
so each has a folder. All of it takes about half an hour. The animals are those above.

    draw art/forest.py -- /tmp/forest 64 2
    uv run --with pillow python art/pack.py forest /tmp/forest
    draw art/signs.py -- /tmp/signs 64 3
    uv run --with pillow python art/pack.py forest /tmp/signs
    npx prettier --write src/games/ownForest/art/places.json

What the animals' deeds need besides, the beaver's stream, dam and trees and the
jay's acorns, is `deeds.py`; what they eat is `foods.py`; the bee, the hive and
the gliding flying squirrel are `own.py`. `pack.py` writes them to
`src/games/ownForest/art/pieces/`.

    draw art/deeds.py -- /tmp/deeds 64 3
    draw art/foods.py -- /tmp/deeds 64 3
    draw art/own.py -- /tmp/deeds 64 3
    uv run --with pillow python art/pack.py deeds /tmp/deeds
    npx prettier --write src/games/ownForest/art/pieces/places.json

## The bridge

Sild's logs, sign, jugs, trough, cart and near shore, in the animals' units;
`pack.py` writes to `src/games/unitConversion/art/`.

    draw art/bridge.py -- /tmp/bridge 64 3
    uv run --with pillow python art/pack.py bridge /tmp/bridge
    npx prettier --write src/games/unitConversion/art/places.json

## The map in Lallipall

The far shore on the map (`src/games/lallipall/art/shore.webp`) is the top 400 of 1000 rows of the bog
itself, photographed in a browser 1600 wide on track 1 with the signs hidden:

    cwebp -q 82 -crop 0 0 1600 400 wide.png -o src/games/lallipall/art/shore.webp

## The night choir

Öine metsakoor's clearing by a lake, a `tall` and a `wide` one, seen with perspective. The sky is left open, since
the game turns it from night to dawn. `marks.json` says where the callers hide, where the birds that were found sit
and where the fire is; `pack.py` writes to `src/games/forestChoir/art/`.

    draw art/choir.py -- /tmp/choir 64 1.4
    uv run --with pillow python art/pack.py choir /tmp/choir
    npx prettier --write src/games/forestChoir/art/places.json

## The railway

Laulurong's two clearings with their rails, a tall and a wide one, and the engine
and a wagon from every side, in the animals' units; `pack.py` lays the sides in a
grid and writes to `src/games/pattern/art/`. The half axes of the rails and
the camera's 40 degrees are also in the game's `layout.ts`.

    draw art/railway.py -- /tmp/railway 64 2
    uv run --with pillow python art/pack.py railway /tmp/railway
    npx prettier --write src/games/pattern/art/places.json

## The snake's meadow

Numbrimadu's grass, its row of trees, the balls of the snake's body, its head
turned sixteen ways with four faces each, the apple, the berry, the stones and the
burrow, in the animals' units; `pack.py` writes to `src/games/mathSnake/art/`.
The body and the head are drawn without a shadow, since the game lays one
(`shade`) under each ball.

    draw art/snake.py -- /tmp/snake 64 1.5 meadow
    draw art/snake.py -- /tmp/snake 64 2 trees
    draw art/snake.py -- /tmp/snake 64 2.5
    uv run --with pillow python art/pack.py snake /tmp/snake
    npx prettier --write src/games/mathSnake/art/places.json

## The falling leaves

Sõnakosk's squirrel with its basket (standing, running each way and dizzy), the
leaves that carry the letters and the chestnut; `pack.py` writes to
`src/games/wordCascade/art/`.

    draw art/fall.py -- /tmp/fall 72 3
    uv run --with pillow python art/pack.py fall /tmp/fall
    npx prettier --write src/games/wordCascade/art/places.json

## The robot's board

Roborada's robot, four ways with four frames each and dizzy and happy, and what its
board is laid of: slabs, ice, boulders, the charger, nuts, a key and a gate. They lie
on the snake's meadow; `pack.py` writes to `src/games/roboPath/art/`.

    draw art/robo.py -- /tmp/robo 64 2.5
    uv run --with pillow python art/pack.py robo /tmp/robo
    npx prettier --write src/games/roboPath/art/places.json

## The race

The post at Võidujooks's finish; its stones are Roborada's slabs, its squirrel the
oak's and its rivals the shared animals. `pack.py` writes to
`src/games/factDrill/art/`.

    draw art/race.py -- /tmp/race 72 2
    uv run --with pillow python art/pack.py race /tmp/race

## The night camp

Tähistaevas' clearing with its owl, and the ten figures that go home to their stars. A figure is modelled on the
plane of its own stars, whose places are in `art/stars.json` (tenths of a degree, as `tangentPoints` in
`src/games/starMapper/sky/frame.ts` gives them); `REACH` says how far each goes from its middle. As glass a figure is
small, being only a soft rim.

    draw art/stars.py -- /tmp/stars 64 1 camp
    draw art/stars.py -- /tmp/stars 64 1.5 owl
    draw art/stars.py -- /tmp/stars 64 2.2 ursa_major ursa_minor cassiopeia orion cygnus lyra pegasus leo corona_borealis gemini
    draw art/stars.py -- /tmp/stars 48 1.2 ursa_major-glass ursa_minor-glass cassiopeia-glass orion-glass cygnus-glass lyra-glass pegasus-glass leo-glass corona_borealis-glass gemini-glass
    uv run --with pillow python art/pack.py stars /tmp/stars
    npx prettier --write 'src/games/starMapper/art/*.json'

## The camps and the map

Home is one of four camps, drawn wide, so one picture serves a phone and a desktop.
`bank.py` has their land by the river, `camp.py` the four seasons on it and each
thing a child can put there: `THING@shade.png` its shadow on a bare ground, which
lies under everyone in the camp, and `THING@0.png` and on its parts without one. `part(x, y)`
(`stand` calls it) begins a part, and where it stands says who is before it; two that
stand apart, as the logs by the fire, are two parts, or one of them lies over whoever stands between. `PLACE-nothing.png` is the
ground alone, which `pack.py` takes away from the shadows. It writes the layers, `places.json`
with where each lies and where the animals stand, and the pictures of the
things by themselves for the panel they are picked from. `map.py` draws the river
from above, a full camp of each place as a layer, and the raft; its way is in
`map.json`. All of it takes about twenty minutes. Names after the scale draw only those things, and
the place's own name its scene; `PLACE.json` is written anew each time.

    for place in summer autumn winter sea; do draw art/camp.py -- $place /tmp/camps 64 2; done
    draw art/map.py -- map /tmp/map 64 2
    uv run --with pillow python art/pack.py camps /tmp/camps
    uv run --with pillow python art/pack.py river /tmp/map
    npx prettier --write 'src/components/camp/art/*.json'

The basket of food in the camp, in the child's hands and at a round's end is one picture:

    draw art/basket.py -- /tmp/basket 64 9
    uv run --with pillow python art/pack.py basket /tmp/basket

## The arrival scene and Keera kella's

Drawn as wide, on the same land. Each also writes where
things stand in it, which `pack.py` gathers into `scenes/places.json`. `home` was
the home page before the camps and is the place of Keera kella.

    draw art/home.py -- home /tmp/scenes/home.png 128 2
    draw art/home.py -- arrival /tmp/scenes/arrival.png 128 2
    uv run --with pillow python art/pack.py scenes /tmp/scenes

## Lallipall's animals

Lallipall is live 3D, so its animals are those of Oma mets as light meshes with a colour a corner:
`lallipall.py` writes them to `src/games/lallipall/stage/beasts/`, and `scene/beasts.ts` there reads them. The
ball, the hats and the places are made in the game's own code.

    draw art/lallipall.py

## A thing per game

A game is a function in `objects.py` named as its mechanic; a name after the
size draws only that one.

    draw art/objects.py -- /tmp/things 96 320
    uv run --with pillow python art/pack.py objects /tmp/things

## Lallipall, the logo and the icons

Lallipall in the camp, on the raft and at a round's end is the game's own ball: `him.mjs` opens
`him-model.ts` in a browser and writes his model with each hat and face, and `him.py` draws them, eleven
frames a hat (`alive.py`'s ten and a sorry one). A change of the ball or of a hat in the game wants both again.

    node art/him.mjs /tmp/him/model
    draw art/him.py -- /tmp/him/model /tmp/him 56 3
    uv run --with pillow python art/pack.py him /tmp/him
    npx prettier --write src/components/lallipall/art/places.json

The logo is flat. `logo.py` sets the word in Bagel Fat One, from Google Fonts, and writes it as outlines with his
face over the i, the favicon with a simpler face, and the icons (it needs `rsvg-convert`):

    uv run --with fonttools --with uharfbuzz python art/logo.py /tmp/BagelFatOne-Regular.ttf

The picture chats show for the app's link has him drawn large:

    draw art/him.py -- /tmp/him/model /tmp/large 160 9 none@0
    node art/share.mjs /tmp/large/none@0.png

## The pages for a parent

Their pictures are the games themselves, taken from the dev server with a task on the screen, into `public/pages/`:

    npx playwright test -c art/pages.config.ts

## The small pictures

`words.json` names the Fluent Emoji file for each emoji of the badges, the
stickers and the first words, `more-words.json` for those only later words use.
`sheet.py` downloads the missing ones from the pinned commit into the folder
given and writes `sheet.webp`, with our squirrel, or `more.webp` to
`src/components/pictures/`.

    uv run --with pillow python art/sheet.py /tmp/fluent sheet /tmp/animals/squirrel@0.png
    uv run --with pillow python art/sheet.py /tmp/fluent more

## The sounds

`art/sounds.py` computes the sounds of the app but one (wood, water, a kannel's
strings, the song train's singers) into `src/assets/sounds/`; `src/engine/audio.ts` says when each is
played. No recording is used in these, so no licence is needed. It runs on a Mac, whose
`afconvert` writes the files:

    uv run --with numpy python art/sounds.py

Names after it make only those.

The one is an animal eating in the camp: `art/chew.py` cuts it out of a recording fetched by hand from the page it names, and
writes `public/licenses/chewing.txt`.

    uv run --with numpy python art/chew.py RECORDING

The animals' voices in the camps, Oma mets and Öine metsakoor are real recordings: `art/voices.py` names each one's author, licence and
page, cuts one short call out without its background into `src/components/animals/voices/` and writes
`public/licenses/animal-voices.txt`, which goes out with the app. The recordings themselves are not kept here; fetch
them by hand into one folder, named after the animals. An animal without a free and clean recording has no voice (the
bear's roar was too rough, 2026-12-27). It also writes `alike.json`, the pairs that are taken for one another. A name after the folder cuts only that one:

    uv run --with numpy python art/voices.py RECORDINGS_DIR
