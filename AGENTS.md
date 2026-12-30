# khe-study

Workspace-wide rules (push, review, docs, estate ADRs) are in [khe-workspace
`AGENTS.md`](https://github.com/khelias/khe-workspace/blob/main/AGENTS.md).

Lallipall: small educational games for the Estonian curriculum (reading,
math, logic, memory) with two axes of difficulty (per-mechanic
level, per-skill mastery), rounds with three lives of their own, stars
and levels, and several learners on one device. Live at lallipall.ee;
games.khe.ee/study/ sends visitors there. `ARCHITECTURE.md` has
the detail; `ROADMAP.md` the phases.

## Before changing a game

Read its page in [`docs/games/`](docs/games/README.md) first, and change the page in the same commit:
the idea and what must not break, the levels, what was tried and what children did, the next steps.
The workspace's skill `game-step` says how a game is taken one step further.
No child's name, age or kinship goes into a page.

## Stack

React 19, Vite 8, Tailwind v4 (theme via `@theme` in `src/index.css`),
Zustand 5, React Router 7, Vitest with happy-dom, Playwright, Knip, ESLint
with typescript-eslint, and three.js (pinned exactly) for the star game's sky
and Lallipall, with cannon-es for its physics. Node 26 (`.nvmrc`).

The stack moves on its own schedule.

## Look

The app leaves the KHE family's look and frame
([estate ADR-035](https://github.com/khelias/khe-architecture/blob/main/decisions/035-family-shell-and-design-check-with-its-exceptions.md)
point 17): no KHE header, its own name, mark and type, light only
([ADR 0009](docs/decisions/0009-nupukas-one-lit-shell.md)). Links to khe.ee
are in `src/components/SiteLinks.tsx`, at the foot of the parent's page alone.

- The values are custom properties on `:root` in `src/index.css` (`--paper`,
  `--surface`, `--ink`, `--sun` and the rest), exposed through `@theme inline`
  (`bg-paper`, `text-ink`); `src/__tests__/designTokens.test.ts` holds their
  contrast. The shell is built from the `ui-*` classes there:
  `docs/shared-components.md`. `ok`, `bad`, `star` and `heart` each name a
  state, never an accent; `--sun` is the one thing to press next.
- Pages: `/` the child's camp over a panel with the next step (`HomePanel.tsx`), for a child who is new here one button to a first throw and then its class (`FirstStart.tsx`, `StageQuestion.tsx`),
  `/choose` every game, `/map` the raft's journey after a full camp, `/camps/<place>` a full
  one, `/album` (the kept songs first), `/parent`; any other address goes home. A child's screens hold only what a child
  needs; settings, learners, language and deleting are the parent's page.
- A parent's pages for a search engine (`/oppemangud/` and one a subject, ADR 0009 point 9) are
  `src/pages/`, outside the app and Estonian only. A class's line there says what its start level asks, so a
  change of a ladder or of `startLevels.ts` changes it in `topics.ts`; a new page also goes into
  `public/sitemap.xml` and gets its picture by `npx playwright test -c art/pages.config.ts`.
- The ball of the game for fun is the app's own character (ADR 0009 point 8, with where he is not):
  `src/components/lallipall/` shows him in the camp, on the raft, at a round's end and on the error page. What
  home's panel says is said by him, so its words are "we" and "our". The logo, the icons and the share picture
  come from `art/logo.py` and `art/share.mjs`; his face and voice go to no other repo or package but as the picture of his box on khe.ee and games.khe.ee (`LICENSE`).
- Pictures are drawn in Blender by `art/` ([art/README.md](art/README.md)): the
  scenes in `src/components/scenes/`, the camps and the map in
  `src/components/camp/`, a thing per game in
  `src/components/pictures/objects/`, and two sheets of small pictures. An emoji
  in the data is a picture's name: a screen shows it with `Picture` or
  `PictureText`, never as a character.
- A button a child presses carries a sign (`SignButton`), and what it chooses
  between its name too (ADR 0009 point 7); Estonian texts are written as one would
  say them to a child, never carried over from `en.ts`; a new game shows its first move with `markFirst`, marks a safe step for a
  stuck child with `markNudge` and has a hint for the lamp
  (ADR 0008 point 8) and its goal in the picture.
- `npm run lint` ends with `khe-design-lint` (estate ADR-035 point 8; usage in
  khe-ui `AGENTS.md`), against `khe-design-lint-baseline.json`, which only
  shrinks; a departure decided on takes an opt-out on its line with the reason.
  `khe-design-lint.json` names what is content and exempt from the emoji,
  palette and dash rules. `@khelias/ui` is here only for this check, pinned
  exactly.
- The analytics consent banner is khe-sites', loaded unstamped from the
  root of lallipall.ee, which serves the same file (`/assets/analytics-consent.js` in `index.html`, kept out of
  the bundle by `vite-ignore`), proxied from games.khe.ee by the dev server and
  stubbed by `e2e/fixtures.ts`, which ESLint makes every Playwright spec import;
  `src/index.css` shows it on home only
  ([estate ADR-019](https://github.com/khelias/khe-architecture/blob/main/decisions/019-consent-banner-from-the-origin-root.md)).

Every game takes the whole screen in the lit
world ([ADR 0008](docs/decisions/0008-lit-world-in-pictures.md)): Kaalud,
Laevade uputamine (`battlelearn`), Kujundite jooks (`shape_dash`), Kiirem kui
harakas (`compare_sizes`), Peitus (`sentence_logic`), Keera kella
(`time_match`), Sild (`unit_conversion`), Laulurong (`pattern`), Haraka mälumäng and Haraka summad (`picture_pairs` and
`memory_math`, one view in `src/games/magpieMemory/`), Numbrimadu (the six
snake bindings), Sõnakosk (`word_cascade`), Võidujooks (the eight
`fact_drill` bindings), Roborada (`robo_path`), Klotsipildid (`shape_shift`, whose blocks are SVG), and Sõnameister, Silbimeister and
Tähedetektiiv, which share one place, the squirrel's oak
(`src/components/oak/`), Oma mets (`own_forest`), a forest of forty animals who ask for help and the book that fills with what they are, Öine metsakoor (`forest_choir`), a dark clearing
where the child finds by ear who calls, and Tähistaevas (`star_mapper`), a night camp under a WebGL sky that
the child turns. Lenda, Lallipall! (`lallipall`), a game only for fun, is live 3D: its tracks, physics and
scene are in ARCHITECTURE.md "Lallipall", and after a change of a track
`node scripts/lallipall-ladder.mjs`, and of the physics also `lallipall-solutions.mjs`, finds the throws its tests play. The others are pictures drawn by `art/`,
a set per place, on the shared `WorldFrame` (`src/components/world/`); CSS
moves them, but the run and Tähistaevas' figures are on a canvas. An animal is a grid of frames with
joints (`art/joints.py`, `Alive`), with one for each way it goes, `-fly` for a bird on the wing and `-eat` for one fed in the camp. An animal has two voices:
its real one, a cleaned recording (`src/components/animals/voices/`, cut by `art/voices.py`), wherever it is an animal (a
camp, Oma mets, Öine metsakoor), and a note of `art/sounds.py` in Laulurong, Haraka mälumäng and Lallipall. One without a clean recording
only hops; all chew with one recorded sound (`art/chew.py`). No new sound goes live before it was measured beside those in use and the operator heard it. They
declare `barOver`, so the bar lies over their picture
([ADR 0007](docs/decisions/0007-immersive-play-area-and-webgl.md)). The star game's WebGL sky is
`src/games/starMapper/sky/SkyRenderer.ts`, the only module that imports
the full star catalogue and, but for `src/games/lallipall/stage/`, `three`, both loaded by `import()` so neither is in the
entry bundle; its colours sit in `SkyRenderer.ts`, `paint.ts` and under `.night-sky` in `src/index.css` with
their design-lint opt-outs. The sky data under `src/games/starMapper/sky/data/` is
cut from d3-celestial at a pinned commit by `node scripts/build-sky-data.mjs`;
rerun it rather than editing the JSON. A constellation's folk names and story
in the locales need a source in
`src/curriculum/packs/astronomy/folkSources.ts`, which `packs.test.ts` checks.
What Oma mets says of an animal
needs its source beside it in `src/curriculum/packs/nature/`, and its voice is a recording with its
licence in `art/voices.py`; the forest and its book are
`forest` beside `meta` in the learner's profile (store v18). The repo is all rights reserved, no longer MIT (`LICENSE`): a new picture, sound or text by
others needs a licence that allows a paid app, and its text in `public/licenses/`.
A treasure's folk name
needs its `folkSource` in `treasures.ts`. A change of the easy figures' stars needs `art/stars.json`
and their pictures anew (`stage.test.ts` compares them).
The Estonian words of every word game are one list,
`src/curriculum/packs/language/words_et.ts`: divided into syllables, one
picture a word; a new one's picture gets a line in `art/more-words.json`.
The Phase 2 backend is TypeScript on Node
([ADR 0006](docs/decisions/0006-backend-in-typescript-on-node.md)),
shipped as a CI-built image pinned in khe-homelab
([estate ADR-008](https://github.com/khelias/khe-architecture/blob/main/decisions/008-container-images.md));
an AI feature copies the adventure proxy's guard pattern rather than calling
a shared service
([estate ADR-003](https://github.com/khelias/khe-architecture/blob/main/decisions/003-adventure-proxy-stays-adventure-only.md)).
It follows the estate backend pattern
([estate ADR-004](https://github.com/khelias/khe-architecture/blob/main/decisions/004-app-backend-and-identity.md)).

Lilita One (titles) and Andika (the rest) are self-hosted: woff2 files in
`src/assets/fonts/`, `@font-face` in `src/index.css`, their OFL texts and the
Fluent Emoji licence in `public/licenses/`. The page makes no request to
Google. `vite build` writes `dist/third-party-licenses.md`.

TypeScript is two packages on purpose: `@typescript/native` (TS 7) supplies
`tsc`, and `typescript` is aliased to `@typescript/typescript6` because
typescript-eslint does not support TS 7 yet. A plain Renovate bump of
`typescript` to 7 breaks lint. Strict, `noUncheckedIndexedAccess`.

## Commands

- `npm run dev` / `build` / `preview`
- `npm run lint` / `lint:dead` (Knip) / `typecheck` / `format:check`
- `npm run test:run` / `test:coverage` / `test:e2e`

CI runs lint, lint:dead, typecheck, format:check, test:coverage and build, and
test:e2e on a PR; on main the deploy runs test:e2e. CodeQL is a separate, non-required workflow; its config excludes
`js/insecure-randomness` because every hit is the seeded `uid()` in
`src/engine/rng.ts` ([ADR-0003](docs/decisions/0003-codeql-insecure-randomness.md)).
Do not widen that exclusion without an ADR.

## Layout

```
src/
  engine/       pure logic: RNG, scoring, progression,
                answer handling, achievements, error boundary. No UI.
  curriculum/   skill packs by domain + skill definitions (ADR-0002)
  learner/      LearnerProfile, SkillMastery, MechanicPreference, FactStats
  meta/         meta-progression: the path, the camps, theme catalog,
                purchase/apply rules (pure),
                themes/<id>/ theme data
  games/        per-game data, generators and the registry
  features/     pages and workflows (menu, gameplay, map, album, parent, modals, routing, theme)
  components/   shared UI atoms, pictures/, scenes/, camp/, world/, oak/, animals/
  i18n/         type-safe translations: useTranslation.tsx, locales/et.ts, en.ts
  stores/       gameStore (persistent), playSessionStore (per play)
  offline/      the service worker, its kill-switch, build plugin and registration
  hooks/ utils/ types/
docs/decisions/ 0001 bounded contexts, 0002 learner profile, 0003 CodeQL,
                0004 the dark theme that ended, 0005 rounds and
                progress per learner, 0006 the backend language,
                0007 the immersive play area and WebGL, 0008 the lit world,
                0009 the shell in it
docs/games/     a page per game with its next steps
art/            draws the lit world's pictures in Blender, cuts the picture sheet
                and the icons, and computes or cuts the app's sounds, all by hand (art/README.md)
scripts/        build-sky-data.mjs cuts the star game's sky data, lallipall-ladder.mjs
                and lallipall-solutions.mjs find throws that clear Lallipall's tracks,
                slow-line.mjs times the first visit on a slow phone line
e2e/            Playwright suite; offline.spec.ts runs on production builds
```

## Themes

A theme is a folder `src/meta/themes/<id>/` with `theme.json` (id equal to
the folder name, `{ et, en }` name and description, tier, cost, palette with
a light `background`) and
optional art named by `art`. No code change: the catalog picks it up through
`import.meta.glob`, and `src/meta/__tests__/themeCatalogData.test.ts` fails if
it is invalid or its ground makes text unreadable. Owned themes
and the applied one are the learner's (`meta.ownedThemeIds`,
`preferences.theme`).

## Architecture

- ADR-0002 (learner profile, per-skill mastery) is done: `gameStore.learners[]`
  plus `activeLearnerId`; `getLevelForGame` reads
  `mechanicPreference[mechanicId].difficulty`; skill mastery owns
  `factsKnown` for closed-set weakest-fact drilling
  (lifetime accuracy; `lastSeen` is stored but not read yet). A registry
  entry's `factKey`, or `asked.fact` from a view, names the fact an answer is recorded under;
  in star_mapper it is the constellation, so a found one is `factsKnown[id].correct > 0`.
  What a learner has met in each game is `LearnerProfile.seen` (store v15); a
  new game names its items in `itemsOf` and deals by `context.rested`
  (ARCHITECTURE.md), or it repeats itself.
- ADR-0001 (bounded contexts): Curriculum and Learner are live;
  Meta-progression has started (`src/meta/`, its state in each learner's `meta`);
  PlaySession and Identity moves are still ahead. Work with both ADRs,
  and ask when a change seems to fight them.
- ADR-0005 (Accepted 2026-10-24): games play in rounds with three lives of
  their own, a level rises after three rounds that reach their goal or one
  without a lost life and without a hint, a game begins where the learner's school stage does
  (`src/games/startLevels.ts`: levels 1-4 kindergarten, 5-8 grade 1, 9-12
  grade 2, 13 on grade 3, held by `schoolLadder.test.ts`), what a level brings is in the locales' `news`, and
  stars, achievements, records, stats and owned themes belong to the
  learner. Run 3 of ROADMAP Phase 1.7 built the rounds: each registry entry
  declares its `round` (`src/engine/round.ts`), `useRoundFlow` ends a round
  and `GameResultScreen` is its one end screen. Run 5 put the feedback in
  place: right and wrong are marked on the answer buttons (`useAnswerMarks`,
  `AnswerMark`), never a toast or a blocking sheet, and each moment's tone is
  `playMoment` (ARCHITECTURE.md "Rounds"). Run 4 moved stars, stats,
  achievements, high scores and owned themes into `LearnerProfile.meta`
  (store v11) and put the shop's free stars behind a settings switch, off by
  default. Run 6 added the path, the album and the parent's
  focus to `meta` (store v12; rules in `src/meta/path.ts`), with the PIN as a
  device-level salted hash. A finished path of three brings a pick for the
  learner's `camps` (store v17, `src/meta/camps.ts`), which lie beside `meta`
  because an older build drops what it does not know inside it; a new thing
  needs its picture from `art/camp.py` (`src/components/camp/__tests__/`). Run 7's math quizzes have since
  moved to the lit world (`src/components/world/`, ADR 0008). Under the oak a wrong word costs a life
  and keeps its right blocks. Only a wrong answer costs a life in
  Laevade uputamine, Kujundite jooks, Kiirem kui harakas, Numbrimadu, Sõnakosk and Roborada, never a miss, a
  fall, a row of cards that is too short, a late grab or a prick; in Keera kella hands left at a wrong time cost none
  either, nor in Sild a log or in Laulurong a singer taken back, and one gap in
  Sild costs one at most. Against the magpie a
  lost board costs a life, and two that are no pair cost none. The run's
  nuts stay in the learner's nest (`meta.nestNuts`, store v13). In Öine metsakoor a wrong animal costs one, once a task.
  In Klotsipildid, Tähistaevas and Oma mets nothing costs a life.
  In Lallipall nothing costs a life either, and it has no levels and no lamp: the child climbs its own map (`ladder`, store v23), three cleared tracks are a round, and only one that fills a place on the path has an end screen (`goesOn` in its `round`). `ball` and `golden` (stores v19, v20) are what the game before the map kept, for the way back; kept songs, records and guests are `songs`, `records` and `guests` (store v21), and the food for the camp is `food` (store v22). In Kaalud
  only too heavy a load costs a life. A game with `endless` in its registry entry (Numbrimadu, Võidujooks, Sõnakosk) can be played without an end at `?endless`,
  where the task's level follows the answers (`src/engine/climb.ts`) and the learner's own level never moves. Võidujooks has no
  levels: the learner climbs its rivals (`meta.races`, store v14), and a wrong
  stone costs a leap back. A board of ships won with the free cones alone moves
  no level. From the second set on the path's third place is `free`, the child's own pick, which only a round begun from `/choose?path=<slot>` fills. In Laulurong a slip in the song to repeat (grade 2 on) costs no life. The path's first game has no sums (`GameConfig.sums`) and one of the
  three has them at most, but for a focus. What the first-move hand has shown is
  `meta.movesShown` (store v16).

## Rules

1. Non-trivial decision logic lives in `src/engine/` (gameplay) or
   `src/meta/` (economy, themes), not in components.
2. No `any`; shared interfaces go in `src/types/`, a context's own types in
   its `types.ts` (`src/curriculum/`, `src/learner/`, `src/meta/`).
3. Every user-facing string goes through `useTranslation`, and every new key
   goes into both `et.ts` (default) and `en.ts`. No i18next or other i18n
   library without an ADR: it would replace the type-safe key system.
4. User-facing screens sit under an error boundary
   (`src/engine/errorBoundary.tsx`): a friendly fallback, never a white screen.
5. `src/engine`, `src/stores`, `src/games`, `src/curriculum` and `src/meta`
   have enforced coverage thresholds, so new code there comes with tests.
6. Per-game logic lives in the game's registry entry (`src/games/<mechanic>/register.ts`:
   config, problem hooks) or its folder, so adding a game needs no code outside
   `src/games/` beyond its problem type and locale strings. A new menu entry
   also needs its thing drawn in `art/objects.py` (`menuObject.test.ts`).
   `src/games/__tests__/registryContract.test.ts` fails on a `case` label or a
   `===` / `!==` comparison naming a game id or problem type elsewhere, except in
   the files on its `COMPARISON_ALLOWLIST`.
7. The app is served at the root of lallipall.ee: `base` in `vite.config.js`,
   `BrowserRouter` takes `import.meta.env.BASE_URL`, and the manifest's paths
   are relative. `VITE_APP_ROOT=/study/` still builds it for the old address,
   the way back; what differs is `MOVED` (`src/site.ts`) and
   `src/move/htmlPlugin.ts`. The dev server is at `http://localhost:5173/`.

## The move to lallipall.ee

Progress is in `localStorage`, which belongs to the address, so it travels after
the `#` of a redirect, which no server sees (`src/move/`). The page that sends
it, `handover/index.html` (published as `study/` by
`scripts/build-handover.ts`, with the kill-switch as `sw.js`), deletes nothing. A home-screen icon on an
iPhone or iPad is carried by copy and paste (the parent view). `e2e/move.spec.ts`
runs both addresses as two origins in Chromium and WebKit.

## Installed app

The app installs to a home screen as Lallipall and plays offline after
the first visit ([estate ADR-041](https://github.com/khelias/khe-architecture/blob/main/decisions/041-installed-apps-stay-on-their-paths-with-a-worker-each.md)).
`public/manifest.webmanifest` describes it; the icons in `public/` are
made by `art/logo.py`. It opens in
Estonian, in a tab and installed, until a language is chosen ([khe-sites ADR-001](https://github.com/khelias/khe-sites/blob/main/docs/decisions/001-khe-ee-pages-are-one-static-page-per-language.md) point 8).
The parent's page says how to install it on the phone or tablet in hand
(`src/offline/install.ts`, `InstallRow.tsx`): Chrome's own question, or the steps. On an iPhone or iPad
the progress goes along by copy and paste, since Safari and the app store apart.
`serviceWorkerPlugin` in `vite.config.js` compiles `src/offline/sw.ts` into
`dist/sw.js`, with every built file but the licence texts and the share picture in its precache,
under the cache prefix `study-shell-`. Navigations go to the network first
and fall back to the saved page, also when the files a new page names do not
arrive within three seconds. A new worker takes over as soon as it has
saved the whole build, without reloading a running game, so the next start
opens the new build. `npm run test:e2e` builds production itself for
`e2e/offline.spec.ts` and `move.spec.ts`, served by `e2e/server.ts` on ports
4263-4265; the other specs start a dev server of their own on 4262.

### Kill-switch

`sw.js` stays at its URL for good: deleting it leaves the old worker running
on every device. If a deployed worker misbehaves, set
`serviceWorkerPlugin({ killSwitch: true })` in `vite.config.js`, push to `main`
and run `gh workflow run deploy.yml -f skip_browser_tests=true`: the offline
tests need the normal worker, so while the option is set a push alone publishes
nothing. The deploy then publishes `src/offline/killSwitch.ts` as `sw.js`, and
each device, on its next visit online, removes the `study-shell-` caches,
unregisters the worker and reloads the page once. A learner's progress is in
`localStorage` and stays. Then fix the cause, remove the option and ship a
normal build.

## Deployment

Push to main runs lint, typecheck, unit tests and every browser test on
GitHub-hosted runners, some 15 to 20 minutes, builds the app and the old address's page and commits them to the branch
`site`, as `lallipall/` and `study/`, through
khe-homelab's shared `publish-site.yml`, pinned by commit; a failure stops the
deploy. The homelab looks at that branch every two minutes and serves it
([estate ADR-001](https://github.com/khelias/khe-architecture/blob/main/decisions/001-repo-per-product.md)).
Never commit to `site` by hand. While this repo's former homelab runner is
still registered, a fork PR's run is approved as the workspace `AGENTS.md` says
([estate ADR-023](https://github.com/khelias/khe-architecture/blob/main/decisions/023-agent-pushes-where-its-session-allows.md)
point 5).
A run finishes before the next starts, and only the newest waits; a fix that cannot wait goes out
with `gh workflow run deploy.yml -f skip_browser_tests=true`. No runtime server; backend and sync are ROADMAP
Phase 2.

What this repo publishes is also copied hourly to
the Cloudflare edge fallback ([estate ADR-016](https://github.com/khelias/khe-architecture/blob/main/decisions/016-static-fallback-at-the-edge.md)), which serves it when the
homelab is down, so it must be fit for a third-party host.

Automated writers
([estate ADR-007](https://github.com/khelias/khe-architecture/blob/main/decisions/007-automated-writers.md)): Renovate
automerges npm patch and minor updates of stable packages, 0.x patches of
devDependencies, GitHub Actions minor and patch updates, digests and pins
(`renovate.json`), and every merge to `main` deploys. An npm or Actions
update is raised only once its release is three days old. Lock file
maintenance is off (`renovate.json` says why).
The way back from a bad one is to revert its commit on `main` and push,
which redeploys the previous state.
