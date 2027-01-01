# Roadmap

**Status:** Living document, last revised 2026-09-25. Revise as reality informs the plan.

This roadmap turns the project from a **polished front-end showcase** into an **architecture reference project with a real product behind it**: a learning platform usable by both children (Estonian curriculum, grades 1–6) and adults (general knowledge, languages, refresher content), unified by a single persona-agnostic domain model.

The document is organized as:

1. **Vision & positioning** — the north star.
2. **Current state** — honest inventory of what exists today.
3. **Target domain model** — bounded contexts the work converges toward.
4. **Phases 0–6** — sequential, each with scope, non-goals, and exit criteria.
5. **Ambitions** — long-horizon directions the phases make possible, each tied to an existing asset.
6. **Open decisions** — questions to resolve before certain phases start.

---

## 1. Vision & positioning

Two goals carried together:

- **Product goal.** A learning platform where the same engine serves a 7-year-old practicing multiplication tables and an adult practicing Estonian river names. One app, one account model, two UX registers.
- **Reference goal.** A codebase that demonstrates, at a level an enterprise architect would accept, the decoupling of four concerns that commercial ed-tech routinely conflates:
  - **Skill** (what is being learned — e.g. multiplication 1–10, Estonian vocabulary A1)
  - **Mechanic** (how the player interacts — Math Snake, Balance Scale, Word Master)
  - **Content** (the data instances — which words, which facts, which problems)
  - **Meta-progression** (the collection / economy layer — theme unlocks, wallet, achievements)

Skill and content now live in `src/curriculum/` (Phase 1); meta-progression state is each learner's `meta` in `gameStore`. The roadmap's backbone is finishing that separation, then building real concerns (sync, auth, observability, content CMS) on top.

**What this is not:**

- Not a competitor to Duolingo, Lingvist, or Lumosity on scale.
- Not a SaaS with growth targets. The differentiator is **Estonian cultural and curricular content** plus **family + self-use bridge** — niche by design.
- Not an excuse to ship a hobby app with enterprise scaffolding. Every architectural layer must justify its existence against a real user concern. If it doesn't, it doesn't ship.

---

## 2. Current state

### What is solid

- Pure engine layer (`src/engine/`): `rng.ts`, `progression.ts`, `achievements.ts`, `stats.ts` — deterministic, testable, UI-independent, with CI coverage floors.
- Declarative game registry: each mechanic registers its bindings in `src/games/<mechanic>/register.ts`, `src/games/registrations.ts` imports them and `src/games/registry.ts` holds them. Extension pattern proven.
- TypeScript strict mode (`noUncheckedIndexedAccess`, no implicit `any`), ESLint with `no-explicit-any`, Prettier enforced in CI, colocated `__tests__/` throughout.
- State split: persistent `gameStore` + session `playSessionStore` in `src/stores/`.
- Persistence: `gameStore` persists to localStorage through zustand `persist`.
- i18n scaffolding live (`src/i18n/locales/{et,en}.ts`).
- CI/CD: GitHub Actions quality gate (lint / dead-code check / typecheck / format-check / unit / E2E / build) plus the deploy to lallipall.ee. See `.github/workflows/ci.yml` + `deploy.yml`.
- Playwright E2E safety net: smoke scenarios (menu load, category expansion, game navigation, balance-scale answer → stats), focused interaction tests for the high-risk mechanics, and vocabulary flows in both locales.
- Whole-game Playwright QA: every `GAME_CONFIG` game route now has a render smoke that fails on route errors, lingering loading state, `console.error`, or page exceptions.
- Manual full-game browser QA baseline of 2026-04-27 (§2.1): menu/modals plus all 23 game routes were opened in the in-app browser and each route received at least one real interaction. Immediate findings already fixed: Shape Dash hardcoded English strings, Shop/Level close aria labels, and Shape Shift drag anchoring/release.
- Gameplay screen refactored into container + pure view + modal host (`src/features/gameplay/GameScreen.tsx` + `GameScreenView.tsx`) with heavy side-effect orchestration extracted into named hooks (`useMathSnakeMovement`, `useGameScreenEffects`, `useUnlockedAchievementCopies`).
- ADRs recorded: [ADR-0001](docs/decisions/0001-bounded-contexts.md) (five bounded contexts), [ADR-0002](docs/decisions/0002-learner-profile.md) (persona-agnostic learner identity), [ADR-0003](docs/decisions/0003-codeql-insecure-randomness.md) (CodeQL insecure-randomness exclusion).
- `ARCHITECTURE.md` documents current shape; supersession by ADRs is explicit where relevant.
- Curriculum context (`src/curriculum/`) with `Skill`, `ContentPack<TItem>` and singleton registries; every binding declares its `skillIds`, and most a `contentPackId`. Generators own placement, shuffling and runtime state; question banks, scenes, words and stage specs live in curriculum. Three pack shapes: static single-pack (`getPackItems`), multi-locale (`getPackItemsForLocale`), and spec-pool packs for procedural math. Bindings that share a mechanic (`MECHANICS` in `data.ts`) collapse into one menu card with a pack picker (`PackPickerModal`), and `GameConfig.visualTheme` lets them diverge visually. The skill, pack and binding inventory is in [docs/qa/2026-05-19-content-pack-audit.md](docs/qa/2026-05-19-content-pack-audit.md).
- Learner context scaffolded (`src/learner/`) with `LearnerProfile`, `SkillMastery`, `MechanicPreference`, and a legacy game→skill migration map. `gameStore.learners[] + activeLearnerId` model multiple learners on one device; `activeLearnerProfile` is a derived mirror kept in sync by `commitActiveLearner`. Mechanic difficulty is read from `mechanicPreference[mechanicId].difficulty` (learner migration step 5f), skill challenge from `skillMastery[skillId].factsKnown` lifetime counters (they do not roll yet). `ProfileType` and the legacy `levels[profile][game]` cache are fully removed; generators receive only `level`, `learner`, and `context` (with optional `skillChallenge.factsKnown` for closed-set weakest-fact drilling; selection is by lifetime accuracy, not spaced in time, see §5 A1).

### What is debt

