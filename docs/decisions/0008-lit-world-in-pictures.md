# ADR-0008: The lit world is Blender pictures the browser moves

- **Status:** Accepted (2026-12-23)
- **Supersedes:** none
- **Superseded by:** none
- **Related:** [ADR-0005](0005-rounds-and-progress-per-learner.md), [ADR-0007](0007-immersive-play-area-and-webgl.md), [ADR-0009](0009-nupukas-one-lit-shell.md) (everything around the games)

## Context

The games look like they come from different apps: neon, gradients, emoji and half-empty screens. The operator chose one lit 3D world for them, a forest and a lake where each game is a place, with Kaalud first. The scene, as modelled in Blender, has about 1.3 million triangles and 1800 objects, too many to draw live on a phone.

## Decision

1. A game in the world is a set of pictures: a wide background and each moving piece on its own, transparent, all drawn by `art/world.py` with one camera and one sun. The browser puts them together on a stage of 390 by 640 units and moves them with CSS (`src/components/world/`).
2. The browser writes every number and letter over the pictures, so one picture serves every task and both languages.
3. What a child touches is a button laid over its picture, with a name, so a screen reader and the tests play the same game.
4. The stage uses ADR-0007's `stage: 'immersive'` with `barOver`, and the view stays mounted through a round (`renderKey`), so the raft crosses the lake from task to task.

## Alternatives considered

**three.js, live.** Rejected for games whose camera stands still: it costs a 3D library, a model light enough for a phone, and a second light to match, for a picture that looks the same. A game whose camera moves may still choose it under ADR-0007.

**One picture with SVG pieces on top.** Rejected: drawn pieces on a lit picture look like stickers, which is the fault being mended.

## Consequences

- Kaalud's answer is no longer a choice among options but a sum the child builds from weights of 1, 2, 5 and 10. The squirrel holds the scale until the child lets go, so the sum comes before the result, and the tilt shows how far off it was. Lives, rounds and levels stay as ADR-0005 has them.
- The world's pictures are about 350 KB, loaded before the first task shows and kept offline like every built file.
- A new look for a piece means a new render; a piece cannot turn, only move, tilt and scale.
- Until the other games move in, Kaalud looks newer than they do.
