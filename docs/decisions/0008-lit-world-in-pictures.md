# ADR-0008: The lit world is Blender pictures the browser moves

- **Status:** Accepted (2026-12-23), amended 2026-12-24
- **Supersedes:** none
- **Superseded by:** none
- **Related:** [ADR-0005](0005-rounds-and-progress-per-learner.md), [ADR-0007](0007-immersive-play-area-and-webgl.md), [ADR-0009](0009-nupukas-one-lit-shell.md) (everything around the games)

## Context

The games look like they come from different apps: neon, gradients, emoji and half-empty screens. The operator chose one lit 3D world for them, a forest and a lake where each game is a place, with Kaalud first. The scene, as modelled in Blender, has about 1.3 million triangles and 1800 objects, too many to draw live on a phone.

## Decision

1. A game in the world is a set of pictures: a wide background and each moving piece on its own, transparent, all drawn by the game's script in `art/` with one camera and one sun. The browser puts them together and moves them with CSS (`src/components/world/`). A living piece, an animal or the squirrel, is a strip of frames in one picture: ten poses in which it rests, blinks, looks round and sings, or eight steps of a walk, a hop or a wingbeat. `art/alive.py` bends its solid model into them, `src/engine/alive.ts` says which shows when, and `Alive` turns the frames of every piece by one clock. Whoever walks has a strip for each way it goes, since a mirrored picture has its light on the wrong side. Kaalud's stage is 390 by 640 units.
2. The browser writes every number and letter over the pictures, so one picture serves every task and both languages.
3. What a child touches is a button laid over its picture, with a name, so a screen reader and the tests play the same game.
4. The stage uses ADR-0007's `barOver`, and the view stays mounted through a round (`renderKey`), so the raft crosses the lake from task to task.
5. A game whose pieces stand anywhere is drawn by a camera without perspective, so a piece looks the same wherever it lies: a ship on any square of the board, a stump anywhere along the run.
6. The run (Kujundite jooks) draws its pictures on a canvas, since everything on it moves every frame. Three strips of the bog, each repeating without a seam, slide past behind it at their own speeds, and follow the camera when it rises with the squirrel. The canvas covers the screen and is drawn no finer than an old tablet can fill.
7. Each game has its own set, at most 900 KB (the animals', at most 5 MB), beside its view (`src/games/<mechanic>/art/`; Kaalud's, the first, in `src/components/world/art/`). Games with one mechanic in common share a place, its set and its stage: Sõnameister, Silbimeister and Tähedetektiiv lay blocks on a log under the squirrel's oak (`src/components/oak/`). The run ends at that oak and borrows its trunk and nest. The animals, the leaf heap and the magpie are one more set (`src/components/animals/`), for games on the oak's clearing (Haraka mälumäng, Haraka summad and Sõnakosk among them), for Laulurong and for Sild, whose river is Kaalud's lake between two banks of the run's. All are fetched two seconds after the app has started, whichever game is played, so a deploy while it sits open does not take them away. `WorldFrame` gives every game the same place for its question, hints and safe edges.

8. Tähistaevas joins it under a sky that turns (ADR 0007, 2026-12-24). Its ten figures are modelled on the plane of their own stars (`art/stars.py`, `art/stars.json`), so a picture lies on them wherever they stand, and each is drawn alive and as glass, for before it is home. The child turns the sky itself, which is one named surface; in a finding task each figure in sight is also a named button for a key or a screen reader.

## Alternatives considered

**three.js, live.** Rejected for games whose camera stands still: it costs a 3D library, a model light enough for a phone, and a second light to match, for a picture that looks the same. A game whose camera turns or moves in depth may still choose it under ADR-0007; the run's camera only slides, which strips do.

**One picture with SVG pieces on top.** Rejected: drawn pieces on a lit picture look like stickers, which is the fault being mended.

## Consequences