- **Skill ≡ Mechanic ≡ Content welding: paid down.** Content moved into curriculum in Slices 1–17, and `generators.ts` / `validators.ts` are gone (Phase 1.6). A new skill or pack for an existing mechanic is data only, proven by `math_snake` and `fact_drill`; a new mechanic still needs its folder, a `Problem` union member and i18n keys. Meta-progression rules moved to `src/meta/` in Phase 3 slice 1; its state (stars, owned themes) is per learner since Phase 1.7 Run 4.
- **No server.** No user identity beyond localStorage. No cross-device sync. No shared content distribution.
- **No error reporting.** Runtime errors are caught by the root React error boundary; production has only page counts taken in front of the site (estate ADR-061).
- **Collection layer is local only.** Stars buy hints and themes (Phase 3 slice 1); owned themes and the wallet live in `localStorage`, with no server sync and nothing to stop tampering.
- **Progression across games: there since Phase 1.7.** Every game plays in rounds with a level per three reached ones (Run 3), and across games go today's path of three (Run 6) and the camps, the raft's journey and the guests that grew out of it (`src/meta/`).
- **Economy semantics partly open.** The earned vs. spendable split shipped 2026-04-27; the free star top-up in `ShopModal` stays until real purchases exist, and hint pricing against learning is unsettled.
- **Content-pack depth resolved (Phase 1.5 closed 2026-05-19).** Registry has 23 skills, 28 packs, 34 game bindings. All 28 packs carry an explicit owner-decision in [docs/qa/2026-05-19-content-pack-audit.md](docs/qa/2026-05-19-content-pack-audit.md): 19 authored packs marked "OK" or "OK; copy-reviewed", 8 DSL-spec pools marked "DSL-spec OK", 1 (`math.geometry_shapes.shape_shift_puzzles`) marked "OK; expand-recommended" (25 puzzles, ~30 is the future target but does not block Phase 2).

---

Since 2026-12-31 a parent can let the game send one nameless line a round ([ADR 0010](docs/decisions/0010-what-is-played.md)). After 30 days the numbers are read, and under 100 rounds the sending is proposed for removal.

## 2.1 Full-game QA baseline — 2026-04-27

This baseline is the first point where the project can be evaluated as a whole product rather than as a set of migrated mechanics.

**Environment.** Codex in-app browser, local Vite dev server at `http://127.0.0.1:5173/study/`, narrow mobile-like viewport, Estonian locale.

**Coverage.**

- Menu, settings, stats, achievements, shop, tutorial, and favorites editor.
- All 23 registered game routes.
- One real browser interaction per game route.
- Console-error capture through the browser pass and Playwright E2E.
- Local visual artifacts under `/tmp/study-game-qa/`: first-render contact sheet, post-interaction contact sheet, and `interact-results.json`.

**Outcome.** No route failed to render, no unknown-game route appeared, no generic app error appeared, and no captured runtime console error remained after fixes.

**Immediate fixes shipped from the pass.**

- Shape Dash UI and canvas labels now use locale strings instead of hardcoded English.
- Shape Shift drag now keeps the piece centered under the pointer and drops reliably after the pointer leaves the tray.
- Shop and level selector close controls now expose generic close labels instead of the statistics-modal label.
- Shape Shift now has first-session target shadows and puzzle names, rectangular piece footprints, bounds tests for authored targets, same-shape interchangeable snap/validation, and persistent content-pack exposure history to reduce repeated puzzles.

**Product-quality items from the baseline** (Phase 1.5 closed 2026-05-19; the last row, P2, closed 2026-09-25).

| Priority        | Area                | Decision / work                                                                                                                                                                                                                                                                                                                                                   |
| --------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Done 2026-04-27 | Regression coverage | Focused interaction E2E now covers Shape Shift drag/drop, Shape Dash jump/run, BattleLearn question modal + answer, one standard answer-card game, and Picture Pairs after peek.                                                                                                                                                                                  |
| Done 2026-04-27 | Economy semantics   | Stars are now split into spendable balance vs. lifetime earned stats. Hearts cost 10 stars each, max at 5, and temporary free star top-up remains available until real purchases.                                                                                                                                                                                 |
| Done 2026-04-27 | Shape Shift UX      | First pass shipped: puzzle names, target shadows, rectangular piece footprints, compatible-piece snap/validation, and played-content history. Continue content-quality curation.                                                                                                                                                                                  |
| Done 2026-04-27 | Shape Dash UX       | Compact portrait playfield, dedicated jump button, later first gate, vertical jump-height gates, forgiving star hitboxes, safer spawn corridors, and content-pack play history.                                                                                                                                                                                   |
| Done 2026-09-25 | Stats/achievements  | Locked cards readable since 2026-05-12 (no grayscale, darker border and badge). Stats and shop now share one star vocabulary (ET "Tähtede saldo" / "Kokku teenitud tähed"), the lifetime card is neutral instead of a second wallet, the achievements tile shows unlocked / total, and achievement descriptions use current game titles.                          |
| Done 2026-05-19 | Content packs       | Audit in [docs/qa/2026-05-19-content-pack-audit.md](docs/qa/2026-05-19-content-pack-audit.md) (28 packs, 0 shallow warnings). `language.spatial_sentences.scene_pack` expanded 8 → 20 scenes; `math.geometry_shapes.shape_shift_puzzles` 20 → 25, with ~30 an optional follow-up.                                                                                 |
| Done 2026-09-25 | Standard games      | Richer feedback done 2026-05-12: wrong-answer callouts in Word Builder, Syllables, Letter Match, Sentence Logic and Unit Conversion, and the correct symbol in Compare Sizes. Short inline task prompts now in all six: Word Builder, Letter Match, Unit Conversion and Compare Sizes got one in the Syllables pattern (a line between the task and the answers). |

The conclusion at the time: **Phase 1 was architecturally close, but a Phase 1.5 product-quality pass had to happen before backend/auth/sync**, or the backend would preserve and sync unclear product semantics. That pass closed on 2026-05-19.

---

## 3. Target domain model

Five bounded contexts. Each should own its types, tests, and (eventually) server tables. No cross-context imports except via explicit, narrow interfaces.

