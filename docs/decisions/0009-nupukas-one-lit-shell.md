# ADR-0009: The app has a look of its own, light, in the lit world

- **Status:** Accepted (2026-12-23), amended 2026-12-24, 2026-12-25, 2026-12-26, 2026-12-27 and 2026-12-28
- **Supersedes:** [ADR-0004](0004-dark-theme-and-light-stage.md)
- **Superseded by:** none
- **Related:** [ADR-0005](0005-rounds-and-progress-per-learner.md) (point 7 amended), [ADR-0007](0007-immersive-play-area-and-webgl.md), [ADR-0008](0008-lit-world-in-pictures.md), [estate ADR-035](https://github.com/khelias/khe-architecture/blob/main/decisions/035-family-shell-and-design-check-with-its-exceptions.md) point 17

## Context

Kaalud moved into the lit world (ADR-0008) while everything around it stayed as it was: the KHE header with its rooms menu, a paper-white menu of rows, line icons, emoji drawn by each phone's own system, a dark theme that showed the games as light panels in a dark frame. The operator named these misfits as the app's worst fault. A child of five also met settings, statistics and a language switch in the same menu as the games.

## Decision

1. **The app is Lallipall** (2026-12-26; Nupukas before, with an acorn for a mark), with its own logo, the word with his face for the dot of its i, which `art/logo.py` draws as outlines, type (Lilita One for titles, Andika for the rest, whose letters are the shapes a child learns to write) and values, all in `src/index.css`. It carries no KHE header; the links to khe.ee are at the foot of the parent's page (until 2026-12-28 of the picker too, which is a child's page).
2. **Light only.** The world is lit by one sun (Tähistaevas' night camp by a fire, since a starry sky needs the dark, and Oma mets on the nights of its own year, 2026-12-25; their cards and signs stay light), and a play area lies on the same values as the shell, so `light-stage`, `theme-shell`, the dark blocks, the toggle and the shop themes' dark ground are gone.
3. **Home is the child's camp** (2026-12-25; before that three stumps with the day's games stood in one scene). Each of the four places is one wide scene (`src/components/camp/`), and everything a child can put there is a picture of its own, laid over it in the scene's units (since 2026-12-26 its shadow is a picture by itself, under everyone, and a thing somebody can stand between, as the two logs, is a picture a part), so that any set of things gives a whole picture and the rules (ADR-0005 point 6) need not know it. The animals who live there are the living strips the games have, and one that is touched hops and calls with its real voice, or only hops where no clean recording is found (2026-12-27). Under the camp one panel says what to do next, one thing at a time: where the child goes to school, what to pick, that the camp is full, or else the path's three games as cards with their names and what they bring (2026-12-25; the first day it was a tray of three pictures over a button, and a new child could tell neither the games nor what they were for). The panel is the foot of a phone's screen, floats on a wider one and stands beside the camp on a phone on its side, and the camp is always clear of it. On a wide screen the whole camp is in sight; since 2026-12-27 a camp is two phones wide, so that a full one has room for its twelve animals, and on a phone the child moves it by the finger or by an arrow at its edge, once something stands on the far side (`src/components/scenes/pan.ts`). Lallipall goes along with the child. Feeding is a moment of its own (2026-12-30; until then the food lay beside him while the games were on offer, and children did not see that it was for the animals): the logo, the stars and the games step aside, the one who asks is seen from nearer with a bubble over it, and the panel holds a large basket. A touch is enough, and what is let go on its way goes on by itself, since a small child's finger slips early. What is asked for stands in the bubble until the child has emptied a basket once, and after that only when it was wrong. The animal eats where it is, from its paws or from the ground. It can be put away at any time, and then the basket waits beside Lallipall; a round's end shows it too, so that the child knows what it takes home. Two ways lead from it, to every game and to the album. The map is the raft's journey after a full camp and no page to go to. Once the child has kept a song, a button under the logo has its singers come before the camp and sing it (2026-12-26); it stands up there because in the camp it would cover a guest. The logo, the stars and the learner stand in one row at the top. Every round ends in one arrival scene, with the game's thing in it.
4. **A child's menu and a parent's page.** Inside a game the menu holds what a child needs: sound, how to play, the level. Learners, today's focus, statistics, language, demo stars and deleting progress are on `/parent`. Only the focus asks for the PIN, as before. The picker is the child's too (2026-12-28): the three games it plays the most stand first and larger, then all the others in one grid without the school subjects it was divided by, and the last few not played yet are marked. Nobody picks favourites any more: they were the device's, so two children shared them. A card with several kinds of sums offers those of the child's school stage, each by its sign, and the others behind a button.
5. **Small pictures are two sheets in the build** (one until 2026-12-24). Words, badges and stickers show Microsoft's Fluent Emoji (MIT) cut from `sheet.webp`, and the pictures only words use from `more.webp`, never the phone's own emoji, so they look alike everywhere and work offline. The data keeps the emoji character as the picture's name, which is also what shows until its sheet has loaded.
6. **The paints.** The games' own play areas still name Tailwind's palette; `src/games/paints.css` moves each hue to a paint of the lit world and keeps its lightness, so contrast stays. A game that moves into the world stops needing it. The last one did on 2026-12-24, and the file is gone.
7. **Signs in place of words** (2026-12-24). What a child presses carries the sign it knows from other games: play, next, again, home, pause, a lamp for hints, three stars at a round's end. The words are for a screen reader, and for the parent's page and the picker. Where a child has to choose, the words stand beside the picture and the sign: a game's name on its card, a thing's under it, and one line for what three games bring (2026-12-25). A sign no other game has taught, as the one that keeps a song, has its name beside it but on the narrowest phones (2026-12-26). One button on a screen has the sun's colour. A game with paid hints has their lamp alone, and its tips are in how to play. A round's end shows no score: the stars, how far the next level is and how to go on are enough for a child, and the scores, with the sums that go wrong the most, stay in the parent's statistics. The child's own record is the one number there (2026-12-26, ADR-0005 point 4).
8. **Lallipall is the one whose app this is** (2026-12-26). The ball of the game for fun is the one who speaks, waits, travels and is glad with the child, and he has a place only where one of those happens. At the first start he says who he is. On home he bounces into the camp, wearing the hat won in his own game, says what the panel under him says ("we" and "our camp"), jumps when a new thing comes, and jumps and calls when he is touched. He rides the raft on the map. At a round's end he comes in and is glad when the goal is reached, and sits by quietly when the lives run out: he never laughs at a mistake. When something breaks, he is on the page that says so. He is in no other game, where the child has its task and that place its own animals, nor on the picker, in the album, on buttons or in a hint. The parent's page only names him. One component draws him everywhere (`src/components/lallipall/`), from the game's own model. His face and voice stay in this app and its share picture (`LICENSE`), so other pages have the name and a mark without a face. The exception (2026-12-30) is the picture of his own box on khe.ee and games.khe.ee: the snow globe may bring strangers there, and a clock and an abacus did not tell them whose games these are. He has five friends, who for now are only in his own game (2026-12-26): the app has one face. The game for fun is now Lenda, Lallipall!, so that the app and one game in it do not share a name. The address and what a learner has stay as they were.
9. **A parent's search has pages of its own** (2026-12-28). The app's addresses start a game or show a child's screen, and none has a text a search could match, so there is a plain page a subject beside the app (`src/pages/`), in the words a parent types: what is practised, the game at work, and a line for each class that starts the right game at its level. They wear the app's look, are Estonian only and run no script. A child's screens do not link to them, only the parent's page does.

