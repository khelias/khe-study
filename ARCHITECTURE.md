# Architecture Documentation

## Overview

**Lallipall** (repo `khe-study`) is an educational web platform built as an extensible, testable reference codebase with a real product on top. This document describes the **current** code structure. The **target** structure — five bounded contexts, persona-agnostic learner profile, backend-backed sync — is captured in [`docs/decisions/`](docs/decisions/README.md) and the phased plan in [`ROADMAP.md`](ROADMAP.md). Parts of this document describe code that will be restructured as Phase 1 lands; where that is the case the section notes it and points at the ADR.

## Technology Stack

### Core

Major versions; `package.json` has the exact ones.

- **React** 19 — UI.
- **TypeScript** 7 (`tsc`), with the TS 6 compat package as `typescript` for typescript-eslint — strict mode, `noUncheckedIndexedAccess`, no implicit `any`.
- **Vite** 8 — build + dev server.
- **Zustand** 5 — state.
- **Tailwind CSS** 4 — styling, via `@tailwindcss/vite`.
- **React Router** 7 — client routing.
- **three.js** — the star game's sky and Lallipall, whose physics is **cannon-es** ([ADR-0007](docs/decisions/0007-immersive-play-area-and-webgl.md)), loaded on demand.

### Testing & quality

- **Vitest** 5 with **Happy DOM** 21, **React Testing Library** 16.
- **Playwright** 1 — E2E.
- **ESLint** 10 with typescript-eslint 8 and `eslint-config-prettier`.
- **Knip** 6 — unused file/dependency detection; intentionally inactive scaffolding is allowlisted in `knip.jsonc`.
- **Prettier** 3 — formatting; checked in CI.

## Project structure

Directory-level map; file-level details live in the code, not here.

```
src/
├── components/          # UI components
│   ├── animals/         # The animals and things games on the clearing share
│   ├── oak/             # The squirrel's oak: the stage three word games lay blocks on
│   ├── pictures/        # The sheet of small pictures, and one drawn thing per game
│   ├── scenes/          # A scene fitted to any screen, and the arrival's picture
│   ├── camp/            # The four camps, their things and the map
│   ├── lallipall/       # Lallipall himself, whose app this is: his pictures, his moves and the logo
│   ├── world/           # What the games of the lit world share, and Kaalud's stage
│   ├── shared/          # Cross-game UI primitives (AppModal, Page, AnswerMark, etc.)
│   └── *.tsx            # Top-level: GameHeader, NotificationSystem, StreakLine, …
├── engine/              # Pure game logic (deterministic, UI-independent, 76% covered)
├── features/            # Screen-level composition
│   ├── gameplay/        # GameScreen (container) + GameScreenView + GameMenu + GameResultScreen
│   ├── menu/            # HomeScreen (`/`, the child's camp and the path) + ChooseScreen (`/choose`, the picker: the child's most played games first, rules in `src/meta/picker.ts`)
│   ├── map/             # MapScreen (`/map`, the raft's journey) + CampScreen (`/camps/<place>`, a full one)
│   ├── album/           # AlbumScreen (`/album`, the kept songs, the full camps, achievements, and the stickers of before the camps)
│   ├── parent/          # ParentScreen (`/parent`)
│   ├── modals/          # Stats / Shop (+ ThemeShopSection) / LevelSelector / PackPicker / Tutorial / Parent (focus) modals
│   ├── routing/         # GameRoute: starts a game from its URL slug
│   └── theme/           # useAppliedTheme + ThemeApplier (CSS variables on <html>)
├── curriculum/          # Skills + ContentPacks (what is learned + its data)
├── games/               # Game registry, data.ts, one folder per mechanic
├── learner/             # LearnerProfile types, legacy-progress migration, skill classification
├── meta/                # Meta-progression: the path, the camps, theme catalog + purchase/apply rules (pure), themes/<id>/ data
├── hooks/               # Reusable React hooks (useGameEngine, useAnswerHandler, …)
├── i18n/                # Type-safe translations (see src/i18n/README.md)
├── offline/             # Installed app: service worker, kill-switch, build plugin, registration, how to install
├── pages/               # The pages a parent's search finds: texts, HTML, build plugin
├── stores/              # Zustand: gameStore (persistent) + playSessionStore (session)
├── types/               # Shared type definitions
├── utils/               # Cross-cutting helpers
├── test/                # Vitest setup + utilities
├── App.tsx
└── main.tsx

docs/
├── decisions/           # Architecture Decision Records (authoritative)
├── games/               # A page per game: what it is, what was seen and tried, its next steps
├── shared-components.md # The shell's classes, by example
e2e/                     # Playwright specs
.github/workflows/       # ci.yml (quality gate) + codeql.yml + browser-tests.yml + deploy.yml (branch `site` → homelab)
```

## Architecture principles