```
┌─────────────────────────────────────────────────────────────────┐
│                        Learner Context                          │
│  LearnerProfile   —  id, displayName, schoolStage?, persona,    │
│                      skillMastery[], preferences                │
│  SkillMastery     —  skillId, level, lastPlayed, rollingStats   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Curriculum Context                          │
│  Skill            —  id, name, taxonomy (grade/level/subject),  │
│                      prerequisites[], compatibleMechanics[]     │
│  ContentPack      —  id, skillId, locale, version, items[]      │
│  ContentItem      —  skill-specific payload (e.g. {a:7,b:8,op}) │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Gameplay Context                           │
│  GameMechanic     —  id, supportedSkillTypes[], view component  │
│  PlaySession      —  profileId, mechanicId, skillId, contentRef,│
│                      startedAt, events[], outcome               │
│  AdaptiveEngine   —  (skillMastery, sessionEvents) → difficulty │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Meta-progression Context                     │
│  Wallet           —  stars, (future: gems, subscription credit) │
│  Inventory        —  ownedThemeIds[], ownedCosmeticIds[]        │
│  UnlockCatalog    —  themes, cosmetics, with price + rarity     │
│  Achievement      —  (unchanged from today)                     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Entitlement Context                         │
│  Tier             —  free | premium | family                    │
│  FeatureFlag      —  per-feature gate                           │
│  Paywall          —  rule → allow | block | deferred            │
└─────────────────────────────────────────────────────────────────┘
```

Key point: a `Game` is no longer a primary entity. What the registry registers is a **binding** — `{ mechanic, compatibleSkills, defaultContentPack }`. The same Math Snake mechanic serves multiplication for a second-grader and percentages for an adult, purely by swapping skill + content.

---

## 4. Phases

Each phase is **self-contained**: stopping after any of them leaves the project in a better state than before. No phase depends on a later phase.

### Phase 0 — Foundation & debt paydown (done 2026-04-23)

**Goal.** Put the project in a shape where Phase 1's refactor is safe.

**Scope.**

- Decompose `GameScreen.tsx` into `GameScreenContainer` (state wiring) + `GameScreenView` (pure props) + one modal-host component. Target <200 LOC per file.
- Add explicit `typecheck` npm script (`tsc --noEmit`), run in CI before build.
- Add Prettier, enforce via ESLint plugin; single pass over repo.
- Create `docs/decisions/` directory. Write **ADR-0001: Bounded contexts of the learning platform** (the diagram in §3 above, the reasoning behind it, alternatives rejected).
- Write **ADR-0002: Persona-agnostic learner model** — deprecate age-tier `Profile` in favor of `LearnerProfile` with optional `ageHint` and persona-driven UX register.
- Add Playwright (or Cypress) with three E2E flows: load the learner-progress menu, play one round of a representative game, earn stars. These become the refactor safety net.

**Non-goals.**

- No domain-model code changes yet. Only ADRs and safety net.
- No backend work.

**Done when.**

- CI runs `lint`, `typecheck`, `test`, `e2e`, `build` — all green.
- ADR-0001 and ADR-0002 merged.
- `GameScreen.tsx` split and passing all tests at the new structure.

**Estimate.** 1–2 weeks calendar (evening work).

---

### Phase 1 — Skill × Mechanic × Content decoupling (done)

**Status.** Done. Every listed content file was migrated in Slices 1–17 and no longer exists; `skillGoldenPath.test.ts` covers every skill. Since Phase 1.6 the bindings live in `src/games/<mechanic>/register.ts`, and `MECHANICS` also covers `word_cascade` and `battlelearn`. Packs are typed TypeScript modules, not JSON files.

**Goal.** Introduce the `Skill` and `ContentPack` entities; migrate existing games so that content is data, not code.

**Scope.**

- Define types for `Skill`, `ContentPack`, `ContentItem` in a new `src/curriculum/` directory.
- Migrate existing inline content (`constellations.ts`, `puzzles.ts`, `syllableWords.ts`, `sentenceTranslations.ts`, `generators.ts`) into ContentPacks, versioned, locale-tagged.
- Introduce `LearnerProfile`, `SkillMastery`, and (added in Phase 5) `MechanicPreference` types. Effective level resolution reads from `LearnerProfile` (specifically `mechanicPreference[mechanicId].difficulty` after the Phase 5 axis split), not from the old difficulty-tier `ProfileType`.
- `registrations.ts` entries become bindings: each game declares optional `skillIds` and `contentPackId` on the registry entry, plus an optional `mechanic` field on `config` for multi-binding mechanics (`math_snake`, `fact_drill`). Runtime resolves the pack via `getPackItems` / `getPackItemsForLocale`.
- Update `ARCHITECTURE.md` section _Game Data_ to describe the new model. Leave a migration note pointing to ADR-0001.
- Tests: every `Skill` must have at least one golden-path test asserting that its content flows into at least one mechanic without error.

**Non-goals.**

- No backend. Content packs ship as JSON files imported at build time.
- No new games. No adult content yet. No theme collection yet.
- No account system — `LearnerProfile` stays in localStorage.

**Done when.**

- Adding a new skill (e.g. `multiplication_1_10`) to the platform is a data-only change: create a ContentPack JSON, reference it in one registration binding. No engine or component code touched.
- All current games still playable, still passing their tests.
- Coverage on engine holds or improves.

**Risks.**

- Scope creep. The temptation will be to "finally fix" unrelated code while touching every file. Resist — that's Phase 0's job.
- Migration loss. A mistranslation from the old data shape to `ContentPack` breaks a game silently. Mitigated by the E2E tests added in Phase 0.

**Estimate.** 3–4 weeks calendar.

---

### Phase 1.5 — Product QA, game quality, and content depth (closed 2026-05-19)

**Goal.** Turn the now-decoupled architecture into a cohesive, testable learning product before investing in server-side sync.

This phase is inserted after the 2026-04-27 full-game browser QA. It does not change the target bounded contexts; it hardens the current local-first product so Phase 2 does not lock in unclear economy, stats, onboarding, or content decisions.

**Scope.**

- Expand E2E from route-render smoke to interaction smoke for the highest-risk mechanics:
  - Shape Shift drag/drop
  - Shape Dash jump/run
  - BattleLearn question modal + answer
  - one standard answer-card game
  - one memory-card game after the peek phase
- Settle the economy model in code and copy:
  - lifetime earned stars vs. current spendable stars
  - heart recovery and heart purchase rules
  - whether free star purchase exists only in development
  - how paid hints relate to learning, not just spending
- Redesign first-session clarity for Shape Shift and Shape Dash:
  - Shape Shift: visible goal/outline affordance, clearer drag target, and a first-piece success path
  - Shape Dash: portrait strategy, canvas sizing, and gate explanation
- Review achievements and stats as one system:
  - contrast of locked achievements
  - legacy uppercase/internal game names in achievement descriptions
  - stats labels for current vs. lifetime values
