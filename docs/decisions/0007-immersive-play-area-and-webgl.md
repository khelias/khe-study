# ADR-0007: An immersive play area, and WebGL in a lazy chunk

- **Status:** Accepted (2026-11-27), amended 2026-12-05, 2026-12-23, 2026-12-24 and 2026-12-25
- **Supersedes:** none
- **Superseded by:** none
- **Related:** [ADR-0009](0009-nupukas-one-lit-shell.md), [ADR-0005](0005-rounds-and-progress-per-learner.md), [estate ADR-035](https://github.com/khelias/khe-architecture/blob/main/decisions/035-family-shell-and-design-check-with-its-exceptions.md)

## Context

Every game's play area was a bounded panel, at most `max-w-2xl` wide, with padding, inside the shell. The star game (`star_mapper`, Tähistaevas) becomes the real night sky over Estonia: about 3900 stars to magnitude 6 in their colours, the Milky Way and a treeline, which the learner drags like a planetarium. A boxed sky leaves most of a phone screen unused.

Drawing a few thousand stars with a twinkle at 60 frames a second, with a textured Milky Way, needs WebGL; SVG or a 2D canvas would carry the per-frame cost on the main thread. three.js is the maintained, typed WebGL library; it adds about 150 KB gzipped, which the rest of the app must not pay for.

The star positions, colours and IAU figures come from Olaf Frohn's d3-celestial (BSD-3, data from the XHIP catalogue and the IAU figures).

## Decision

1. A game's play area fills the height under the game header, edge to edge with safe-area insets, without the panel's padding or its width cap, and it paints its own colours there. `star_mapper` was the first, declared by `GameConfig.stage: 'immersive'`; on 2026-12-24 the last boxed game moved to the lit world of [ADR 0008](0008-lit-world-in-pictures.md), and the setting went with the box.
2. three.js (`three`, pinned exactly) is a runtime dependency loaded only through a dynamic `import()` from the star game's view. `src/games/starMapper/sky/SkyRenderer.ts` is the only module that imports `three` or the full star catalogue, so both land in one lazy chunk; the entry bundle has neither. Without WebGL, and until the chunk has come, the game plays on a CSS gradient with the bright stars drawn on its canvas.
3. A game whose picture is as tall as the screen may declare `GameConfig.barOver: true`: the bar then lies over the picture, and `--bar` says how much of the top it takes. All games in the lit world use it. In Oma mets a help, a card or the forest book lies over the bar too, since it is a game or a page of its own with its own way out back to the forest, where the bar is (2026-12-25).
4. The sky data is cut from d3-celestial at one pinned commit by `scripts/build-sky-data.mjs` and committed under `src/games/starMapper/sky/data/` with d3-celestial's licence. Swapping the source means rerunning the script; it is a data choice, not a code dependency. The generator imports only the small `bright.json` (figure stars and stars brighter than magnitude 4.5), since game registrations load eagerly.

5. The sky is the camera's part of a lit-world picture (2026-12-24): the renderer draws only the dome, the stars and the Milky Way, in the night colours of the lit world, and the camp under it, the figures and all signs are ADR 0008's. The first version's own dark look, its treeline, clouds and dawn, and the zoom are gone: on a phone the stars were too close together to be hit and joined, so the sky is shown at a scale at which a figure takes most of the narrow side.

6. Lallipall (`lallipall`) is live 3D as a whole (2026-12-25), since a thrown ball, crates that fall anywhere and a camera that flies along cannot be drawn ahead. Its `src/games/lallipall/stage/` is the second and last place that imports `three`, and the only one that imports `cannon-es` (pinned exactly, MIT, no dependencies), its physics; both come by `import()` when the game opens. The physics moves in ticks of one length from a seed of the track, so a pull always gives the same flight on any device, and a round left halfway is played again from its throws alone. Where frames run late it draws fewer pixels and leaves the shadows out. A lost WebGL context makes the field anew. Without WebGL the game says so, and notes it on the device (`GameConfig.needsWebgl`, `src/utils/webgl.ts`), so that the path does not deal it there again.

## Alternatives considered

**Rapier for Lallipall's physics.** Set aside: it is maintained, which cannon-es no longer is, but it brings megabytes of WebAssembly for some twenty boxes and a ball. Only `stage/sim.ts` and its test know the library, so it can be changed there.

**Keep the sky inside the panel, drawn as SVG.** Rejected: it looks like a picture of the sky, not the sky, and SVG cannot carry thousands of twinkling stars.

**A 2D canvas without a library.** Rejected: the sphere projection, a Milky Way texture and a point shader would rebuild a good part of three.js by hand.

**Load three.js eagerly.** Rejected: every other game would download the WebGL library.

## Consequences

- The entry bundle grows by about 44 KB (24 KB gzipped): the bright stars, the figures and the pack are eager (point 3). The sky's chunk, with three.js and the catalogue, loads when the star game opens, and the offline worker precaches it like every other built file.
- The renderer must dispose its WebGL context on unmount, since React StrictMode mounts twice in development.

## References

- `src/types/game.ts` (`GameConfig.barOver`), `src/features/gameplay/GameScreenView.tsx`
- `src/games/starMapper/sky/`, `scripts/build-sky-data.mjs`
- d3-celestial: <https://github.com/ofrohn/d3-celestial>