- Kaalud's answer is no longer a choice among options but a sum the child builds from weights of 1, 2, 5 and 10. The squirrel holds the scale until the child lets go, so the sum comes before the result, and the tilt shows how far off it was. Lives, rounds and levels stay as ADR-0005 has them.
- Kaalud's pictures are about 470 KB, the ships' 820 KB, the run's 700 KB, the oak's 670 KB, the train's 890 KB, the bridge's 150 KB, the night camp's 540 KB and the animals' 2.4 MB, in memory before the first task shows and kept offline like every built file.
- A new look for a piece means a new render; a piece can turn or bend only in the frames drawn for it, else it moves, tilts and scales.
- In Laevade uputamine a right answer gives three cones to shoot into the mist and only a miss uses one up. In Kujundite jooks the runner waits at a gate until the child picks a shape, where the old game asked for the answer by jump height at full speed. Between the gates are five stretches, each with a move of its own (stumps, lily leaves, ropes, a slide and a glide), since a run of nothing but jumps soon felt the same.
- Under the oak a full log is judged at once. A wrong word costs a life and keeps its right blocks, where the old games showed the answer and started the word over; the word found then is no first try. A hint that fills the log costs no life. Vowels are red and consonants blue, except in Tähedetektiiv, where the colour would give the answer away.
- Comparing numbers is a race for heaps of nuts with a magpie (Kiirem kui harakas): the sign between two numbers is shown after each grab, where the old game asked for it, and both hoards are counted at the end.
- The sentences that say where something is are a hide and seek (Peitus) on one meadow of five things, where the old game had twenty scenes of small pictures: fewer words, but each sentence is about what the child sees, and in the second half it reads where the fox looks (`kivi taha`) and hides elsewhere.
- Reading a clock is setting one (Päev kellaga): the child turns the hands, the light of the home scene turns with them, and a thing of the day happens at its time, where the old game asked which of four labels a clock showed. Morning and evening are now part of the answer, and the clock's hands are drawn in the page, since a picture cannot turn.
- Converting units is building a bridge (Sild): the logs on the shore show only their marks, in mixed units, and how long each is shows when it is laid, where the old game asked for one number among four. The child adds up in two units at once, so a mistake is a log of the wrong length and not a wrong digit. The raft of the old quizzes went with it.
- Continuing a pattern is a train that sings (Laulurong): every animal has its own note, so a wrong one is heard as well as seen, and the train stops at it. The child fills several cars at once, and later finds the one a magpie swapped, where the old game asked for the next picture among three. The engine and a wagon are drawn from 48 and 24 sides instead of turned, since a turned picture has its light on the wrong side. Patterns that grow are left out: eight cars are too few to tell one from a mistake.
- The two memory games are one, played against a magpie (Haraka mälumäng with pictures and words, Haraka summad with sums): cards turned over alone had nobody to win against and no reason to watch. The magpie's turns show the child faces too, its memory is a chance that grows with the level, and it swaps two heaps in sight. A word, a sum or a number stands on a sign; a picture is a living animal where there is one, else the small one from the sheet.
- Word Cascade's columns are leaves that fall from the oak (Sõnakosk): a word is caught with the whole body of the game, by running, where the old game asked for quick taps on letters that went by, three wrong ones at a time.
- The 60-second drill is a race (Tehtesprint): a right answer is a leap and an animal runs beside the squirrel, where the old game counted answers against a clock and asked for nine in ten to be right. Who is ahead is seen, not read, and no answer needs a key to confirm it.
- Roborada keeps the cards after a run that failed and shows the one that went wrong, where the old game cleared them and the child began again: mending a plan is what the game teaches.
- Kujundaja's blocks are SVG and not drawn in Blender: a block that is turned needs its light from the same side as before. Its figures come alive when done, where the old game said only that the puzzle was right.
- With Kujundaja and Tähistaevas (2026-12-24) every game is in the lit world.
- Constellations are brought home or found and no longer drawn star by star (Tähistaevas): a child turns the sky with a whole hand's movement, the notes climb as the figure nears its stars, and no star has to be hit. The names, the folk names and the stories are on the card, the last two behind a book.