- Audit the content packs, and which of them need more authored content: [docs/qa/2026-05-19-content-pack-audit.md](docs/qa/2026-05-19-content-pack-audit.md)
- Normalize the per-game UI baseline:
  - consistent task prompt placement
  - consistent success/error feedback intensity
  - no mobile overlap between header, badges, hints, and game controls

**Non-goals.**

- No backend or account work.
- No new major game mechanics.
- No real payment or entitlement gating.
- No content CMS. Pack audit may create structured metadata, but packs remain in-repo.

**Done when.**

- Manual full-game QA has a [repeatable checklist](docs/qa/full-game-qa-smoke-prompt.md) and current screenshot artifacts.
- E2E catches at least one meaningful interaction per high-risk mechanic, not just first render.
- Economy copy and store fields are internally consistent.
- Shape Shift and Shape Dash have clear first-session flows on mobile.
- Every content pack has an explicit audit row and an owner decision: "enough for now", "expand", "merge", or "replace".

**Estimate.** 1–2 weeks calendar.

---

### Phase 1.6 — Per-mechanic folder colocation (done 2026-09-12)

**Goal.** Deliver the ADR-0001 implied target where adding a new mechanic is "one folder", not six central-file edits.

**Status.** Complete. All 19 mechanics own `src/games/<mechanic>/`, and
`generators.ts` and `validators.ts` are deleted (31395c2, 2026-09-12): each
generator and validator travels in its mechanic's `register.ts`.
`registrations.ts` is the curriculum side-effect import plus one
`import './<mechanic>/register';` line each. Adding a new mechanic now touches
the new folder, the `data.ts` config import and `GAME_CONFIG` entry, one
`registrations.ts` import, the `Problem` union in `types/game.ts`, and keys in
`et.ts` / `en.ts`.

**Why.** Phase 1's "Done when" said "Adding a new skill is data-only". That is true for adding a new pack/binding to an _existing_ mechanic (math_snake +1 variant, battlelearn multiplication). It is NOT true for adding a new mechanic from scratch: before Phase 1.6 that touched `GAME_CONFIG` in `data.ts`, `Generators` in `generators.ts`, `validators.ts`, `registrations.ts`, `types/game.ts`, both i18n locales, and the gameViews folder. The honest summary is six central-file edits plus two new files. ADR-0001 implicitly targeted a per-mechanic folder; Phase 1 never enforced it. Phase 1.6 finishes that work.

**Pattern (proven 2026-05-20 on `balance_scale`).** Each mechanic owns `src/games/<mechanic>/`:

```
src/games/balanceScale/
  config.ts        BALANCE_SCALE_CONFIG: GameConfig
  generator.ts     generateBalanceScale(level, rng) -> BalanceScaleProblem
  validator.ts     validateBalanceScale: AnswerValidator
  View.tsx         BalanceScaleView component
  register.ts      side-effect: gameRegistry.register({...})
  __tests__/       colocated tests (existing tests stay wherever they sit)
```

Central files after the migration:

- `data.ts` imports each `<mechanic>/config.ts` into `GAME_CONFIG`.
- `generators.ts` and `validators.ts` are deleted; each `register.ts` imports its mechanic's generator and validator.
- `registrations.ts` has one `import './<mechanic>/register';` line per mechanic and no per-mechanic register block.

The Problem-type union in `types/game.ts` stays central — moving its members out breaks the discriminated union shape. A shared palette in `src/games/themes.ts` broke the `data.ts ⇄ <mechanic>/config.ts` cycle until the family shell removed the per-game colours (690af2a).

**Subtasks (one per mechanic).** Each subtask = create folder + move 4-5 files + update central files + verify quality gate. Expected effort: ~15-30 min per mechanic depending on size.

- [x] `balance_scale` (prototype, 2026-05-20)
- [x] `time_match`
- [x] `compare_sizes`
- [x] `memory_math` (Haraka summad)
- [x] `pattern` (Laulurong)
- [x] `unit_conversion`
- [x] `word_builder`
- [x] `word_cascade` + `word_cascade_long`
- [x] `syllable_builder`
- [x] `letter_match`
- [x] `picture_pairs` (Haraka mälumäng)
- [x] `sentence_logic`
- [x] `star_mapper`
- [x] `robo_path`
- [x] `shape_shift`
- [x] `shape_dash`
- [x] `math_snake` family (6 bindings sharing one engine)
- [x] `fact_drill` family (8 bindings sharing one engine + the BattleLearn question helpers)
- [x] `battlelearn` family (3 bindings)

**Non-goals.**

- No backend, no new mechanics, no content changes during this phase.
- Don't touch i18n locale layout — keys stay in `et.ts` + `en.ts` (the type-safe key system requires central files).
- Don't move the Problem-type union out of `types/game.ts`.

**Done when.**

- Every mechanic has its own `src/games/<mechanic>/` folder.
- `generators.ts` and `validators.ts` are deleted (the first target kept a thin `Generators` map; 31395c2 removed it).
- Adding a new mechanic from scratch touches the new folder plus the central lines listed under Status.
- 549+ tests, lint, lint:dead, format:check, build green throughout.

---

### Phase 1.7 — Game feel, rounds and progression

**From 2026-12-26 on** each game's own next steps, and the order the games are taken in, are in [`docs/games/`](docs/games/README.md); the runs below are how they came to be as they are.

**Goal.** Games a child wants to come back to: each game plays in rounds with a visible goal and an end that says what was earned, progress grows inside each game and across games, and the feedback for right, wrong, a lost life and a level-up is a moment of its own. Ordered before Phase 2 because syncing a progression that does not exist is the wrong order. Plan: khe-meta `plans/study-game-feel-and-progression.md`.

**Scope.**