1. **Separation of concerns.** Presentation (`components/`, `features/`), business logic (`engine/`), state (`stores/`), data/config (`games/data.ts`). The engine layer has no React or browser dependencies.
2. **Feature-first composition.** Whole-screen flows live in `features/<feature>/`, each owning its own components, screens, and modals.
3. **Container / view split.** Stateful containers read stores and own handlers; view components take props. The gameplay screen is the canonical example — see [Gameplay screen composition](#gameplay-screen-composition).
4. **Type safety end-to-end.** Strict TypeScript, exhaustive unions, no `any`. Exhaustiveness is enforced at generator and validator boundaries.
5. **Testability as a first-class property.** The engine is unit-tested without DOM; components are tested with RTL; user journeys are covered by Playwright.
6. **i18n as an orthogonal layer.** All user-facing strings route through `useTranslation`.

See [ADR-0001](docs/decisions/0001-bounded-contexts.md) for the target bounded-context decomposition that these principles converge toward.

## State management

Two Zustand stores with well-defined responsibilities.

### `gameStore` (persistent, `localStorage`)

Owns cross-session state organized along ADR-0002's `LearnerProfile` aggregate plus device-level shared state:

- **Per-learner**: `learners: LearnerProfile[]` + `activeLearnerId`. Each learner carries `skillMastery[skillId]` (rolling stats + `factsKnown` for closed-set skills), `mechanicPreference[mechanicId]` (the level played at as `difficulty`, the `highestLevel` reached, the `roundsReached` toward the next, and the variant), `schoolStage?` (`src/learner/schoolStage.ts`), `persona`, `preferences.theme` (the applied theme), `seen` (what each game has asked and when, `src/learner/seen.ts`) and `meta` (`LearnerMeta` from `src/meta/types.ts`: spendable `stars`, `stats` with the stars earned in `collectedStars`, unlocked `achievements`, `highScores`, `ownedThemeIds`, `pathDays` (the day each game was last on the path) and the `nestNuts` of Kujundite jooks, ADR 0005 point 4) and `camps` (`src/meta/camps.ts`: the things in each camp, the picks owed, the sets finished, the order of their games and where the raft lies), `forest`, `ladder`, `ball` and `golden`, and `songs`, `records`, `guests` and `food` (ADR 0002). `activeLearnerProfile` is a derived mirror kept in sync by `commitActiveLearner` from every mutator.
- **Device-level**: sound, the tutorial flag and `demoStarsEnabled`, the settings switch that shows the shop's free stars (ADR 0005 point 5), and `sharesPlay`, a parent's consent to telling what is played (ADR 0010), which no save carries to another device.

With `sharesPlay` on, `src/engine/played.ts` posts one nameless line a round to lallipall.ee's `/played/`: the play session and `useRoundFlow` tell of every game's rounds, and Lallipall's view of its own tracks.

The save is one text that every open tab writes whole, so `src/stores/deviceSave.ts` tells when another tab has saved since this one last read or wrote it. Every action takes that save over first, and so does a tab told of a save or opened again; the child playing in the tab stays (one deleted elsewhere until its round is left, unsaved), and a round keeps the level it began at (`holdLevel`, not stored). A new action therefore reads through the store's `get`, and only what is read while a screen is drawn goes by `read`. A save whose migration throws stays under `smart_adv_v45_pro:unread` (a later one beside it, `:latest`) until a parent deletes a learner it holds.

Actions: `earnStars`, `addNestNuts`, `spendStars`, `buyStars` (refused while the demo switch is off), `updateStats`, `updateHighScore`, `setLevel` (refuses a level above the highest reached), `recordRoundResult` (the level rule of ADR 0005 point 3), `getLevelProgress`, `setMechanicVariant`, `toggleSound`, `setDemoStarsEnabled`, `setSharesPlay`, `addLearner`, `renameLearner`, `removeLearner`, `setActiveLearner`, `buyTheme` (debit, grant and apply in one `set`), `applyTheme`, `ensurePath`, `completePathSlot`, `pickCampThing`, `askGuest`, `bringFood`, `eatFood`, `sailOn`, `changeSongs`, `changeLadder`, `keepRecord`, `setParentFocus`. Zustand `persist` middleware serializes to `localStorage` under key `smart_adv_v45_pro` at version 23 (v9 to v10 dropped the device hearts and seeded `highestLevel` from `difficulty`; v10 to v11 moved the device's stars, stats, achievements, high scores and owned themes into the learner active then, the others starting empty, and dropped the global score; v11 to v12 gave each learner an empty path, streak, album and focus and the device a PIN, removed since (ADR 0005 point 6); v12 to v13 gave each learner an empty nest; v13 to v14 gave each learner the `races` of Võidujooks; v14 to v15 gave each learner an empty `seen` and dropped the device's `playedContentByPack`; v15 to v16 gave each learner the `movesShown`, the games whose first move the child has seen; v16 to v17 gave each learner `camps`, with a pick for every three stickers it had, seven at most; v17 to v18 gave each learner an empty `forest`; v18 to v19 gave each learner an empty `ball`; v19 to v20 no `golden` crates; v20 to v21 empty `songs`, `records` and `guests`. The old `album` and `streak` stay stored; v21 to v22 an empty `food`; v22 to v23 the `ladder` of Lallipall, begun where `ball` and the map's draft on the device were left).

### Themes (`src/meta/`)

Pure rules, no React: `themeCatalog.ts` validates every `themes/<id>/theme.json` collected by `import.meta.glob` and drops invalid ones, `inventory.ts` decides purchase and apply, `contrast.ts` is the WCAG check the catalog test runs on every background. Ownership is the learner's (`meta.ownedThemeIds`), and a purchase is one `set()` of the active learner. `ThemeApplier` (in `App.tsx`) writes `--app-bg` and `--app-bg-image` on `<html>` in a layout effect, and `.app-bg` in `src/index.css` reads them. The roots of the app, its pages and the game screen use `.app-bg`, and so do the shop's theme swatches, each with its own theme's variables inline.

### `playSessionStore` (in-memory, per play)

Owns session state: current `gameType`, `problem`, `score`, the `round` being played and the `roundResult` of the one that ended, notifications queue, `gameStartTime`. Actions: `setProblem`, `addScore`, `addNotification` / `removeNotification`, `recordRoundAnswer`, `loseRoundLife`, `finishTimedRound`, `endRound`, `startNextRound`, `returnToMenu`. `returnToMenu` clears it, but a round left before its end, or a board of a one-board round begun, stays in `leftRounds` until the app is closed ("Rounds").

### Rounds

A game is played in rounds (ADR 0005 point 1). Each registry entry declares its `round` (`src/engine/round.ts`: a goal kind of tasks, board, run, puzzle or timed, and a size from Phase 1.7's growth table). A round has three lives of its own: `useAnswerHandler` counts a right answer toward the goal; a wrong one and a game's own failure go through `useRoundFlow().failTask`, which takes a life. What comes after a right answer is a new problem, unless the entry's `nextProblem` keeps the board: the ships put a new question on it, and the run, the race with the magpie, the hide and seek, the clock's day, the boards against the magpie and the star game's sky, whose whole round lies in one problem, go on. A timed round (Võidujooks's race) has no lives; the view says through `onTimeUp` whether it was won, and `useRoundFlow().timeUp` ends it. It has no levels, so it leaves the level rule alone. When a round ends, `useRoundFlow().finishRound` gives a reached round its stars (`calculateStarReward`, one more when no life was lost), applies the level rule through `recordRoundResult`, collects the achievements of the round and, after the last answer's feedback, shows `GameResultScreen`, the one end screen for every game (under the oak a lost round lays the right answer on the log first, `lostMs`); its next round starts with three lives. The feedback layer (Phase 1.7 Run 5, board 3A) stays in place: answers are marked on their buttons, a lost life empties its heart in the bar with a pulse (a ring at the last one), achievements wait for the end screen as rows, and the end screen rises with its tone and gives a level-up its own moment. A round the child leaves goes on when the same learner opens the game again at the same level and in the same language: `startGame` brings back its task, goal, lives and score. The views keep what they hold themselves with `keep` and read it with `keptOf`: wrong marks, options a hint took away, blocks on the log, and in a game that plays its whole round in one problem where it is; without that last one such a game starts anew. A timed round and one without an answer yet always do. A game new to the learner (`meta.movesShown`) opens on its first task with the first move shown (`GameConfig.showsFirstMove`): `FirstMove` dims everything but what the view marks with `markFirst` and what it marks as asked (`data-first-move-asks`), and moves a hand there until the child has made the move, tap after tap where it has several; the star game shows its own. A game without the flag opens the sheet of how to play, which every game keeps in its menu. One lamp (`PaidHintButtons`), which in the lit world stands in the tip button's place, opens `HintOffer`, which lists the game's hints with what each does and costs; the star goes from there, and the game waits (`hintOpen`). The star game has its own row of hints, which says the same, and its dawn waits while the row is open. A game with a record (`record` in its registry entry, `src/meta/records.ts`) says through `noteRecord` what the round made; the best from before the round is taken as it begins and stays with a round that is left, so the end screen can say what was broken. A game whose registry entry has `endless` can be played without an end (`/games/<slug>?endless`): `playSessionStore.climb` (`src/engine/climb.ts`) holds the height, the points and the right answers, `dealEndless` (`src/stores/dealing.ts`) lays each next task at the height's level onto the problem on the stage, and only the lives end it. At eight right answers `countAsRound` fills the path's place; the end keeps the points as a record (`climb:<game>`) and moves no level. Each moment's tone is `playMoment` in `src/engine/audio.ts`, behind `soundEnabled`; under `prefers-reduced-motion` every movement is a fade.

What a learner has met is `LearnerProfile.seen` (ADR 0002, `src/learner/seen.ts`): per game, when each item was last asked and when it was missed. A generator deals by it through `context.rested` (`src/engine/rested.ts`): what was missed on an earlier day first, then what was never met, then what was met longest ago; `restedFirst` orders a pool, and `leastMet` picks the best of up to 40 made-up tasks, so there a missed one comes back only if it is made up again. A problem that asks one thing is noted as it is dealt. Of a round that lies in one problem only what the child came to is noted, so its view names it as it is answered (`AnswerOptions.item`). Oma mets deals each help in its view, so the help notes what it deals itself (`memoryOf` in `src/games/ownForest/cast.ts`). Laulurong and Roborada name no items. Võidujooks names its pairs of numbers, and a usual race asks up to four missed on an earlier day first; the rest of its facts, as the multiplication snakes', are picked by `factsKnown`.

The path (ADR 0005 point 6) is a set of three rounds per learner, picked by `src/meta/path.ts` from `src/games/pathCandidates.ts`: those of a parent's focus when there is one (two in the day's first set, one in a later one), then one for the weakest skill whose game has rested three days (on every second path one with sums gives way to other sums that have been away for two weeks), then the games that were longest away (`meta.pathDays`, and within a day the order in `camps.recent`), from different subjects and never two for one skill. The first is a game without sums, and one with them (`GameConfig.sums`) comes at most, unless a focus asks for more. `SUITS_FROM` and `OUTGROWN` in `src/games/startLevels.ts` keep a game off the path of a child it is too hard or too easy for, by school stage (`src/learner/schoolStage.ts`), unless a focus asks for it; games marked `GameConfig.needsReading` are left out for a kindergartner who does not read yet. A set stays until it is won, over midnight too, and `ensurePath` deals the next one when home opens (`waitingPath`: a focus has a set not begun dealt again on a new day, for its two). `HomeScreen` shows the three as cards (`NextGames` in `HomePanel.tsx`) and starts any open slot as `/games/<slug>?path=<slot>`; a game begun from the picker finds its own open slot (`openSlotOf`); `GameRoute` hands the slot to `playSessionStore`, and `finishRound` fills it through `completePathSlot` when the round reaches its goal. `GameResultScreen` shows them in a row (`PathTray`) and leads to the next slot or, after the third, home. From the second set on the third slot is `free`: its card and the end screen's button open `/choose?path=<slot>`, any game begun from there fills it (`filledBy`), and the slot then holds the game that was played.

A finished set owes the learner a pick (`src/meta/camps.ts`): home offers up to three things not in the camp yet, the same ones until one is taken, and the big one last by itself (`Pick` in `features/menu/HomePanel.tsx`, which holds each thing home can ask, one at a time). `components/camp/Camp.tsx` lays the things and the animals over the place's scene, nearer ones later, from the boxes in `components/camp/art/places.json`. A camp is two phones wide: `components/camp/sites.ts` says where everybody stands and how far a thing stands from where it was drawn, and `wideOf` keeps the camp to one phone until something stands beyond it. `Scene` (`components/scenes/`) moves it by the finger, an arrow or a `look`, through `Pan` (`pan.ts`), which writes `--pan` on the scene without React; what has `scene-follows` goes along with the child, and `close` shows one place from nearer (`nearFrom` in `fit.ts`). Food (`src/meta/food.ts`) comes from `finishRound` through `bringFood`. `features/menu/useFeast.ts` says when feeding has the screen, who asks (`askerOf`) and what was put away; `Feast.tsx` is the basket whose foods are touched or dragged; `useFeeding` runs who eats and calls. An animal eats by the act `meal` of its `-eat` picture, whose table in `engine/alive.ts` also times the bites (`BITES_AT`) for `Meal.tsx`, which draws the food and its crumbs, and for the sound; where the food is comes from `camp/art/meals.json`. When a camp is full home leads to `/map`, where the raft sails to the next place once; `camps.at` moves only when it has landed, so a trip left halfway is made again. Opened with nowhere to sail, `/map` leads home; full camps are looked at from the album (`/camps/<place>`). With all four full a set owes a guest (`src/meta/guests.ts`, `nextBrings`), asked over by the same `Pick`, and after the twentieth it brings `FULL_CAMPS_STARS`. `Choir.tsx` has the singers of the newest song stand before the camp; guests low enough to be in their way step aside. Everyone in a camp can be touched on home and on `/camps/<place>` (`Resident.tsx`, `features/menu/touchCamp.ts`): it hops and calls with its real voice, and one without a recording only hops. It answers as the finger comes down, or goes up in a camp that can be moved (`usePress`), and a sound starts without the silence its file begins with (`engine/audio.ts`), so that it is not late.

The parent's page (`/parent`) opens `ParentModal` for the focus.

The split is load-bearing: persistent data survives reloads but is free of transient UI noise; session data disappears when the round ends or the app is closed. `getLevelForGame(gameType)` reads `activeLearnerProfile.mechanicPreference[getMechanicIdForGame(gameType)]?.difficulty ?? 1`; skill mastery owns `factsKnown` for the spaced-repetition picker, not the level.

### Flow

```
User input → component handler → store action → store update
                                              → subscribed component re-render
                                              → effect (e.g. persistence, notification)
```

## Game engine

Pure, deterministic modules in `src/engine/`. All are UI-independent, ~76% test coverage.

| Module              | Responsibility                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| `rng.ts`            | Seeded deterministic RNG, `createRng(seed)`.                                                                 |
| `round.ts`          | A round's goal, lives and end: the goal per kind, a life lost, a race won or lost.                           |
| `progression.ts`    | The level rule (three reached rounds at the highest level), star rewards.                                    |
| `achievements.ts`   | Static `ACHIEVEMENTS` table: progress per achievement, unlock derived from it.                               |
| `stats.ts`          | Stats aggregation (answers, streaks, play time, highest levels, max snake length).                           |
| `answerHandler.ts`  | Pure answer-processing logic; used by `useAnswerHandler`.                                                    |
| `numberLadder.ts`   | Which sums, differences and products a level asks, in the school's order.                                    |
| `mathSnake.ts`      | What Numbrimadu asks: its tasks, and whether a bite fits.                                                    |
| `snakeMeadow.ts`    | How its snake crawls, eats and meets what is on the meadow.                                                  |
| `ownForest.ts`      | Who and what is in a learner's forest, its year, and what is kept of it.                                     |
| `lallipall.ts`      | What a learner has won in Lallipall: stars, crates and hats, and where one who played before the map begins. |
| `leafFall.ts`       | How Sõnakosk's leaves fall, what is caught, and what a level shows of the word.                              |
| `blocks.ts`         | Klotsipildid's blocks: what each covers, how it turns and mirrors, when it fits.                             |
| `blockTasks.ts`     | Which figures a round asks for, the blocks in the tray, and the hint.                                        |
| `shapeDash/`        | One step of the run, and a file per stretch: stumps, leaves, ropes, slope, glide.                            |
| `factDrill.ts`      | Võidujooks's facts: the pool, weakest-fact picking, a sum built from a pair.                                 |
| `roboRun.ts`        | What Roborada's cards make the robot do, and the fewest that bring it home.                                  |
| `roboTasks.ts`      | Its boards: each is tried until its answer uses what lies on it.                                             |
| `race.ts`           | Its race: the rivals, leaps and stumbles, whom the child meets next.                                         |
| `battlelearn.ts`    | BattleLearn ship placement, cones, shot resolution, sunk and win checks.                                     |
| `audio.ts`          | The sounds (`src/assets/sounds/`, made by `art/sounds.py`), by name or by moment.                            |
| `soundClock.ts`     | The audio context, and how the next touch brings it back after the phone stopped it.                         |
| `errorBoundary.tsx` | React error boundary used in root composition.                                                               |

## Custom hooks

Top-level hooks in `src/hooks/`. All are idiomatic React hooks — they either encapsulate effect orchestration or derive data from stores.

- **`useGameEngine`**: deals through `src/stores/dealing.ts`, which hands the generator what the learner has met (`context.rested`) and notes what the problem asks at once; exposes `generateProblemForGame`, `validateAnswer`, `getRng`.
- **`useAnswerHandler`** — answer → score/stats/achievement pipeline; coordinates engine + both stores.
- **`useGameAudio`** — gated sound playback driven by `soundEnabled`.
- **`useGameTips`** — shows a game's tips (`t.gameScreen.tips[<game id>]`) as toasts, one per press of the tip button and never on their own. `getGameTips` is the same lookup for the How to play modal.
- **`useEliminateWrongOption`** — the paid "eliminate a wrong option" hint shared by the option-list views: checks that a wrong option is left, spends one star, hides a random one, and resets when its reset deps change (new problem, new question).
- **`useGameScreenEffects`** — bundles the game screen's lifecycle effects (initial problem generation, level-progress reset, auto-open game description).
- **`useUnlockedAchievementCopies`** — reads unlocked-achievement IDs and enriches them with i18n copy; returns both raw IDs and enriched `AchievementUnlock[]`.
- **`useLiveRound`** — a round that moves by itself while the child leads somebody with a finger, the mouse or the arrow keys: the loop, the kept world, and waiting at the start (unless the round moves `atOnce`) and after a sheet. Numbrimadu and Sõnakosk.
- **`useProfileText`** — formats copy through `LearnerProfile` (persona, ageHint). Name predates the profile/learner rename; kept as-is to avoid touching every call site.

## Game data and registry

The registry makes game additions data-driven: no dispatch on game type outside `src/games/`; `src/games/__tests__/registryContract.test.ts` fails on a `case` label or a `===` / `!==` comparison naming a registered id or problem type anywhere else, and drives a fixture binding through the engine, the play-session store and the tips. What is left is its `COMPARISON_ALLOWLIST`: `answerHandler.ts`, `useAnswerHandler.ts` and `GameMenu.tsx`, the fact drill and cascade answer paths and the picture_pairs variant toggle. The test fails when an allowlisted file stops comparing on type. Each mechanic owns `src/games/<mechanic>/`; `balanceScale/` is the reference:

- **`config.ts`**: `BALANCE_SCALE_CONFIG: GameConfig`, the binding's UI metadata, difficulty, category and paid hints, plus optional `mechanic`, `card` (a card of the picker shared by mechanics that keep their own levels, as the two magpie games do), `drills` (the sign and range its card in the pack picker shows), `sessionMode` and `barOver` (below).
- **`generator.ts`**: `generateBalanceScale(level, rng)` returns a `BalanceScaleProblem`. Generators match `GeneratorFunction`, `(level, rng?, context?) => Problem`, where `context: GeneratorContext` carries `rested`, `contentPackId`, `variant`, `stage` and optional `skillChallenge.factsKnown` for closed-set spaced repetition. Balance scale reads its stage specs from `MATH_BALANCE_EQUATIONS_PACK` via `getPackItems`.
- **`validator.ts`**: `validateBalanceScale: AnswerValidator`, a pure `(problem, userAnswer) => boolean` that rejects any other `problem.type`.
- **`View.tsx`**: `BalanceScaleView`. A mechanic may share its stage: `word_builder`, `syllable_builder` and `letter_match` have short views on `OakStage`.
- **Its thing**: the game's drawn object, `src/components/pictures/objects/<mechanic>.webp` from `art/objects.py`, stands for the game on home's cards, the picker and the round's end. `games/menuObject.ts` finds a binding's through its mechanic.
- **`register.ts`**: imports the four above and calls `gameRegistry.register({ id, component, generator, config, validator, round, skillIds?, contentPackId?, ...problem hooks })` as a module side effect. The optional problem hooks, typed for the mechanic's own problem: `itemsOf` (what the problem asks, by the names the learner's memory keeps), `cloneProblem` (fresh nested arrays on `setProblem`, default a shallow copy), `questionKey` (the answer timer restarts when it changes; BattleLearn returns its question), `renderKey` (remounts the view when it changes, default `uid`; the games under the oak return a constant), `factKey` (the closed-set fact an answer is recorded under, unless the view says it with `asked`, as star_mapper does) `sessionObjective` (the objective in the game header in place of the round's goal; BattleLearn shows the ships sunk). A mechanic with several bindings (snake, fact drill, BattleLearn, word cascade) registers each binding here.

Central files:

- **`games/data.ts`**: imports each mechanic's config into `GAME_CONFIG`, plus `MECHANICS` (menu metadata for multi-binding mechanics), `CATEGORIES` and the `getMechanicIdForGame(gameType)` helper.
- **`games/registry.ts`**: the `gameRegistry` singleton and the `GameRegistryEntry`, `GameViewProps` and `AnswerValidator` types. `skillIds` + `contentPackId` are set on curriculum-bound bindings.
- **`games/registrations.ts`**: imports `src/curriculum/` first so pack lookups resolve, then one `import './<mechanic>/register';` per mechanic: 18 mechanics, 34 bindings. There is no central generator or validator map.
- **`types/game.ts`**: the `Problem` discriminated union stays central; each mechanic's problem interface is a member.

The **Skill × Mechanic × Content welding** called out as debt in ROADMAP §2 is paid down: content lives in curriculum packs, generators own placement, shuffling and runtime state. Fifteen content migrations have landed: constellations → `ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK` (Slice 1), syllables → `LANGUAGE_SYLLABIFICATION_{ET,EN}_PACK` (Slice 2), the snake family's arithmetic specs → six focused math packs (Slice 3), Shape Dash's checkpoint/gate question bank → `MATH_GEOMETRY_SHAPES_PACK` (Slice 5), Shape Shift's puzzle database, now Klotsipildid's figures → `GEOMETRY_FIGURES_PACK` (Slice 6), Sentence Logic's scene/sentence data → `LANGUAGE_SPATIAL_SENTENCES_PACK` (Slice 7), vocabulary words → `LANGUAGE_VOCABULARY_{ET,EN}_PACK` (Slice 8), Pattern Train's themes/templates → `MATH_PATTERN_SEQUENCES_PACK` (Slice 10), unit conversion definitions → `MATH_UNIT_CONVERSIONS_PACK` (Slice 11), Compare Sizes' level-stage specs → `MATH_COMPARE_NUMBERS_PACK` (Slice 12), Time Match's minute-precision stages → `MATH_TIME_READING_PACK` (Slice 13), Balance Scale's progression specs → `MATH_BALANCE_EQUATIONS_PACK` (Slice 14), Memory Math's card/sum progression → `MATH_ADDITION_MEMORY_PACK` (Slice 15), Robo Path's grid/obstacle progression → `MATH_GRID_NAVIGATION_PACK` (Slice 16), and BattleLearn's board/question progression → `MATH_BATTLELEARN_PACK` (Slice 17). Three shapes of pack consumption now exist:

- **Static single-pack**: binding sets `contentPackId`; generator calls `getPackItems(id)`. Used by `star_mapper`, `shape_dash`, `shape_shift`, `sentence_logic`, `own_forest` and `forest_choir`.
- **Multi-locale skill**: binding sets only `skillIds`; generator calls `getPackItemsForLocale(skillId, locale)`. Used by `syllable_builder` and the vocabulary-backed word games.
- **Procedural DSL pack**: pack items are spec-recipes, not static instances. The engine owns range-scaling logic; specs carry op kind + optional per-spec overrides. Used by the six snake bindings. Multiple bindings point to different packs → appear under one mechanic card in the menu using the same underlying component.

## Curriculum (skills + content packs)

`src/curriculum/` owns the Curriculum bounded context from ADR-0001. Mechanics consume packs via bindings; they do not import content files directly.

The school games share one ladder (ADR 0005 point 3): levels 1 to 4 ask what a kindergartner can, 5 to 8 grade 1, 9 to 12 grade 2, and 13 on grade 3 and past it. The order is the Estonian national curriculum's. `src/games/startLevels.ts` says where a child of each stage begins, and `schoolLadder.test.ts` holds every school game to it. A pack's stages say from which level they hold, and `stageAt` in `curriculum/levelLadder.ts` finds the one a level has reached.

- **`curriculum/types.ts`** — `Skill`, `ContentPack<TItem>`, `LocaleCode`, `SkillId`, `ContentPackId`. JSON-serializable by design so packs can later move to a content CMS (ROADMAP Phase 4).
- **`curriculum/registry.ts`** — `skillRegistry` + `contentPackRegistry` singletons. `getPackItems<T>(id)` resolves a pack by id; `getPackItemsForLocale<T>(skillId, locale)` resolves the right pack when a skill has one pack per locale (falls back to any pack of the skill if the locale match is missing).
- **`curriculum/skills/`** — one file per subject, registering `Skill` taxonomy entries.
- **`curriculum/packs/<subject>/<pack>.ts`** — a `ContentPack<TItem>` export plus pack-scoped helper lookups (e.g. `getConstellationById(items, id)`). Helpers take `items` explicitly so the pack module stays stateless.
- **`curriculum/packs/language/words_et.ts`** — the Estonian words, one line each: the word divided into syllables (`-`) and, when it is a compound, into its words (`+`), with one picture of its own. The vocabulary, long-word and syllable packs are cut from it, so a new word is one line here and its picture in `art/more-words.json`.
- **`curriculum/packs/language/vocabulary.ts`** — the word packs by locale and what a length lets into a level, used by word builder, word cascade and picture pairs; `alphabet.ts` has both alphabets, for letter match.
- **`curriculum/packs/language/spelling_et.ts`** — finds in the words the places Estonian spelling makes hard (k, p, t or g, b, d; a silent h; one letter or two; consonants side by side). From level 9 Sõnameister leaves such a place empty; `src/games/wordBuilder/spelling.ts` deals it and never offers a letter that makes another word.
- **`curriculum/packs/language/spatialSentences.ts`** — the words of Peitus: the meadow's things, ways to lie by them and animals, in both languages, with the Estonian case forms written by hand (`kivi taga`, `kivi taha`). `src/engine/hideAndSeek.ts` deals the heaps, the clues and where the fox looks: `not` and `nor` from levels 9 and 11, and from 13 short tales of who was where before, who followed whom and who changed places.
- **`curriculum/packs/geometry/figures.ts`** — Klotsipildid's figures: their blocks, the eyes and other marks they get when done, how each moves, and what a round asks from each level on. `src/engine/blockTasks.ts` deals the round.
- **`curriculum/packs/math/types.ts`** — re-exports the `ArithmeticSpec` / `EquationOp` DSL types from `src/types/game.ts`. Math packs are lists of specs (op + optional per-spec overrides), consumed by the `math_snake` engine which owns level-based range scaling.
- **`curriculum/packs/math/geometry_shapes.ts`** — Shape Dash's gate questions, each with its localized prompt, its shapes, the level it starts from and, for "what comes next", its row. `src/games/shapeDash/gates.ts` deals the ones whose answer is worked out: sides, solids, the other half and the perimeter.
- **`curriculum/packs/math/pattern_sequences.ts`** — Laulurong's patterns and the levels each is asked at. `src/engine/songTrain.ts` deals the trains from them. `src/engine/song.ts` holds the child's own songs and what each height sounds like, and `src/engine/echo.ts` the song to repeat. `useSong.ts` runs the round; its `grown` (grade 2 on) turns the own song into `Board.tsx`, the last train into the song to repeat, and the last two to fill into the families of `dealFamilies`, whose `cast` says how each part looks and sounds while the seats go on naming the parts. `useSongPlayer` sings a kept song on home and in the album.
- **`curriculum/packs/math/unit_conversions.ts`** — Sild's units: measurement categories, unit pairs, and the stages that say which units a level uses (litres to decilitres from level 7 on). `src/engine/bridge.ts` deals the bridges from them.
- **`curriculum/packs/math/compare_numbers.ts`** — Kiirem kui harakas' level-stage specs: max value, least difference, equality chance, whether a heap says its number, and what there is to work out on it: sums from 7, differences from 11, products from 15 and parts of a number from 17. `src/engine/magpieRace.ts` deals the pairs, from 19 with something to work out on both heaps.
- **`curriculum/packs/math/time_reading.ts`** — Keera kella's level stages: how precise the minutes are and how a time is said (`style`: in words, as on the 12-hour face, or as a day of 24 hours; from level 13 by how much `later` it is, from 17 how much earlier it was). `src/engine/dayClock.ts` deals the day from them.
- **`curriculum/packs/math/balance_equations.ts`** — Balance Scale progression specs: sum range growth, minimum visible weights, the weights on the pier and a new rule every few levels (the 10 weight from 5, the unknown on either pan from 6, three weights on the full pan from 7, two equal unknowns from 9, three from 13, products from 17). The generator owns equation construction and shuffling.
- **`curriculum/packs/math/addition_memory.ts`** — Haraka summad's level stages: which answers its sums have. `src/engine/magpieMemory.ts` says how many heaps lie on a board, lays it and plays the magpie.
- **`curriculum/packs/math/grid_navigation.ts`** — Roborada's rounds from each level on: the board's size and stones, and what each of its five tasks asks for. `src/engine/roboTasks.ts` lays the boards.
- **`curriculum/packs/math/battlelearn.ts`** — BattleLearn's boards, cells and what its questions ask at each level; `shipStories.ts` has the word problems, each with the numbers it may take. `src/games/battlelearn/questions.ts` fills them in.
- **`curriculum/index.ts`** — imports every skill + pack for side-effect registration. Any module that calls `getPackItems` must import this first (mechanics do so via `games/registrations.ts`).

## Component architecture

### Game views

Each mechanic's view is `src/games/<mechanic>/View.tsx`. `GameRenderer` looks the binding up in `gameRegistry` and passes `{ problem, onAnswer, soundEnabled, level, gameType, stars, spendStars, onTimeUp, paused }`; `onTimeUp(won)` ends a timed round; `paused` is true while the game description sheet is open, and Võidujooks's race, Shape Dash's run, the magpie, the fox, the clock, the bridge, the song train and the memory games' magpie hold still. `GameScreenView` gives a view the whole height under the header, edge to edge, or with `barOver` the whole screen (ADR 0007), and floats the tip button over it. All play in the lit world (ADR 0008). In Tähistaevas (`starMapper/`) `generator.ts` deals three figures that stand in tonight's sky, `sky/figure.ts` puts them in it at that moment, `sky/stage.ts` is the screen it is turned on (scale, drag, tap), `useStars.ts` runs the round on the sky's frames, and `paint.ts` draws the figures and signs on a canvas over the WebGL sky and the camp; `rungs.ts` says how little a finding task shows. In Kaalud the child loads the short pan from the weights on the pier (`load.ts` holds the rules), lets the scale go, and mends a wrong load. In Laevade uputamine (`battlelearn/`) a right answer gives cones to shoot from the pier into the mist; `layout.ts` fits the board, the pier and the answers to the screen, the pier to the board's right on a wide one. In Kujundite jooks (`shapeDash/`) the view steps the run in `src/engine/shapeDash/` and draws it on a canvas over the bog's sliding strips: `paint.ts` a frame, `paintStretches.ts` the five stretches, `paintNest.ts` the nest at the end. `useTouch.ts` says whether a finger or Space is held, `layout.ts` moves the camera, and at a gate the shapes are buttons that follow the canvas. The round's nuts go to the learner's `meta.nestNuts` (`src/meta/nest.ts`). `src/test/runPlayer.ts` plays a run with a child's timing, for the unit tests and for Playwright. Sõnameister, Silbimeister and Tähedetektiiv share one place, the squirrel's oak (`src/components/oak/`): the rules of laying blocks on a log are pure in `src/engine/laying.ts`, `useLaying.ts` keeps their time, `useDrag.ts` tells a drag from a tap, `layout.ts` fits the stump, the log, the blocks and the oak to the screen, and the squirrel stands on the bough of the round's `progress`. In Kiirem kui harakas (`compareSizes/`) a magpie flies for the bigger of two heaps on the same clearing: `src/engine/magpieRace.ts` deals the round's pairs and shares them out, `useRace.ts` keeps the time through `useGameLoop`, which stands still under a sheet, and `layout.ts` has the magpie's way. In Peitus (`sentenceLogic/`) a sentence says in which heap of leaves an animal is, and then the child hides the squirrel from a fox that says where it will look: `src/engine/hideAndSeek.ts` lays the heaps by the meadow's things, `useHideAndSeek.ts` keeps the time and `layout.ts` the ways of the squirrel and the fox. In Keera kella (`timeMatch/`) the child turns a clock's hands so that five things of a day happen in the home scene, sees that day as a film, and stops the clock at three times as it runs: `src/engine/dayClock.ts` deals the times and judges them, `useDayClock.ts` keeps the time, `paintDay.ts` writes the hands and the light into custom properties on the stage, and `layout.ts` says how light it is and which hand a finger takes. In Sild (`unitConversion/`) the child bridges a gap to the exact length with logs marked in mixed units, fills a trough with jugs, and takes a herd over a bridge that holds only so much in two trips: `src/engine/bridge.ts` deals the round and does the sums in whole millimetres, grams and millilitres, `useBridge.ts` keeps the time, `layout.ts` says how the bridge hangs, `Laid.tsx` draws what is laid and `Pile.tsx` what there is to pick. In Laulurong (`pattern/`) a train of eight singers goes round a clearing and their pattern is its song: the child fills the empty cars, makes a song of its own, and finds whom a magpie swapped. `src/engine/songTrain.ts` deals the trains so that one answer fits by any pattern the game knows, `useSong.ts` keeps the time of the song and the lap, `layout.ts` has the way along the rails, and `Train.tsx` shows each car from the side it is seen. In Haraka mälumäng and Haraka summad (`magpieMemory/`, two bindings of one view) the child and a magpie look under heaps of leaves in turns, for a picture and its word or a sum and its answer. `src/engine/magpieMemory.ts` holds what the magpie remembers, where it looks and when it swaps two heaps, `useDuel.ts` the time of the turns, and `layout.ts` the heaps, the finds and the magpie's ways. The animals these games use are `src/components/animals/`. Numbrimadu is the fourteenth (`src/engine/mathSnake.ts`). Tähistaevas' sky: `sky/astro.ts` holds the pure sky maths and the one projection that the canvas over the sky and the three.js renderer (`sky/SkyRenderer.ts`, a lazy chunk loaded by `sky/SkyCanvas.tsx`) share; without WebGL, or until the chunk arrives, a plain gradient shows through and the canvas draws the stars. `sky/useSkyMotion.ts` is the camera and what moves it, `treasures.ts` lists the sky objects that glint while a figure is carried (`treasureId`), and `MySky.tsx` is Minu taevas, the figures found standing in the sky. `useRoundFlow` holds the end screen 0.9 s after a reached round, 1.5 s for a `crossing` (Kaalud, whose raft docks first), and a game's `GameConfig.arrivalMs` sets its own.

### Shared components

Cross-game UI primitives in `src/components/shared/`:

- `PaidHintButtons` — the lamp for the hints that cost a star; the first of a round is free.
- `Sign`, `SignButton` — the signs on a child's buttons ([ADR-0009](docs/decisions/0009-nupukas-one-lit-shell.md) point 7).
- `src/components/world/` — the lit world ([ADR-0008](docs/decisions/0008-lit-world-in-pictures.md)): `WorldFrame` measures the safe area and holds a game's question, status and hints; `pictureSet` fetches a game's pictures and says when they are in memory; `FlatPiece` stands a picture on its point, and `Alive` shows one drawn as frames, which `src/engine/alive.ts` picks (blink, look round, call, eat, go): it gets up before it goes, its feet follow how far it comes on the screen, and it sits down when it is there; `HeldContext` stops them under a sheet. `WorldStage` is Kaalud's: it fits a stage of 390 by 640 units to the screen and slides the lake behind it, `Sprite` places a picture on it, `pictures.ts` names them. `art/` draws them in Blender.
- `AnswerMark` (`AnswerMarkIcon`) with `useAnswerMarks` — the feedback layer's marks in place: a right answer fills its button in `ok` with a tick, a wrong one takes a `bad` border and a cross and shows the right one in an `ok` border, and the hook plays their tones; Laevade uputamine and Kujundite jooks use it (Kaalud shows it with the scale itself). `StarFlight` (`useStarFlight`) flies a star won in play to the bar's counter.
- `Page` — a page with a way back and a title (picker, album, parent); `Switch` — an on and off setting.
- `src/components/pictures/` — `Picture` shows an emoji as its drawing from one of two sheets (`sheet.webp`, and `more.webp` with the words' own) and `PictureText` does it inside a text ([ADR-0009](docs/decisions/0009-nupukas-one-lit-shell.md)); `Thing` shows a game's object, a star or a heart. `fetchPictures` loads both once at start, the first one first.
- `src/components/animals/` — the animals, the squirrel and what games share, one set for all; `Animal` stands one on its point and `Squirrel` is startled or cheers as the answer was.
- `src/components/lallipall/` — `Lallipall` is the app's character on a scene ([ADR-0009](docs/decisions/0009-nupukas-one-lit-shell.md) point 8): he arrives, waits, jumps when `cheers` changes or he is touched, laughs when `glad`, sits still when `sorry`, and wears the learner's hat from `ladder`. `lallipall.css` moves him and his shadow, `Figure` is him alone, and `art/him.mjs` with `art/him.py` draws his strip for each hat from the game's own ball.
- `src/components/scenes/` — `Scene` lays a camp, the map or the arrival picture over the screen so that what matters in it stays clear of what lies on it (`fit.ts`), and puts children in the picture's units.

### Top-level components

`GameHeader`, `SiteLinks` (khe.ee, privacy, GitHub, LinkedIn and the hosting line at a page's foot), `NotificationSystem` (hint and info at the top, tips at the bottom; right, wrong, a streak and an achievement are not toasts), `StreakLine` (right answers in a row from three on, under the game's words: `WorldFrame` writes how far down they go to `--task-foot`, by its `taskFoot` where a row of the task lies under them), `TipButton`, `StatsDashboard`, `AccessibilityHelpers`.

## Gameplay screen composition

`src/features/gameplay/` is the canonical container-view split and the result of ROADMAP Phase 0's debt paydown:

```
GameScreen.tsx (container, ≤ ~230 LOC)
├── reads gameStore + playSessionStore (via flat per-field selectors)
├── owns local UI state (which dialog is open)
├── composes useGameEngine, useGameAudio, useAnswerHandler, useRoundFlow,
│            useGameTips, useGameScreenEffects
├── defines handlers (handleAnswer, handleLevelChange, handleReturnToMenu,
│                      handleNotificationDismiss)
│
├── <GameScreenView {...}/>         — pure view: background, overlays,
│                                     GameHeader, overlay badges, GameRenderer,
│                                     TipButton where no paid hints have a lamp
└── <GameMenu/> and the dialogs it opens: LevelSelector, GameDescription
```

`GameHeader` is one bar on every width, at most 64px, and 76px on a tablet: pause, the round's progress (a dot per task up to ten, then a strip), hearts where they can be lost, and the stars where there is room for them. Pause opens `GameMenu`, which lies over the game with sound, how to play, the level, the way home and a link to the parent's page. The score and the best result show only in the parent's statistics. The app's other pages carry no bar. With `GameConfig.barOver` the bar lies over the picture and `--bar` holds its height. A game that puts its own card over the stage marks it with `data-card-up`, and `src/index.css` then hides the shell's tip button (`[data-tip]`); Tähistaevas does so for its cards.

Child components in the same folder: `GameRenderer` (looks up the view from the registry), `GameDescriptionModal` and `GameResultScreen`.

`GameStage`, round the game, watches for a child who is stuck (`useStillFor`): after a while without a touch `Nudge` shows the hand over what a view marks with `markNudge`, and then `data-lamp-calls` makes the lamp pulse. A view tells of a miss that costs no life with `noteMiss`, since two misses on a task bring the lamp sooner.

This layout is the template for any future screen-level refactor: container owns wiring, views take props, modal orchestration is isolated, and heavy side-effect orchestration goes into named hooks.

## Internationalization

Type-safe system in `src/i18n/`. Current locales: Estonian (default) and English. See [`src/i18n/README.md`](src/i18n/README.md) for structure, usage, and how to add a locale. The `useTranslation` hook returns a strongly-typed translations object; a new key missing from any locale is a compile error.

## Monetization

None in code: everything is free. ADR-0001 names the **Entitlement** bounded context; its first code is ROADMAP Phase 6 work.

## Testing

### Layers

- **Engine unit tests** (`src/engine/__tests__/`) — deterministic, no DOM. 76% coverage target 80%+.
- **Hook + utility tests** — `src/hooks/__tests__/`, `src/utils/__tests__/`, `src/stores/__tests__/`.
- **Component tests** — colocated `__tests__/` folders using Happy DOM + React Testing Library.
- **End-to-end** (`e2e/`) — Playwright smoke suite: the path's games stay in sight under the camp on five screens, a set is played through to its pick, a full camp sails on, the picker's tiles fit and open their games, balance-scale answer records in stats, and every `GAME_CONFIG` route renders without runtime console/page errors. `offline.spec.ts` runs on production builds: an offline reload and a played round, an update to a new build, a failed update, and the kill-switch. `pages.spec.ts` goes on one of them from a parent's page into a game.

### Principles

- Behavior, not implementation.
- Deterministic (seeded RNG).
- Fast: unit suite runs under 2 seconds, E2E under 5.
- AAA pattern (Arrange-Act-Assert).

### Commands

See [`AGENTS.md`](AGENTS.md#commands).

## Code quality

Enforced by CI. Every push to `main` runs the full gate; PRs are expected to land green.

- **ESLint** 10 with typescript-eslint and `eslint-config-prettier`.
- **Knip** — `npm run lint:dead` checks unused files and dependencies.
- **TypeScript** strict mode: `strict: true`, `noUncheckedIndexedAccess`, no implicit `any`, no unused locals/parameters. Dedicated `npm run typecheck` script runs `tsc --noEmit` before build.
- **Prettier** — single source of formatting; `npm run format` writes, `npm run format:check` verifies (CI uses the latter).
- **Import discipline** — conventions enforced by reviewers; ADR-0001 anticipates an eventual ESLint import-restriction rule at context boundaries.

## Extensibility

### Adding a new game

`GameRenderer` needs no change: it resolves the view from the registry. A new mechanic is a folder plus a few central lines; `balanceScale/` is the example to copy.

1. **Problem type**: add the problem interface (`BalanceScaleProblem extends BaseProblem`, `type: 'balance_scale'`) to `src/types/game.ts` and to the `Problem` union.
2. **Config**: `src/games/<mechanic>/config.ts` exports the `GameConfig`:
   ```ts
   export const BALANCE_SCALE_CONFIG: GameConfig = {
     id: 'balance_scale',
     title: 'SCALES',
     desc: 'Balance the scales',
     difficulty: 'hard',
     category: 'math',
     // Optional: mechanic, sessionMode, paidHints
   };
   ```
   Import it into `src/games/data.ts` and add it to `GAME_CONFIG`. A mechanic with several bindings also gets a `MECHANICS` entry and `mechanic` on each binding's config.
3. **Generator**: `generator.ts` exports `generateBalanceScale(level, rng)`, a `GeneratorFunction`. A curriculum-bound generator resolves content via `getPackItems(contentPackId)` or `getPackItemsForLocale(skillId, locale)` instead of hardcoding it.
4. **Validator**: `validator.ts` exports `validateBalanceScale: AnswerValidator`, pure `(problem, userAnswer) => boolean`, false for any other `problem.type`.
5. **View**: `View.tsx` exports `BalanceScaleView`, which takes the props `GameRenderer` passes (`problem`, `onAnswer`, `soundEnabled`, `level`, `stars`, `spendStars`, `onTimeUp`, ...).
6. **Register**: `register.ts` wires the four together:
   ```ts
   gameRegistry.register({
     id: 'balance_scale',
     component: BalanceScaleView,
     generator: generateBalanceScale,
     config: BALANCE_SCALE_CONFIG,
     validator: validateBalanceScale,
     skillIds: [MATH_BALANCE_EQUATIONS_SKILL.id],
     contentPackId: MATH_BALANCE_EQUATIONS_PACK.id,
   });
   ```
   Add the problem hooks the mechanic needs (`itemsOf`, `cloneProblem`, `questionKey`, `renderKey`, `sessionObjective`; see above). Then add `import './<mechanic>/register';` to `src/games/registrations.ts`.
7. **Thing**: draw the game's object in `art/objects.py` (see above), or `menuObject.test.ts` fails. An emoji the sheet lacks gets a line in `art/words.json` (`art/README.md`).
8. **i18n**: add strings to `src/i18n/locales/et.ts` **and** `en.ts`. A missing key is a compile error. Tips go under `gameScreen.tips.<game id>` and are found by id.
9. **Tests**: generator and validator tests in the mechanic's `__tests__/` or in `src/games/__tests__/`; extend the Playwright smoke suite if the mechanic is genuinely new.

A curriculum-bound game (one mechanic + one or more skills + a content pack) declares `skillIds` and `contentPackId` on the registry entry, as above. A new binding of an existing mechanic (another snake pack, another fact drill) needs no new mechanic code: a pack, a config in that mechanic's `config.ts` and in `GAME_CONFIG`, and one more `register` call in its `register.ts`; it shares its mechanic's thing.

### Adding a locale

See [`src/i18n/README.md`](src/i18n/README.md).

## Performance

Practical defaults, not premature optimization:

- `React.memo` / `useCallback` / `useMemo` used where profiling showed real wins (game views, heavy animated components).
- No route splitting: the app ships as one JS chunk, about 852 kB minified and 280 kB gzipped (`npm run build`, 2026-12-23), beside the star game's lazy sky. Vite warns on chunks over 500 kB minified, so every build prints that warning.

## Accessibility

WCAG 2.1 AA is the baseline:

- Keyboard navigation (Escape and the phone's Back close modals (`useCloseRequest`), Enter/Space on interactive targets, Tab order audited).
- ARIA labels on decorative and interactive elements; screen-reader-only text via `.sr-only`.
- Focus trap in modals (`src/components/AccessibilityHelpers.tsx`).
- `prefers-reduced-motion` respected by animated elements.
- High-contrast support via Tailwind's color palette.

## Numbrimadu (the snake)

The six snake bindings share one mechanic, `math_snake` (`src/games/mathSnake/`), on a meadow of the lit world drawn by `art/snake.py` ([ADR 0008](docs/decisions/0008-lit-world-in-pictures.md)). The snake crawls smoothly after the child's finger, the mouse or the arrow keys, eats berries on the way, and carries the numbers it has eaten.

- **What it asks** is `src/engine/mathSnake.ts`. A round is one problem with a list of six tasks: an `answer` to a sum, a `pick` of two or three numbers that make one together (the larger first for a difference), or a `row` to eat in order. `fitsNext` judges a bite, `mayNeed` says whether a wrong one is laid back because the task needs it later, `askOf` writes the task with what is eaten so far. The kinds of sum come from the binding's `ArithmeticSpec` pack and their numbers from `numberLadder.ts`; `pickWeakestFact` brings a missed product back.
- **How it moves** is `src/engine/snakeMeadow.ts`: `step(world, problem, dt, aim, rng)` changes the world it is given and returns what happened. A task begins with berries alone (`hungry`); when they are eaten a big apple with the sum comes up, and bitten it bursts into the apples with the numbers. The body follows the way the head has come (`trace`, `beadsOf`); a burrow is a jump in that way. The snake may crawl over itself and slides along edges and stones. An apple is bitten head on, not brushed by. Only a wrong apple costs a life; a hedgehog makes the snake dizzy and takes three balls of its tail, which turn into berries.
- **By level**: two apples to put together at 2, missing numbers at 3, rows at 4, a hedgehog at 5, stones at 6, burrows at 7, three apples at 8, a magpie that moves apples at 9, a second hedgehog at 11, a sum on both sides at 13, two steps at 15, rows of six at 17 and a busier magpie at 19. The locales' `news` says the same, and `numberNews` what numbers a level brings to each binding.
- **The view** paints everything that moves past React (`paintMeadow`); React draws what there is. `useCrawl`, on `useLiveRound`, leads the snake and gives each task's answer with the fact it was about (`AnswerOptions.asked`). A meadow nobody has played on yet is laid anew when the screen changes; one under way is fitted (`refit`). The world is kept in the session store, so a round left halfway goes on with the same snake.
- **Tests.** `mathSnake.test.ts` eats every task of every snake at levels 1 to 20 to its end, `snakeMeadow.test.ts` plays whole rounds with `src/test/snakePlayer.ts`, and `e2e/snake.spec.ts` plays with a finger in a browser.

## Sõnakosk (the fall of leaves)

`word_cascade` and `word_cascade_long` (`src/games/wordCascade/`): leaves with letters fall from the oak, and a squirrel that runs after the child's finger catches in its basket the letters of the pictured word in their order. A round is one problem with five words. The leaves fall at once, and nothing wrong is caught before the child leads.

- **The rules** are `src/engine/leafFall.ts`: `stepFall(world, problem, dt, aim, rng)`. A leaf counts at the moment it passes the basket's mouth; a right one falls in from further aside than a wrong one. The needed letter is always on its way again after two others, and the wind moves every leaf alike, so that no two are in each other's way. Only a wrong letter costs a life; after it the word is shown.
- **By level**: wind at 3, the word shown only before the leaves at 4, look-alike letters at 5, the picture alone (with its first letter) at 7, chestnuts at 8, a magpie at 9, every other word from its end at 11, the number of letters not shown at 13, a storm at 15, leaves that swing at 17 and more of the chestnuts and the magpie at 19. The long words start with some letters in place, one fewer every other level.
- **Tests.** `leafFall.test.ts` plays whole rounds with `src/test/fallPlayer.ts`, `e2e/fall.spec.ts` with a finger in a browser.

## Võidujooks (the race)

The eight `fact_drill` bindings (`src/games/factDrill/`): every right answer is a leap of the squirrel towards the finish, and an animal runs beside it at an even pace of its own.

- **The rules** are `src/engine/race.ts`. A rival is a number of answers in 60 seconds, from the snail's six to the fox's twenty-four. The clock starts with the first stone. `stonesFor` lays the answer among two near numbers. A wrong stone costs a stumble with the right one shown and a leap back, and the missed fact comes back after two others.
- **Instead of levels** the learner climbs the rivals, in each binding on its own (`meta.races`, store v14): a won race brings the next one, a win with plenty of time to spare skips one, and a lost race goes one back. `firstRung` starts by school stage; the fox comes back faster without end. The end screen shows who runs next.
- **The view**: `useRace` holds the race and paints the rival past React; `layout.ts` lays the stones in rows that come towards the child, with the rival's path beside them; the arrows left, up and right pick a stone.
- **Tests.** `race.test.ts` for the rules, `e2e/race.spec.ts` for a won and a lost race.

## Roborada (the robot)

`robo_path` (`src/games/roboPath/`): the child lays cards in a row, the robot does them one after another on a board of slabs. A round is one problem with five boards.

- **The rules** are `src/engine/roboRun.ts`: `runCards(task, cards)` returns every move and how the run ends. `solve` finds the fewest cards, breadth first, and `helpOn` the next right one for the paid hint.
- **Three kinds of task**: lay the cards (`go`), put right the ones laid wrong (`mend`), and tap the slab where they lead (`where`). After a run that failed the cards stay, and the one that bumped is picked, but not in `mend`, where the wrong card may lie before it. Only a bump or a wrong slab costs a life; running out of cards or leaving a nut behind does not, but the board is then no first try.
- **By level**: nuts to pick up at 3, several steps on a card at 4 (its arrow pressed again), cards to mend at 5, `where` at 6, a key and its gate at 8, no card to spare at 9, ice at 11, a robot that turns itself at 13, cards run several times at 15, two wrong cards at 17 and all of it at 19.
- **Tests.** `roboTasks.test.ts` solves every board of levels 1 to 20 over several seeds, also by the hint alone; `e2e/robo.spec.ts` plays in a browser.

## Klotsipildid (the blocks)

`shape_shift` (`src/games/shapeShift/`): the child lays painted blocks, and the finished figure gets eyes and moves. A round is one problem with four figures, and nothing in it costs a life.

- **The rules** are `src/engine/blocks.ts`. A cell is cut by its diagonals into four parts, and a round shape covers a part of its own; `coverOf` names what a laid block covers, so a figure is done (`makes`) when the same parts are covered, whichever blocks do it. A block is dropped at the nearest cell it `fits`.
- **Three kinds of task**: fill a shadow (`fill`), build the other half of a figure (`mirror`), and build one after a model (`copy`), as it is, as its mirror image or on its side.
- **By level**: blocks to turn at 2, more of them at 3, a shadow without lines at 4, `mirror` at 5, a block too many at 7, up to nine blocks at 9, `copy` at 11, its mirror image at 13, on its side at 15, two too many at 17 and all of it at 19.
- **The picture**: a block is SVG (`BlockPicture.tsx`), since one that turns needs its light anew. The meadow is the snake's. A tap turns a block, or takes a laid one back; laying takes a drag or the paid hint, so the keyboard alone cannot lay one.
- **Tests.** `blocks.test.ts` deals every level over several seeds and finishes each figure by the hint alone; `packs.test.ts` checks that no figure's blocks overlap; `e2e/blocks.spec.ts` drags in a browser.

## Oma mets (the forest book)

`own_forest` (`src/games/ownForest/`): three of the forest's forty animals ask for help at a time. A bubble says with what, a card tells it in a line, a short game follows, and it brings the next part of that animal's page: family, track, voice, food, home or something to wonder at. The forest and the book are the learner's (`forest` in its profile, store v18) and stay.

- **The facts** are the pack `src/curriculum/packs/nature/`: every animal in both languages, each fact with its source, and `forest.test.ts` holds them to it. A new animal needs an entry there, its picture from `art/`, and its track in `prints.ts` or a sign.
- **The rules** are `src/engine/ownForest.ts` (what is kept, the eight steps of the forest's own year, how a stored forest is read) and `needs.ts` (who asks for what: only what that animal can do in that season, a missing part first, no kind twice among three). Once all three are helped, the child moves the year on.
- **The helps** are thirteen views of one shape (`DeedProps` in `Help.ts`), each with its rules in a file of its own without a view: tracks (`trails.ts`), young (`families.ts`), storm (`homes.ts`), hungry (`foods.ts`), riddle, voice (`calling.ts`), night, dam, acorns, hunt, glide, dig and honey. `levelOf` in `needs.ts` makes one harder by the game's level and by how often the child has done that kind.
- **The round** is three helps. The generator gives only a seed, since who asks depends on the forest. `View.tsx` writes each help to the stored forest as soon as it is done, and tells the round when the child leaves it, so that the round's end does not cover what the help brought. A page loaded anew begins its round again, but the forest keeps who was helped.
- **The voices** are recordings (`src/components/animals/voices/`, also for the camps and Öine metsakoor), cut by `art/voices.py`; their authors and licences are in `public/licenses/animal-voices.txt`.
- **Tests.** Each rule file is played over many seeds in `__tests__/`; `e2e/forest.spec.ts` plays a round and opens every kind of help on every screen.

## Öine metsakoor

`forest_choir` (`src/games/forestChoir/`): a dark clearing calls, and the child touches those it hears. A round is one night, six tasks in one problem; the view reports each.

- **The rules** are `src/engine/forestChoir.ts`: who hides where (`SPOTS`, in the order of the picture's places), whom each task asks for by level (`LADDER`), and when each calls in a bar (`barOf`). `cast.ts` gives it the animals of Oma mets that call in that month and hour, and the pairs that sound alike (`src/components/animals/voices/alike.json`, measured by `art/voices.py`).
- **The night** is `src/engine/choirNight.ts`: its phases, what a touch means (`touched`) and what sounds now (`soundsIn`). `useChoir.ts` plays it: the sounds, the clock and what the round is told. `playChoir` in `engine/audio.ts` repeats a bar, each voice from its own side.
- **The clearing** is `layout.ts` over `art/places.json`. Birds that were found fly to the `perches`, the rest sit in rows by the fire; where the words would cover an upper branch, whoever hides there takes the lower one's last perch.
- **Tests.** `forestChoir.test.ts` deals nights of every level and month, `choirNight.test.ts` plays the rules, `layout.test.ts` seats them on eight screens, and `e2e/forest-choir.spec.ts` plays whole nights by touch, and from the keyboard without sound.

## Lallipall

`lallipall` (`src/games/lallipall/`): a grinning ball is pulled back and let go, bounces, and knocks crates down. It is for fun and practises no skill (category `play`). The child climbs sixty tracks on a map, for up to three stars each, and a cleared level of three brings a crate.

- **The tracks** are `ladder.ts`: 20 levels of three, each with the way it is meant to be cleared, whose number of throws is what brings three stars (`Track.gold`). `scripts/lallipall-ladder.mjs` plays each as a player who thinks and as one who does not, prints how many crates fall and break a throw and how many surprises are opened, and writes the wins the unit test plays; run it after a change of a track or of the physics (`--look` writes nothing). After a change of a skill `--helpers` shows what each animal and friend is good at beside the others, and `--choices` whether it matters who stands on the stones of a track. The third track of a level is a castle (`tower`, `keep`). On some tracks the crates stand so high (`HIGH`) that a throw without help does not reach them. `tracks.ts` has what can stand on a track, and the three that two play on. The tracks of the game before the map live on in `__tests__/oldTracks.ts`, since the physics is tested on them; `scripts/lallipall-solutions.mjs` finds their throws.
- **The friends** each have one touch of their own (`stage/skills.ts`), which he has once he has bounced off them: Nunnu charges through walls, Ossu splits in three, Liisu floats where a finger steers, Krästu's burrs hold up to six crates, each making him larger and heavier (`Sim.grown`, `GROWS`), until he rolls over the rest by himself, up over low edges and with a small turn to what stands ahead (`rollOn`), and a touch shakes them all off, and Muki stops the time and goes where he is shown. A friend on a track is a `Dweller` that `gives` (`powerTracks.ts`), there from the start or on a stone the child has put them on. `FlightPad.tsx` is what a finger or a key does while he has such a skill.
- **The animals** are `stage/tricks.ts`, one skill each, so that a child throws him at one for what it does: from the frog he is pulled back and thrown once more, the hedgehog's spines whirl him to both sides, the hare kicks him up into four leaps (`hopTo`), from the top of one heap to the next, whose top he stamps apart and in which no touch does anything, the moose lifts him over a wall, the bear sends him back to what stands before it, and the crane swings him until a tap. They turn his way a little towards a near crate (`turned`), but none aims for the child. A crate that is lit is hit: `sim.test.ts` holds the frog and the crane to it.
- **The physics** is `stage/sim.ts`: fixed ticks, and chance seeded by the track and the throw's number. The view keeps only the throws, with who flew and all the child did in the air (`Sim.made`), and a field lost on the way is laid by playing them again. `foresight` is the same physics run ahead for the dots and for what lights up.
- **Crates wear** (`SimCrate.wear`): the hardest knock of a tick, his speed times his weight, cracks or breaks one after the world has moved. A broken one is out of the world, told as `broke` and, if it still stood, as `gone`; he flies on through it and those near it fly along. What is run ahead for the dots wears nothing.
- **Surprises** (`Stand.holds`, `holding` in `ladder.ts`): a crate that holds one opens at any knock, when it falls, and where Krästu flings it, told as `opens`. The little balls are bodies of the world for three seconds, the frog leaps by a curve of its own (`leaps`) and breaks what it lands on, the spring throws all near it up, and the throw is over only when they are gone (`isBusy`). `stage/scene/guests.ts` draws them.
- **The scene** is `stage/scene/`: the ball, the friends' heads (`friendModels.ts`, built only when one is needed, 65,000 triangles at most), the hats, the places, the crates of each place (`crates.ts`, their pieces in `wreck.ts`) and the camera (`eye.ts`) in code, the animals from `stage/beasts/` (`art/lallipall.py`). `stage/field.ts` runs both by the clock; `useField.ts` brings them in by `import()` and makes them anew after a lost context.
- **What is played on it** takes turns in `View.tsx`: the map `LadderMap.tsx`, which covers the field, one track with the card after it in `LadderTrack.tsx`, and, from the map, the game for two `Duel.tsx` and `Hats.tsx`. Each hears the physics through `useAct`. All of it lies over the game's bar, but where there is no 3D the bar is the way out.
- **The first throw.** While `isNewHere` (`src/meta/newHere.ts`) holds, home is `FirstStart`, whose button opens `/games/lallipall?first`: track 1 without the map, whose hit saves its stars and fills the first place of the path but is no answer of a round. Every way on leads home, where `StageQuestion` asks the class. For anyone else `?first` is the map.
- **The rules of the climb** are `climbUp.ts`: the stars by the throws, which tracks are open, the way past a track that will not be cleared, and the crate of each level. What is in the crates (`CRATES`) and what a learner has (`Climb`: `ladder` in the profile, store v23) is `src/engine/lallipall.ts`. An older child finds the tracks below its start level open (`startLevels.ts`), and who played the game before the map those `climbFromBall` gives. `ball`, `golden` and what `src/utils/draft.ts` reads are of that game and its draft, kept only for the way back.
- **The round** is any three cleared tracks and has no end of its own (`goesOn` in its `round`): `useRoundFlow` fills the path, brings stars and food, and renews the round on the same problem. One that has filled a place on the path is held (`heldEnd` in `playSessionStore`), and the card's "on" opens its end screen.
- **The call** is never cut: `playCall` starts none while one sounds. It sounds only when Lallipall himself flies: at the first throw of a track, from inside the frog and when the crates are down, once, or all three together at the end of a game for two. A bounce only hops. The recordings, his likeness and his friends' were never under the earlier MIT licence (`LICENSE`).
- **Tests.** `sim.test.ts` plays every track of the map and those before it, the same throw at three frame rates, and each friend, live and played again; `View.test.tsx` plays the game with the physics and no pictures; `e2e/lallipall.spec.ts` in a browser.

## Deployment

Four workflows in `.github/workflows/`:

- **`ci.yml`**: quality gate on push to `main` and on PRs: lint, dead-code check, typecheck, format check, unit tests with coverage and build. PRs also get dependency review and the browser tests, which the required `e2e` job sums up.
- **`browser-tests.yml`**: every Playwright test, Chromium's in ten parallel shards and WebKit's beside them, called by the other two.
- **`codeql.yml`**: CodeQL analysis on push to `main`, on PRs and weekly (see [ADR-0003](docs/decisions/0003-codeql-insecure-randomness.md)).
- **`deploy.yml`**: on push to `main` or `workflow_dispatch`, lint, typecheck, unit tests and the browser tests, then commit to the branch `site` the app as `lallipall/` (lallipall.ee) and the hand-over page as `study/` (`games.khe.ee/study/`), which the homelab fetches every two minutes. It does not wait for CI. A run finishes before the next one starts, and of those waiting only the newest stays. `gh workflow run deploy.yml -f skip_browser_tests=true` publishes a fix that cannot wait for the browser tests.

The build also holds the web app manifest and the service worker that make the app installable and playable offline ([estate ADR-041](https://github.com/khelias/khe-architecture/blob/main/decisions/041-installed-apps-stay-on-their-paths-with-a-worker-each.md)); `AGENTS.md` "Installed app" has how it updates and how to withdraw it.

What is fetched before anybody asks for it goes in the order in which a child on a slow line misses it (`src/offline/ahead.ts`): the first screen's own pictures, for a child who is new here the field of its first throw, the sounds, the pictures of the three games on offer, and then the other games', one game at a time, while the worker saves the build. A game the child has opened goes before all of it (`src/components/world/pictureSet.ts`), so a new game names its mechanic in its `pictureSet`. For a child who is here for the first time the page itself asks for the camp's picture, beside the app, and shows it where the first screen will (`firstPicturePlugin.ts`). `node scripts/slow-line.mjs` measures a built `dist` on a slow phone line and fails when the camp takes over 3 s or the first throw over 10 s from the press.

`topicPagesPlugin` (`src/pages/`) writes a plain HTML page a subject (`/korrutustabel/`, `/kell/` and the rest, listed at `/oppemangud/`) beside the app, at the root of lallipall.ee only: the app's stylesheet, no script, so a search engine reads them as they are and nginx serves them as folders. Their buttons lead to a game with `?klass=`, which `GameRoute` keeps as the learner's school stage when nobody has said one (`src/learner/classParam.ts`; in one tab a later class takes the place of an earlier one). The service worker does not save them, count them in its version or answer for them. They exist in a build only, not on the dev server.

There is no runtime backend today; Phase 2 adds one per ROADMAP §4.

## Where this document stops

What this document **does not** cover:

- Phased implementation plan and sequencing → [`ROADMAP.md`](ROADMAP.md).
- Target domain model (bounded contexts) and learner identity → [`docs/decisions/0001-bounded-contexts.md`](docs/decisions/0001-bounded-contexts.md), [`docs/decisions/0002-learner-profile.md`](docs/decisions/0002-learner-profile.md).
- Module-level specifics → [`src/i18n/README.md`](src/i18n/README.md), [`docs/shared-components.md`](docs/shared-components.md).

When this document and an ADR disagree, the ADR wins.