## Alternatives considered

**The words in the head of each game's address.** Rejected: the page behind it is the game, so there is still nothing to read, and three games practise the times tables.

**The app's routes saved as HTML by a prerender tool.** Rejected: they hold a game and no text.

**Another name for the app** (2026-12-26). Some twenty were looked at when nupukas.ee was found taken. Rejected by the operator: none was as good to say, and none came with someone in it.

**Lallipall in every game, as a guide or a helper.** Rejected: he would stand between the child and the task, and the games' own animals would have nothing to do.

**A new face drawn from life for the logo.** Rejected by the operator as uncanny; the logo is the game's own caricature, flat.

**Keep the family shell round lit games.** Rejected: it is the misfit being mended.

**Keep the dark theme.** Rejected: a second set of pictures lit for night, or day pictures in a dark frame.

**A scene per game on the home page.** Rejected: 19 games in any order would need a scene for every combination, or a map that hides the path's three among the rest.

**The picker's games on the camp's meadow, without cards** (2026-12-28). Rejected on measurement: 88% of the snake's pixels had less than 3:1 against the grass, 46% on white, and nothing showed where one button ended. Views of the games themselves on the cards were worse still, since most are the same green forest.

**The path as a trail of stops to a present** (2026-12-25). Rejected by the operator for the cards under the camp: the camp would not be in sight on home, and with it what the present is for.

**Emoji drawn as SVG, or each picture as a file.** Rejected: SVG emoji are flat among lit things, and some 330 files are 330 requests for the offline worker to save.

## Consequences

- The app looks like one place from the home page to the end of a round; the play areas outside the lit world are recoloured but keep their old layout until each moves in.
- A person who follows a dark system sees a light app.
- A new game needs its thing drawn in `art/objects.py`; `menuObject.test.ts` fails without it. A new emoji in a pack needs a line in `art/words.json` or `art/more-words.json` and that sheet rebuilt; `pictures.test.ts` fails without it.
- The build holds about 14 MB, nearly all of it pictures: 2 MB are the camps and the map, the rest mostly a set per game in the world (ADR-0008). Home loads its own camp's scene, some 200 KB, and what stands in it; the service worker saves the rest behind it for offline play.
- Home loads one picture of him more, for the hat he has on (70 to 125 KB).
- An installed copy keeps the old name and icon until the phone refreshes its manifest or the app is added again. Its address and stored progress stay.

## References

- `src/index.css`, `src/__tests__/designTokens.test.ts`
- `src/components/lallipall/`, `src/components/scenes/`, `src/components/pictures/`, `src/features/menu/HomeScreen.tsx`, `src/features/parent/ParentScreen.tsx`
- `art/README.md`