- Run 1 (done 2026-10-23): fix the defects inside the games (snake scoring, fact drill reset, BattleLearn cells, unreachable pack stages, double taps, Time Match labels, achievements, descriptions, dead code), add the missing E2E, and play every menu entry for a written product audit: [`docs/qa/2026-10-23-product-audit.md`](docs/qa/2026-10-23-product-audit.md).
- Run 2 (done 2026-10-24): design with the operator, decided in [ADR 0005](docs/decisions/0005-rounds-and-progress-per-learner.md): rounds of about eight tasks with three lives of their own, a level per three rounds that reach their goal, stars, achievements, records and themes per learner, today's path of three rounds with a streak and a sticker album, a parent's focus behind a PIN, quiet feedback in place, and quizzes where the answer moves something (a raft for math, a squirrel for language).
- Run 3 (done 2026-11-20): rounds and their lives in every game, the level rule and the earned-level selector, one end screen, the device hearts gone; a reached round gives stars.
- Run 4 (done 2026-11-28): stars, achievements, records, stats and owned themes per learner, five to eleven stars per reached round against themes of 30 to 90, the free stars behind a demo switch, BattleLearn's star and heart cells paying out.
- Run 5 (done 2026-11-28): the feedback layer and its sounds in place: right and wrong marked on the answer, the right one shown after a wrong one, a lost life in the bar, a streak line, a star flying to its counter, achievements and a level-up on the end screen, and no centre toasts or blocking sheets.
- Run 6 (done 2026-11-28): today's path of three rounds above the picker, a sticker for each round reached, the streak of finished days, the album page, and the parent's focus behind a PIN in settings; a forgotten PIN clears only the PIN and the focus.
- Run 7 (done 2026-11-28): Kaalud, Arvude võrdlemine, Mõõtühikud and Kellamäng on a raft that crosses a river a buoy per right answer, Kaalud with a new rule every few levels, and Mõõtühikud on one level scale.
- Run 8 (done 2026-12-24): the math board and arcade games and the memory games grow the same way. Numbrimadu, the snake, is done (2026-12-05): the answers lie on the board as apples, the snake crawls by itself and is steered by swipe, pad or keys, in the Nupukas forest look ([ADR 0007](docs/decisions/0007-immersive-play-area-and-webgl.md)). Laevade uputamine and Kujundite jooks are done too (2026-12-23), with new rules in the lit world; the run got five stretches that play differently and a nest that fills from round to round the same day. Two of Run 7's raft games got new play in the lit world as well: Arvude võrdlemine is Kiirem kui harakas, a race with a magpie, Kellamäng is Päev kellaga, where turning the hands makes the day happen, and Mõõtühikud is Sild, where logs marked in mixed units make a bridge of the exact length; with it the raft of Run 7 is gone. Mustrirong is Laulurong (2026-12-24), whose train sings its pattern. The memory games are Haraka mälumäng and Haraka summad (2026-12-24), pairs under heaps of leaves against a magpie. Numbrimadu is new again the same day: a snake that crawls smoothly after a finger over a lit meadow, with sums, numbers to put together and rows to eat in order.
- Run 9 (done 2026-12-24): the squirrel for the language quizzes. Sõnameister, Silbimeister and Tähedetektiiv are done (2026-12-23): they lay blocks under the squirrel's oak, which it climbs a bough per right answer. Lausedetektiiv became Peitus the same day, a hide and seek with a fox. Their levels bring new rules since 2026-12-24: a gap in the alphabet, a syllable too many, spelling, and places told by "not", "before" and "now".
- Run 10 (done 2026-12-24): the logic games and Word Cascade grow, and Run 1's ladder of two tracks is gone, each game on one order of levels. Sõnakosk is done (2026-12-24): a squirrel catches the letters of a word from the leaves that fall from its oak. Tehtesprint is a race against animals, each faster than the one before, and Roborada mends its cards, says where they lead, and meets ice, keys and a robot that turns itself (2026-12-24). Kujundaja builds figures of blocks that come alive, their mirror images and copies (2026-12-24); with it no old play area is left. The star game's part (hints clear of undo, drawing from memory only after tracing, the level order) is done by Tähistaevas.

**Non-goals.**

- No backend or sync (Phase 2), no real payments (Phase 6), no adult register (Phase 5).
- No new games.
- No voice for children who cannot read yet, no story world, and no parent's view of skills: each comes after Phase 1.7.

**Done when.**

- Every game plays in rounds.
- A journey across games exists.
- The defects left in the [product audit](docs/qa/2026-10-23-product-audit.md) are closed. It played the games as they were before they were made anew; what each one lacks now is on its page in `docs/games/`.

---

### Phase 2 — Backend, auth, sync

**Goal.** Server-backed learner profiles with cross-device sync.

**Scope.**

- **Stack: TypeScript/Node with Postgres** (decided 2026-09-28, [ADR 0006](docs/decisions/0006-backend-in-typescript-on-node.md)). Last-write-wins sync is a thin layer over storage, and the server can share the TypeScript engine with the frontend, for example to validate a wallet change with the same code the client runs. It stands on what every server of the estate shares: the image platform ([estate ADR-008](https://github.com/khelias/khe-architecture/blob/main/decisions/008-container-images.md)), the JWT contract and OpenAPI as the API contract.
- Server modeling only the Learner, Curriculum (read-only from packs), and Gameplay contexts at this stage. Meta-progression stays local until Phase 3.
- Auth: the app does no login; it verifies a JWT from an edge issuer (Cloudflare Access now, Authentik over OIDC later) and owns authorization, per [estate ADR-004](https://github.com/khelias/khe-architecture/blob/main/decisions/004-app-backend-and-identity.md) (Accepted 2026-10-17). This sync is the first backend on the homelab whose data must not be lost (point 1 there); `khe-trips` builds none, since its trips are edited in TREK. A learner has no e-mail, so a learner's device is paired once by a parent with a family phrase and gets a device credential from the backend, per [estate ADR-038](https://github.com/khelias/khe-architecture/blob/main/decisions/038-a-childs-device-is-paired-once-by-a-parent.md); the pairing code moves into a shared package from khe-stories, where it is written first.
- Sync model: last-write-wins per field, server clock authoritative. Offline writes queue in localStorage and flush on reconnect; the persistence seam between `gameStore` and the server is designed here, against the real API.
- Deploy: an image built in CI and pinned in khe-homelab per estate ADR-008, added to the `services/apps/games/` stack. Postgres as a container, not shared with Immich (isolation). Exposed via NPM + Cloudflare Tunnel at `study.khe.ee` (or `study-api.khe.ee` for the API specifically).
- Observability baseline: structured logs picked up by Alloy into the existing Loki/Grafana, a health endpoint wired into Uptime Kuma.

**Non-goals.**

- No real-time multiplayer.
- No CRDT / fancy conflict resolution. Last-write-wins is explicitly sufficient for a single-player learning game.
- No content CMS. Content packs still ship in the client bundle at this stage.

**Done when.**

- A learner profile created on one device is visible on a second device within seconds of login.
- Losing the backend (deliberately stopped) leaves the app playable offline; reconnection syncs.
- Server exposes a typed OpenAPI (or equivalent) contract versioned in the repo.
- New service in khe-homelab is monitored (Uptime Kuma + autoheal healthcheck) and backed up (`backup.sh`).

**Risks.**

- Auth infrastructure is the rabbit hole. Keeping login at the edge (ADR-004) is what keeps it out of the app.
- The Postgres schema for `SkillMastery` with rolling stats can grow unbounded. Cap rolling windows; plan for archival early.

**Estimate.** 3–4 weeks calendar.

---

### Phase 3 — Collection & economy (themes)

**Goal.** Deliver the meta-progression the product vision depends on: earn stars, unlock themes, apply them to the app.

**Scope.**

- New bounded context: `src/meta/` with `Wallet`, `Inventory`, `UnlockCatalog`, `ThemeCatalog`.
- Theme application layer: a ThemeProvider that swaps CSS custom properties (color palette, background art reference, optional particle/decoration slot). Themes are data, not code.
- Asset pipeline: each theme is a folder `src/meta/themes/<id>/` (`theme.json` + art), bundled through `import.meta.glob` so loading is synchronous and every theme is validated by a unit test. CDN + dynamic loading only if bundle size becomes a real problem.
- Shop UX: a gated screen where a learner spends stars on themes. Introduce rarity and cost tiers, not for monetization yet but to make collection meaningful.
- Launch with 6–8 themes: 3 "kid" aesthetics (e.g. meri, metsaloomad, kosmos), 3 "adult" aesthetics (e.g. puhas minimalism, kohvi-sooja, skandinaavia), 2 seasonal or unlock-only.
- Server-side: `Inventory` syncs via Phase 2 backend. `Wallet` is authoritative server-side to prevent trivial tampering.

**Non-goals.**

- No real payment. Themes are earned, not bought with money, until Phase 6.
- No user-generated themes.
- No theme trading or social features.

**Done when.**

- A learner can earn, spend, own, and apply themes. Inventory persists and syncs.
- Theme changes are instant and don't require a reload.
- Adding a theme is a content change (JSON + asset drop), not a code change.

The local economy rules (what stars and hearts are for, refills, the free top-up) move to Phase 1.7; this phase keeps server sync, the authoritative wallet and more themes.

**Status (2026-09-25).** Slice 1 shipped, local only: `src/meta/` holds the theme catalog, validation and purchase/apply rules as pure functions; `gameStore` keeps `ownedThemeIds` (device-scoped, like `stars`) and the applied theme is per learner in `preferences.theme`. The shop sells three kid themes (meri 30, metsaloomad 60, kosmos 100 stars) next to the default Klassikaline; buying applies at once, owned themes can be switched any time, and the theme colours the menu and the game-screen background. Open: server sync and an authoritative wallet, adult and seasonal themes, moving wallet and inventory state out of `gameStore`, the particle/decoration slot. The free star top-up in the same modal makes themes free in practice until it is removed. Since Phase 1.7 Run 4 (2026-11-28) stars and owned themes are per learner, kosmos costs 90 and the top-up shows only behind the demo switch in settings.

**Estimate.** 2–3 weeks calendar.

---

### Phase 4 — Content CMS & curriculum alignment

**Goal.** Decouple content authorship from release cadence; align core skill packs to the Estonian national curriculum (põhikooli ainekava) for grades 1–6.

**Scope.**

- Server-side content storage — packs versioned, profiles pin a pack version, upgrade is explicit. Built-in editor UI is a stretch; JSON-schema-validated files served from the backend are sufficient to start.
- Taxonomy: map every `Skill` to one or more curriculum nodes (subject → grade → topic → subtopic). Schema documented, not invented per pack.
- Delivery: packs fetched over HTTP with caching, not bundled in the client. Offline mode keeps last-fetched pack available.
- Migration: the packs shipped in Phase 1 are the seed content for Phase 4's server-side catalog.
- New skill coverage target: at least one complete pack per mandatory primary-school subject area (matemaatika, eesti keel, loodusõpetus, inimeseõpetus) at grade 1–3 level, pilot only.

**Non-goals.**

- No external authoring tool integration (Contentful, Strapi etc.) — out of scope for a homelab reference.
- No school-facing admin (teachers, classrooms, reports) — that's a separate product.
- No AI-generated content at this stage (Phase 6+ stretch).

**Done when.**

- Releasing new content (new skill or new pack version) is a server-side change only; clients pick it up on next session start.
- At least one curriculum-aligned pack per target subject, peer-reviewed against the ainekava document.

**Estimate.** 3–4 weeks calendar.

---

### Phase 5 — Adult UX register & content

**Goal.** Activate the platform's second persona. Adult users are first-class citizens of the same codebase, not a parallel app.

**Scope.**

- Second UX register (theme + typography + motion scale), chosen by persona on profile creation. Mechanics identical; chrome different.
- Adult-targeted content packs: Eesti jõed, Eesti ajalugu (tähtsamad sündmused), grammatika (käänded, pöörded), vanasõnad, üldteadmised. Start small — two or three well-crafted packs beat ten shallow ones.
- Content selection UI for adults: no "choose a game" menu; instead "what do you want to practice today?" — entry point is the `Skill`, mechanic is the engine's call.
- Session cadence for adults: shorter, sharper, spaced-repetition-flavored — longer intervals between the same skill, smaller sessions. Implementation is a parameter of `AdaptiveEngine`, not a new engine.

**Non-goals.**

- No separate product brand. Same app, same domain.
- No corporate / tööandja features (dashboards, team leaderboards). Consumer-first.

**Done when.**

- A freshly created adult profile completes a meaningful first session in under 3 minutes, with no UI text that reads as infantilizing.
- At least three adult-targeted content packs live.

**Estimate.** 3–4 weeks calendar.

---

### Phase 6 — Production hardening & paywall reality

**Goal.** Make the project genuinely production-grade. Introduce entitlement in a form that is showcase-truthful, not performative.

**Scope.**

- **Observability.** OpenTelemetry end-to-end (frontend → backend → database), metrics exported to the Prometheus khe-homelab runs since 2026-11-29 (host metrics so far), traces to a local Tempo/Jaeger, logs to Loki. Dashboards in the existing khe-homelab Grafana, logs through its Loki and Alloy.
- **Error tracking.** Self-hosted GlitchTip or similar. Route frontend + backend errors.
- **Paywall activation.** Add one feature flag and actually gate it (e.g. `export_data`; multi-learner already ships ungated). Implement the gate end-to-end with a mock payment flow (no real Stripe charge). Document the full path in an ADR.
- **Rate limiting + abuse protection.** Per-profile session caps, per-IP request rate limiting at the reverse proxy.
- **Backup story.** Postgres logical dump nightly into the existing `backup.sh` tarball. Restore-from-backup tested at least once.
- **Performance budget.** Documented budget for first paint and time-to-playable. Monitored.
- **Public architecture page.** A public `/architecture` route on the site rendering the ADRs and a live system diagram. This is where the project stops being "a game" and starts being "a reference project with a game in front of it".

**Done when.**

- An outage of the Postgres container is caught by Uptime Kuma and announced to Telegram within minutes.
- A frontend runtime exception in production shows up in the error tracker with source maps and user context (pseudonymous).
- The paywall blocks what it says it blocks; the mock payment flow correctly toggles the feature.
- The project can be shown to an interviewer as a reference project and survive scrutiny.

**Estimate.** 3–5 weeks calendar.

---

## 5. Ambitions

The phases say what gets built next. This section says what the platform could become if they work, and which of today's assets make that plausible. These are directions, not commitments: none carries an estimate, and none is scheduled until it becomes a phase with exit criteria. None requires lifting a §7 exclusion; where one comes close, the text says so.

Ordered by how directly each one proves the reference goal in §1.

### A1. Adaptive learning engine

**What.** The engine, not the menu, decides what to practice next. Per learner it keeps a mastery estimate per skill and per fact (knowledge tracing, e.g. Bayesian Knowledge Tracing or an Elo-style rating), schedules reviews by elapsed time (spaced repetition that models forgetting), and picks the next skill, content item and mechanic itself. The menu stays for free play; a "practice now" entry is the adaptive path. Phase 5 already asks for this for adults ("entry point is the Skill, mechanic is the engine's call"); the ambition is to make it the default path for every persona. No teacher or classroom is involved, so §7 is untouched.

**Why here.** It is the strongest proof of the reference goal: a mastery model per skill that can choose between mechanics only exists because Skill, Mechanic and Content are separate. What is already in the code:

- `LearnerProfile.skillMastery[skillId]` holds `rollingStats` (attempts, correct, average response time) for every skill, and `factsKnown[factKey]` (the same plus `lastSeen`) for the six closed-set skills listed in `src/learner/skillClassification.ts`.
- Every answer through `useAnswerHandler` calls `recordSkillAttempt`, and the session-level `updateAdaptiveDifficulty`, with the same response time measured from `problemStartedAt`. `LEGACY_GAME_SKILL_IDS` maps all 34 bindings to their skills, and a coverage test keeps it in step with the registry.
- `pickWeakestFact` in `src/engine/factDrill.ts` (70% weakest or unseen / 30% retention) already steers Fact Sprint and Math Snake toward weak facts.
- `Skill.prerequisites` is declared on seven math skills and read by nothing yet: a skill graph waiting for a consumer.
- Several skills already have more than one mechanic (multiplication 1–10 has a snake, a Fact Sprint and a BattleLearn binding), so "the engine picks the mechanic" has real choices to make.

What is missing: the stats are lifetime counters (the "rolling" stats never roll), so a mistake from months ago weighs as much as one from today; `lastSeen` is written but never read, so current selection is weakness-weighted, not spaced in time; and no individual attempt is stored, so no model can be fitted or checked against history.

**First measurable step.** Local only, closed-set skills only. (1) Persist a capped per-learner attempt log (skill, fact key, correct, response time, timestamp, binding) next to `skillMastery`; this is also the first real piece of `PlaySession.events[]` from §3. (2) Add a pure recall model in `src/engine/` that uses time since last exposure, behind the same interface as `pickWeakestFact`. (3) Replay logged attempts and compare how well the new model and the current lifetime-accuracy heuristic predict the next answer (log-loss or calibration), as a tested diagnostics report. The step is done when the model beats the heuristic on real logged play, not when it ships.

**Waits for.** Nothing for the local slice. Cross-device mastery needs Phase 2 sync, and the Phase 2 risk about capping rolling windows applies to the attempt log too. Open-set skills (vocabulary, sentences, geometry) have a per-item key with the last miss since 2026-12-24 (`LearnerProfile.seen`).

**Risk and cost.** The scarce input is data, not code: a family-sized learner base yields thin logs, so the model has to stay simple with sensible defaults rather than fitted per learner. A picker that is right on paper can feel repetitive to a child, so mechanic choice must respect `mechanicPreference` and enjoyment, not only mastery. The failure mode is drifting into a general tutoring system; the closed-set slice is deliberately narrow. Medium effort for the local slice, large for the full engine.

### A2. Measured learning effect

**What.** A standing, evidence-backed answer to "does playing this make anyone better at the skill?". On the device: a learning curve per closed-set skill (accuracy and response time on the same facts over days), shown as a read-only card in the stats screen. Across learners, only if a sample exists: an aggregate write-up with its method, published next to the ADRs on the Phase 6 `/architecture` page.

**Why here.** Ed-tech rarely shows its effect with a method anyone can inspect; a reference project that does is unusual. Closed-set facts (multiplication, division, time reading) are measurable without judging free text: the same fact returns, and response time falling while accuracy holds is a common fluency signal. A read-only progress summary is explicitly allowed by §7, so the on-device part needs no exclusion revisited.

**First measurable step.** On top of A1's attempt log, a pure function that turns the log into per-fact curves, plus one stats card per closed-set skill showing first-week vs. latest-week accuracy and median response time for the facts seen in both. No data leaves the device.

**Waits for.** A1's attempt log. The aggregate part waits for Phase 2, an explicit opt-in, and a privacy review: this is children's learning data, and today the only telemetry is page counts (estate ADR-061) and the rounds a parent allows (ADR 0010).

**Risk and cost.** Without a control group and with few learners, this shows practice effects, not causal learning gains, and any write-up has to say so. The on-device card is cheap. The aggregate is expensive in consent, privacy and statistical care, and may never reach a sample worth publishing; that outcome is acceptable, because the local curves are useful on their own.

### A3. Open Estonian curriculum content

**What.** Publish the curriculum layer as an openly licensed dataset: every skill with its taxonomy and prerequisites, every authored pack with its version, locale and learning-outcome metadata, and a JSON Schema per pack shape, so teachers, other apps or researchers can reuse the content without the games.

**Why here.** Estonian curricular and cultural content is the differentiator named in §1, and structured, versioned, machine-readable Estonian practice content for primary school seems scarce (unverified; not surveyed). The packs were built for this: `ContentPack` is documented as JSON-serializable for a later CMS move, packs carry a semver `version`, skills carry `taxonomy` (subject, grade) and `prerequisites`, and `buildCurriculumAuditReport()` already walks the whole registry. Some packs are hand-authored language data with value outside the games, such as the spatial-sentence scenes with hand-written Estonian case forms and the copy-reviewed vocabulary packs.

**First measurable step.** A build-time export of skills and authored packs to JSON with a schema per pack shape and a stated content licence, validated in CI. Done when the exported files validate against their schemas and load back into the registry with the existing pack tests passing.

**Waits for.** A licensing decision: the repo is all rights reserved since 2026-12-27, since the app is to be sold, so an open dataset would need a licence of its own, more commonly a Creative Commons one, and a decision that giving the content away suits a paid app. It also waits for the Phase 4 "content source of truth" decision in §6, since JSON-in-git would make the export the source rather than a copy. Any claim of curriculum alignment waits for Phase 4's review against the ainekava.

**Risk and cost.** Coverage is narrow: 23 skills, 18 in matemaatika, 4 in emakeel and 1 in loodusõpetus, all tagged grades 1–4. Eight packs are DSL spec pools that mean nothing outside the engine and should be left out or labelled as generator specs. A published dataset is a stability promise, so schema changes then need versioning. Low cost to start, a steady cost to keep honest.

### A4. Offline-first installable app

**Done 2026-11-18** ([estate ADR-041](https://github.com/khelias/khe-architecture/blob/main/decisions/041-installed-apps-stay-on-their-paths-with-a-worker-each.md)). The app installs to a home screen as Tarkade Mängud, and every game plays with no network after the first visit: a web manifest and a service worker scoped to `/study/` that precaches the build. `e2e/offline.spec.ts` goes offline, reloads and plays a round, updates to a new build, keeps the running build through a failed update and runs the kill-switch.

The parent's page says how to install it, and on an iPhone or iPad has the progress copied in Safari and pasted in the app, since iOS keeps their storage apart.

**Open.** The iPhone and iPad steps wait for a test on a real device.

### A5. Accessibility as a first-class goal

**What.** WCAG 2.2 AA as the target for the whole app, checked in CI, with a documented statement per mechanic of what does and does not conform. Where a mechanic cannot conform (real-time or canvas play), the same skill stays reachable through another binding, and an accessibility preference becomes one more input to A1's mechanic choice.

**Why here.** Several pieces exist: theme backgrounds are held to WCAG contrast ratios in `themeCatalogData.test.ts`, `index.css` honours `prefers-reduced-motion`, close controls got proper labels in the 2026-04-27 QA pass, and the Playwright suite already opens every game route, which is where an automated audit plugs in. The Skill × Mechanic split is what makes "practice the same skill another way" a binding rather than a new game.

**First measurable step.** An automated accessibility check (for example axe-core through Playwright) over the menu, the modals and every game route, run in CI with today's findings recorded as a baseline. Done when the baseline is recorded and the menu, modals and non-real-time games have no serious findings.

**Waits for.** Nothing. The checker is a new dev dependency. The mechanic-choice part benefits from A1.

**Risk and cost.** Automated checks catch only part of WCAG; keyboard and screen-reader passes are manual and repeat for every new mechanic. Shape Dash (canvas) and Math Snake (real-time) may never conform, and saying so plainly is part of the goal. Medium effort, recurring.

**Effort against payoff.** A4 is done, and Phase 2's offline exit criterion now rests on a test. A1's local slice carries the most weight for the reference goal and is where the next ambitious slice should go. A2 and A3 build on A1 and Phase 4 respectively and should not start before them. A5 is steady work that pays most if folded into each new mechanic rather than done as one pass.

---

## 6. Open decisions

These must be resolved before the phase that depends on them. Each will become an ADR.

- ~~**Backend language & framework.**~~ **Answered 2026-09-28** ([ADR 0006](docs/decisions/0006-backend-in-typescript-on-node.md)): TypeScript/Node for `khe-study`, one language per app on one shared platform (estate ADR-004 point 7). For study, TS shares the engine and types with the frontend.
- ~~**Auth provider.**~~ Magic-link homegrown vs. Keycloak vs. Authentik vs. Zitadel. Decision needed before Phase 2 kickoff. **2026-09-23, proposed at estate level:** no login in the app; it verifies a JWT from an edge issuer (Cloudflare Access now, Authentik over OIDC after the homelab RAM upgrade) and keeps authorization itself (estate ADR-004). Trade-off: homegrown is 500 lines and fine for MVP, but an external IdP is the more credible reference choice. **Answered 2026-10-17:** estate ADR-004 was accepted; the first issuer is Cloudflare Access with the email one-time PIN, Authentik over OIDC later as a configuration swap.
- **Content source of truth.** JSON-in-git vs. Postgres-as-CMS vs. a headless CMS (Strapi, Directus). Decision needed before Phase 4. Trade-off: JSON-in-git is version-controlled and diffable but needs a release cycle; Postgres-as-CMS decouples content from deploys.
- **Monetization realism.** Payment-less mock forever, or wire real Stripe in test mode, or real billing with a single €1 tier. Decision needed before Phase 6. Showcase truthfulness vs. operational complexity.
- **Estonian curriculum taxonomy source.** Riigi Teataja ainekava PDFs scraped, HITSA API if one exists, or a custom in-repo taxonomy file peer-reviewed against the PDF. Decision needed before Phase 4.

---

## 7. What this roadmap deliberately excludes

Named so they don't creep in quietly:

- Multiplayer / versus modes.
- Teacher / classroom / school-facing features.
- Parental dashboards as a first-class surface (a read-only "progress summary" is fine; a full parental control panel is a different product).
- Native mobile apps. The installable web app (A4) is the mobile app.
- AI-generated educational content. The adventure-engine's `proxy/` patterns could eventually be borrowed, but only as an authoring assist, not as runtime content generation.
- Social features (leaderboards, friends, sharing).
- Cross-platform save (e.g. import from Duolingo).
