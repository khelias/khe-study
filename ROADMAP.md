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
- CI/CD: GitHub Actions quality gate (lint / dead-code check / typecheck / format-check / unit / E2E / build) plus the deploy to `games.khe.ee/study/`. See `.github/workflows/ci.yml` + `deploy.yml`.
- Playwright E2E safety net: smoke scenarios (menu load, category expansion, game navigation, balance-scale answer → stats), focused interaction tests for the high-risk mechanics, and vocabulary flows in both locales.
- Whole-game Playwright QA: every `GAME_CONFIG` game route now has a render smoke that fails on route errors, lingering loading state, `console.error`, or page exceptions.
- Manual full-game browser QA baseline recorded in [docs/qa/2026-04-27-full-game-qa.md](docs/qa/2026-04-27-full-game-qa.md): menu/modals plus all 23 game routes were opened in the in-app browser and each route received at least one real interaction. Immediate findings already fixed: Shape Dash hardcoded English strings, Shop/Level close aria labels, and Shape Shift drag anchoring/release.
- Gameplay screen refactored into container + pure view + modal host (`src/features/gameplay/GameScreen.tsx` + `GameScreenView.tsx`) with heavy side-effect orchestration extracted into named hooks (`useMathSnakeMovement`, `useGameScreenEffects`, `useUnlockedAchievementCopies`).
- ADRs recorded: [ADR-0001](docs/decisions/0001-bounded-contexts.md) (five bounded contexts), [ADR-0002](docs/decisions/0002-learner-profile.md) (persona-agnostic learner identity), [ADR-0003](docs/decisions/0003-codeql-insecure-randomness.md) (CodeQL insecure-randomness exclusion).
- `ARCHITECTURE.md` documents current shape; supersession by ADRs is explicit where relevant.
- Curriculum context (`src/curriculum/`) with `Skill`, `ContentPack<TItem>` and singleton registries; every binding declares its `skillIds`, and most a `contentPackId`. Generators own placement, shuffling and runtime state; question banks, scenes, words and stage specs live in curriculum. Three pack shapes: static single-pack (`getPackItems`), multi-locale (`getPackItemsForLocale`), and spec-pool packs for procedural math. Bindings that share a mechanic (`MECHANICS` in `data.ts`) collapse into one menu card with a pack picker (`PackPickerModal`), and `GameConfig.visualTheme` lets them diverge visually. The skill, pack and binding inventory is in [docs/qa/2026-05-19-content-pack-audit.md](docs/qa/2026-05-19-content-pack-audit.md).
- Learner context scaffolded (`src/learner/`) with `LearnerProfile`, `SkillMastery`, `MechanicPreference`, and a legacy game→skill migration map. `gameStore.learners[] + activeLearnerId` model multiple learners on one device; `activeLearnerProfile` is a derived mirror kept in sync by `commitActiveLearner`. Mechanic difficulty is read from `mechanicPreference[mechanicId].difficulty` (learner migration step 5f), skill challenge from `skillMastery[skillId].factsKnown` lifetime counters (they do not roll yet). `ProfileType` and the legacy `levels[profile][game]` cache are fully removed; generators receive only `level`, `learner`, and `context` (with optional `skillChallenge.factsKnown` for closed-set weakest-fact drilling; selection is by lifetime accuracy, not spaced in time, see §5 A1).

### What is debt

- **Skill ≡ Mechanic ≡ Content welding: paid down.** Content moved into curriculum in Slices 1–17 (see §8), and `generators.ts` / `validators.ts` are gone (Phase 1.6). A new skill or pack for an existing mechanic is data only, proven by `math_snake` and `fact_drill`; a new mechanic still needs its folder, a `Problem` union member and i18n keys. Meta-progression rules moved to `src/meta/` in Phase 3 slice 1; its state (stars, owned themes) is per learner since Phase 1.7 Run 4.
- **No server.** No user identity beyond localStorage. No cross-device sync. No shared content distribution.
- **No error reporting.** Runtime errors are caught by the root React error boundary; production has only consent-gated Cloudflare Web Analytics page stats.
- **Collection layer is local only.** Stars buy hints and themes (Phase 3 slice 1); owned themes and the wallet live in `localStorage`, with no server sync and nothing to stop tampering.
- **No progression across games.** Every game plays in rounds with an end screen and a level per three reached rounds (Phase 1.7 Run 3), but there is no journey, daily goal or unlock across games (Phase 1.7).
- **Economy semantics partly open.** The earned vs. spendable split shipped 2026-04-27; the free star top-up in `ShopModal` stays until real purchases exist, and hint pricing against learning is unsettled.
- **Content-pack depth resolved (Phase 1.5 closed 2026-05-19).** Registry has 23 skills, 28 packs, 34 game bindings. All 28 packs carry an explicit owner-decision in [docs/qa/2026-05-19-content-pack-audit.md](docs/qa/2026-05-19-content-pack-audit.md): 19 authored packs marked "OK" or "OK; copy-reviewed", 8 DSL-spec pools marked "DSL-spec OK", 1 (`math.geometry_shapes.shape_shift_puzzles`) marked "OK; expand-recommended" (25 puzzles, ~30 is the future target but does not block Phase 2).

---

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
- Keep the content-pack audit current:
  - pack id, skill id, locale, item count, difficulty range, generator consumer, and learning outcome
  - flag shallow packs that are only procedural specs
  - identify which packs need more real authored content before new features
  - current baseline: [docs/qa/2026-05-19-content-pack-audit.md](docs/qa/2026-05-19-content-pack-audit.md)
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

- Manual full-game QA has a repeatable checklist and current screenshot artifacts.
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
- Run 8: the math board and arcade games and the memory games grow the same way. Numbrimadu, the snake, is done (2026-12-05): the answers lie on the board as apples, the snake crawls by itself and is steered by swipe, pad or keys, in the Nupukas forest look ([ADR 0007](docs/decisions/0007-immersive-play-area-and-webgl.md)). Laevade uputamine and Kujundite jooks are done too (2026-12-23), with new rules in the lit world; the run got five stretches that play differently and a nest that fills from round to round the same day. Two of Run 7's raft games got new play in the lit world as well: Arvude võrdlemine is Kiirem kui harakas, a race with a magpie, Kellamäng is Päev kellaga, where turning the hands makes the day happen, and Mõõtühikud is Sild, where logs marked in mixed units make a bridge of the exact length; with it the raft of Run 7 is gone. Mustrirong is Laulurong (2026-12-24), whose train sings its pattern. The memory games are Haraka mälumäng and Haraka summad (2026-12-24), pairs under heaps of leaves against a magpie. Numbrimadu is new again the same day: a snake that crawls smoothly after a finger over a lit meadow, with sums, numbers to put together and rows to eat in order.
- Run 9: the squirrel for the language quizzes. Sõnameister, Silbimeister and Tähedetektiiv are done (2026-12-23): they lay blocks under the squirrel's oak, which it climbs a bough per right answer. Lausedetektiiv became Peitus the same day, a hide and seek with a fox. Left: new rules for the language quizzes as levels rise.
- Run 10: the logic games and Word Cascade grow, and Run 1's level ladder goes. Sõnakosk is done (2026-12-24): a squirrel catches the letters of a word from the leaves that fall from its oak. Tehtesprint is a race against animals, each faster than the one before, and Roborada mends its cards, says where they lead, and meets ice, keys and a robot that turns itself (2026-12-24). Kujundaja builds figures of blocks that come alive, their mirror images and copies (2026-12-24); with it no old play area is left. The star game's part (hints clear of undo, drawing from memory only after tracing, the level order) is done by Tähistaevas.

**Non-goals.**

- No backend or sync (Phase 2), no real payments (Phase 6), no adult register (Phase 5).
- No new games.
- No voice for children who cannot read yet, no story world, and no parent's view of skills: each comes after Phase 1.7.

**Done when.**

- Every game plays in rounds.
- A journey across games exists.
- The defects left in the [product audit](docs/qa/2026-10-23-product-audit.md) are closed.

---

### Phase 2 — Backend, auth, sync

**Goal.** Server-backed learner profiles with cross-device sync.

**Scope.**

- **Stack: TypeScript/Node with Postgres** (decided 2026-09-28, [ADR 0006](docs/decisions/0006-backend-in-typescript-on-node.md)). Last-write-wins sync is a thin layer over storage, and the server can share the TypeScript engine with the frontend, for example to validate a wallet change with the same code the client runs. `khe-trips` builds its backend on TypeScript and Node too; besides the language, the two share the image platform ([estate ADR-008](https://github.com/khelias/khe-architecture/blob/main/decisions/008-container-images.md)), the JWT contract and OpenAPI as the API contract.
- Server modeling only the Learner, Curriculum (read-only from packs), and Gameplay contexts at this stage. Meta-progression stays local until Phase 3.
- Auth: the app does no login; it verifies a JWT from an edge issuer (Cloudflare Access now, Authentik over OIDC later) and owns authorization, per [estate ADR-004](https://github.com/khelias/khe-architecture/blob/main/decisions/004-app-backend-and-identity.md) (Accepted 2026-10-17). Sequenced after `khe-trips` builds the first backend on the same pattern. A learner has no e-mail, so a learner's device is paired once by a parent with a family phrase and gets a device credential from the backend, per [estate ADR-038](https://github.com/khelias/khe-architecture/blob/main/decisions/038-a-childs-device-is-paired-once-by-a-parent.md); the pairing code moves into a shared package from khe-stories, where it is written first.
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

**First measurable step.** Local only, closed-set skills only. (1) Persist a capped per-learner attempt log (skill, fact key, correct, response time, timestamp, binding) next to `skillMastery`; this is also the first real piece of `PlaySession.events[]` from §3. (2) Add a pure recall model in `src/engine/` that uses time since last exposure, behind the same interface as `pickWeakestFact`. (3) Replay logged attempts and compare how well the new model and the current lifetime-accuracy heuristic predict the next answer (log-loss or calibration), as a tested diagnostics report in the style of `curriculumAudit`. The step is done when the model beats the heuristic on real logged play, not when it ships.

**Waits for.** Nothing for the local slice. Cross-device mastery needs Phase 2 sync, and the Phase 2 risk about capping rolling windows applies to the attempt log too. Open-set skills (vocabulary, sentences, geometry) have a per-item key with the last miss since 2026-12-24 (`LearnerProfile.seen`).

**Risk and cost.** The scarce input is data, not code: a family-sized learner base yields thin logs, so the model has to stay simple with sensible defaults rather than fitted per learner. A picker that is right on paper can feel repetitive to a child, so mechanic choice must respect `mechanicPreference` and enjoyment, not only mastery. The failure mode is drifting into a general tutoring system; the closed-set slice is deliberately narrow. Medium effort for the local slice, large for the full engine.

### A2. Measured learning effect

**What.** A standing, evidence-backed answer to "does playing this make anyone better at the skill?". On the device: a learning curve per closed-set skill (accuracy and response time on the same facts over days), shown as a read-only card in the stats screen. Across learners, only if a sample exists: an aggregate write-up with its method, published next to the ADRs on the Phase 6 `/architecture` page.

**Why here.** Ed-tech rarely shows its effect with a method anyone can inspect; a reference project that does is unusual. Closed-set facts (multiplication, division, time reading) are measurable without judging free text: the same fact returns, and response time falling while accuracy holds is a common fluency signal. A read-only progress summary is explicitly allowed by §7, so the on-device part needs no exclusion revisited.

**First measurable step.** On top of A1's attempt log, a pure function that turns the log into per-fact curves, plus one stats card per closed-set skill showing first-week vs. latest-week accuracy and median response time for the facts seen in both. No data leaves the device.

**Waits for.** A1's attempt log. The aggregate part waits for Phase 2, an explicit opt-in, and a privacy review: this is children's learning data, and today the only telemetry is consent-gated Cloudflare Web Analytics page stats.

**Risk and cost.** Without a control group and with few learners, this shows practice effects, not causal learning gains, and any write-up has to say so. The on-device card is cheap. The aggregate is expensive in consent, privacy and statistical care, and may never reach a sample worth publishing; that outcome is acceptable, because the local curves are useful on their own.

### A3. Open Estonian curriculum content

**What.** Publish the curriculum layer as an openly licensed dataset: every skill with its taxonomy and prerequisites, every authored pack with its version, locale and learning-outcome metadata, and a JSON Schema per pack shape, so teachers, other apps or researchers can reuse the content without the games.

**Why here.** Estonian curricular and cultural content is the differentiator named in §1, and structured, versioned, machine-readable Estonian practice content for primary school seems scarce (unverified; not surveyed). The packs were built for this: `ContentPack` is documented as JSON-serializable for a later CMS move, packs carry a semver `version`, skills carry `taxonomy` (subject, grade) and `prerequisites`, and `buildCurriculumAuditReport()` already walks the whole registry. Some packs are hand-authored language data with value outside the games, such as the spatial-sentence scenes with hand-written Estonian case forms and the copy-reviewed vocabulary packs.

**First measurable step.** A build-time export of skills and authored packs to JSON with a schema per pack shape and a stated content licence, validated in CI. Done when the exported files validate against their schemas and load back into the registry with the existing pack tests passing.

**Waits for.** A licensing decision: the repo is all rights reserved since 2026-12-27, since the app is to be sold, so an open dataset would need a licence of its own, more commonly a Creative Commons one, and a decision that giving the content away suits a paid app. It also waits for the Phase 4 "content source of truth" decision in §6, since JSON-in-git would make the export the source rather than a copy. Any claim of curriculum alignment waits for Phase 4's review against the ainekava.

**Risk and cost.** Coverage is narrow: 23 skills, 18 in matemaatika, 4 in emakeel and 1 in loodusõpetus, all tagged grades 1–4. Eight packs are DSL spec pools that mean nothing outside the engine and should be left out or labelled as generator specs. A published dataset is a stability promise, so schema changes then need versioning. Low cost to start, a steady cost to keep honest.

### A4. Offline-first installable app

**Done 2026-11-18** ([estate ADR-041](https://github.com/khelias/khe-architecture/blob/main/decisions/041-installed-apps-stay-on-their-paths-with-a-worker-each.md)). The app installs to a home screen as Tarkade Mängud, and every game plays with no network after the first visit: a web manifest and a service worker scoped to `/study/` that precaches the build. `e2e/offline.spec.ts` goes offline, reloads and plays a round, updates to a new build, keeps the running build through a failed update and runs the kill-switch.

**Open.** iOS keeps a home-screen app's storage apart from Safari, so progress made in the browser may not carry over to the installed app. Whether moving it is worth building waits for a test on a real iPhone.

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

---

## 8. Change log

- **2026-04-23** — Initial draft. Five bounded contexts and six phases proposed. Awaiting decision on backend stack and auth provider before Phase 2.
- **2026-04-23** — Phase 0 landed. ADR-0001 + ADR-0002 written; Prettier + typecheck tooling added; CI quality gate (`ci.yml`) wired; Playwright E2E safety net (four scenarios) shipped; `GameScreen.tsx` decomposed into container + view + modal host with three new named hooks. §2 "What is solid / debt" updated to match. Docs cleanup: deleted obsolete `GAME_UI_REDESIGN.md`, `BATTLELEARN_COMPARISON.md`, `NEXT_GAMES_STRATEGY.md`, `shape-dash-collision-analysis.md`; moved `QUICK_START_GUIDE.md` → `docs/shared-components.md`.
- **2026-04-24** — Phase 1 Slice 1 landed: curriculum context + first content-pack migration. New `src/curriculum/` with `Skill`, `ContentPack<TItem>`, `skillRegistry`, `contentPackRegistry`, `getPackItems()`. Constellations migrated from `src/games/constellations.ts` into `ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK` bound to the `astronomy.visible_constellations` skill. `star_mapper` generator + `StarMapperView` now resolve constellations via the pack registry. `GameRegistryEntry` gained optional `skillIds` + `contentPackId`; the `star_mapper` binding is the first to populate them. 12 new unit tests for the curriculum layer; all 370 unit tests + 4 E2E smoke tests + prod build green.
- **2026-04-24** — Phase 1 Slice 2 landed: syllabification migration surfaces the multi-locale pack pattern. New skill `language.syllabification` bound to two locale-scoped packs (`LANGUAGE_SYLLABIFICATION_ET_PACK`, `LANGUAGE_SYLLABIFICATION_EN_PACK`) under the same skill. Registry gained `findBySkillAndLocale(skillId, locale)` and `getPackItemsForLocale<T>(skillId, locale)` with a "any pack for the skill" fallback for new-locale rollout. `syllable_builder` generator now resolves its word list through `getPackItemsForLocale` using the current `getLocale()`. 7 new unit tests (377 total), lint + E2E + prod build green.
- **2026-04-24** — Phase 1 Slice 3 landed: math_snake migration + first "one mechanic, many skills" binding + v2 cosmic theme. `ArithmeticSpec` DSL (op + optional `unlockLevel`/`factorRange`/`valueRange` overrides) added to `src/types/game.ts`. `math_snake` engine's hard-coded level-gated `generateEquation` refactored to consume a pack spec-pool. New `GameConfig.visualTheme` field lets bindings sharing a component diverge visually.
- **2026-04-24** — Phase 1 Slice 3b landed: snake family expanded + legacy removed + critical routing bugs fixed. The "backward-compat" `math_snake` registration (and its mixed-basics pack) was removed — it was added in 3a on an assumption the user never stated. Replaced with 6 focused snake cards, one per math skill: `addition_snake` (within 20, green), `addition_big_snake` (within 100, teal), `subtraction_snake` (within 20, orange), `subtraction_big_snake` (within 100, pink), `multiplication_snake` (×1–5, cosmic indigo), `multiplication_big_snake` (×1–10, cosmic purple). Engine gained `isSnakeGameType(gameType)` helper + `sub_missing_minuend` range bounds scaled by pack `valueRange` (prev: hardcoded `Math.min(15, …)` / `Math.min(20, …)` caps prevented a "within 100" pack from producing realistic facts). Audit found TWO critical gameType-routing bugs (`useMathSnakeMovement` + `useAnswerHandler`/`answerHandler`) that hardcoded `=== 'math_snake'` — all new snake games would have been broken (no movement, wrong score routing). Fixed by switching to the suffix helper throughout. 4 new pack tests + 2 regression fixes (tests reference the suffix-match rather than literal `math_snake`). All 387 unit tests + 4 E2E + prod build green. The rebuilt snake of 2026-12-05 replaced this model; see ARCHITECTURE.md "Numbrimadu".
- **2026-04-25** — Phase 1 Slice 4: mechanic-level menu grouping. `GameConfig` gained `mechanic?: string`; new `MechanicConfig` interface + `MECHANICS` map in `data.ts` (first entry: `math_snake`). All 6 snake bindings declare `mechanic: 'math_snake'`. `MenuScreen` groups bindings sharing a mechanic into one `MechanicCard`; tapping opens `PackPickerModal` listing the bindings with per-binding level/highscore/difficulty. Reduces math category from 6 cards to 1; pattern extends to any future multi-binding mechanic. i18n strings: `mechanics.math_snake`, `menuSpecific.choosePack`, `menuSpecific.packCount_*` (et + en). Pre-stages Phase 5 adult UX ("entry point is the Skill, mechanic is the engine's call") — same binding data, different `groupBy`. 389 unit + build + lint + prettier green.
- **2026-04-25** — Phase 1 Slice 3c landed: snake medium-severity audit follow-up. Five snake mechanic improvements shipped together as one slice because they share the same code surface (engine + view + answer hook + session store): (1) **Growth model** — math apple no longer grows the snake on consumption (`moveMathSnake`); only `resolveMathSnakeAnswer` grows it (+2 correct, 0 wrong). No more "farming" length by guessing. (2) **Walls kill** — `wrapPosition` removed; out-of-bounds returns `collision: true`. (3) **Streak-based grid expansion** — every 5 correct math answers grow the grid by 1 (cap at 10×10) via `expandSnakeGrid` invoked from `useAnswerHandler`. New constants `SNAKE_MIN_GRID_SIZE`, `SNAKE_MAX_GRID_SIZE`, `SNAKE_STREAK_MILESTONE`. (4) **Theme-aware palette** — `VisualTheme.snakePalette: 'emerald' | 'teal' | 'orange' | 'pink' | 'indigo' | 'purple'` drives the head, body, tail, glow ring, `+N` text via the `SNAKE_PALETTES` token table; each of six bindings picks its family. (5) **End-of-session summary** — new `SnakeSessionSummary` component on the game-over result screen shows max length, accuracy, best streak, and top-3 hardest facts (most wrong attempts). Per-fact tracking lives in `playSessionStore.snakeSessionStats.factHistory` — mini-precursor to the Phase 1 mastery tracker. Bonus: `+N` overlay now reflects actual length delta (`+1` apple, `+2` correct answer; was hardcoded `+1`). 2 new engine tests (wall collision + `expandSnakeGrid` cap) plus an updated math-apple growth test — 389 unit + 4 E2E + prod build + lint + prettier all green.
- **2026-04-27** — Phase 1 Slice 5 landed: Shape Dash geometry moved into curriculum. New `math.geometry_shapes` skill + `MATH_GEOMETRY_SHAPES_PACK` hold checkpoint questions, shape-gate prompts, localized options, and shape labels; `shape_dash` registration now declares `skillIds` + `contentPackId`. `Generators.shape_dash` now resolves the pack via `getPackItems()` and owns only run generation, obstacle placement, shuffling, and gate placement. While adding generator tests, a gate-placement regression surfaced: the old 200px gate-distance rule exceeded normal obstacle gaps, so some deterministic runs generated zero shape gates. The gate buffer is now 110px and covered by a generator regression test.
- **2026-04-27** — Phase 1 Slice 6 landed: Shape Shift puzzle data moved into curriculum. `src/games/puzzles.ts` became `src/curriculum/packs/geometry/shapeShiftPuzzles.ts` with `SHAPE_SHIFT_PUZZLES_PACK` bound to the existing `math.geometry_shapes` skill. `shape_shift` registration now declares `skillIds` + `contentPackId`; `Generators.shape_shift` resolves puzzles via `getPackItems()` and keeps only mode selection, recent-puzzle avoidance, piece initialization, decoy generation, and shuffling. Added pack-shape, registry, and generator tests for the binding.
- **2026-04-27** — Phase 1 Slice 7 landed: Sentence Logic scenes moved into curriculum. `src/games/sentenceTranslations.ts` became `src/curriculum/packs/language/spatialSentences.ts`; `SCENE_DB`, scene-name translations, object translations, position translations, and `generateSentence()` now live with the `LANGUAGE_SPATIAL_SENTENCES_PACK` content. New `language.spatial_sentences` skill added. `sentence_logic` registration now declares `skillIds` + `contentPackId`; `Generators.sentence_logic` resolves scenes via `getPackItems()` and keeps only level filtering, random selection, option construction, and locale selection. Added pack-shape, registry, and generator tests for the binding.
- **2026-04-27** — Phase 1 Slice 8 landed: vocabulary words moved into curriculum. `ALPHABET`, the Estonian word list, and the English word list left `src/games/data.ts` for `src/curriculum/packs/language/vocabulary.ts`. New `language.vocabulary` skill binds to `LANGUAGE_VOCABULARY_{ET,EN}_PACK`; `word_builder`, `word_cascade`, `picture_pairs`, and `letter_match` registrations now declare the vocabulary skill. Generators resolve locale-specific vocabulary via `getPackItemsForLocale()` and group words by length in pack helper code. Added pack-shape, registry, and generator coverage for the migration.
- **2026-04-27** — Phase 1 Slice 9 landed: Shape Shift grid math moved to the engine layer. `src/games/shapeShiftGrid.ts` became `src/engine/shapeShiftGrid.ts`; `ShapeShiftView` and `useShapeShiftGame` now import snap/layout helpers from the engine context. This keeps `games/` focused on registry/generator/validator wiring and makes the coordinate model explicitly pure engine logic. Added direct engine tests for snapping, percent conversion, center-distance ordering, and bounds checks.
- **2026-04-27** — Phase 1 Slice 10 landed: Pattern Train themes and repeat-rule templates moved into curriculum. New `math.pattern_sequences` skill + `MATH_PATTERN_SEQUENCES_PACK` hold the symbol themes and `repeat_*` templates. `pattern` registration now declares `skillIds` + `contentPackId`; `Generators.pattern` resolves the pack via `getPackItems()` and owns only theme/template selection, sequence length scaling, and answer-option shuffling. Added pack-shape, registry, and generator coverage for the binding.
- **2026-04-27** — Phase 1 Slice 11 landed: Unit Conversion definitions moved into curriculum. New `math.unit_conversions` skill + `MATH_UNIT_CONVERSIONS_PACK` hold measurement categories, unit pairs, and factors. `unit_conversion` registration now declares `skillIds` + `contentPackId`; `Generators.unit_conversion` resolves conversion data via `getPackItems()` and keeps only profile/level ranges plus distractor generation. Added pack-shape, registry, and generator coverage for the binding.
- **2026-04-27** — Phase 1 Slice 12 landed: Compare Sizes stage specs moved into curriculum. New `math.compare_numbers` skill + `MATH_COMPARE_NUMBERS_PACK` hold level ranges, max values, equality odds, display mode, and allowed comparison symbols. `compare_sizes` registration now declares `skillIds` + `contentPackId`; `Generators.compare_sizes` resolves the active stage via `getPackItems()` and keeps only value generation plus display realization. Added pack-shape, registry, and generator coverage for the binding.
- **2026-04-27** — Phase 1 Slice 13 landed: Time Match stage specs moved into curriculum. New `math.time_reading` skill + `MATH_TIME_READING_PACK` hold level ranges, minute precision, and option counts. `time_match` registration now declares `skillIds` + `contentPackId`; `Generators.time_match` resolves the active stage via `getPackItems()` and keeps only clock sampling plus distractor labels. Added pack-shape, registry, and generator coverage for the binding.
- **2026-04-27** — Phase 1 Slice 14 landed: Balance Scale progression specs moved into curriculum. New `math.balance_equations` skill + `MATH_BALANCE_EQUATIONS_PACK` hold sum-range growth, profile boost, minimum visible weights, option counts, and distractor offsets. `balance_scale` registration now declares `skillIds` + `contentPackId`; `Generators.balance_scale` resolves progression via `getPackItems()` and keeps only equation construction plus answer-option generation. Added pack-shape, registry, and generator coverage for the binding.
- **2026-04-27** — Phase 1 Slice 15 landed: Memory Math progression specs moved into curriculum. New `math.addition_memory` skill + `MATH_ADDITION_MEMORY_PACK` hold starter/advanced card-count growth and answer-sum limits. `memory_math` registration now declares `skillIds` + `contentPackId`; `Generators.memory_math` resolves progression via `getPackItems()` and keeps only addition-pair construction plus card shuffling. Added pack-shape, registry, and generator coverage for the binding.
- **2026-04-27** — Phase 1 Slice 16 landed: Robo Path grid/obstacle progression specs moved into curriculum. New `math.grid_navigation` skill + `MATH_GRID_NAVIGATION_PACK` hold starter/advanced grid sizing, obstacle-count stages, and generation caps. `robo_path` registration now declares `skillIds` + `contentPackId`; `Generators.robo_path` resolves progression via `getPackItems()` and keeps pathfinding, obstacle placement, and command limits. Added pack-shape, registry, and generator coverage for the binding.
- **2026-04-27** — Phase 1 Slice 17 landed: BattleLearn board/question progression specs moved into curriculum. New `math.mixed_problem_solving` skill + `MATH_BATTLELEARN_PACK` hold profile grid/ship stages, non-ship cell weights, initial/follow-up question stage pools, count-object labels, and sequence patterns. `battlelearn` registration now declares `skillIds` + `contentPackId`; `Generators.battlelearn` and `generateBattleLearnQuestion()` resolve progression via `getPackItems()` while keeping ship placement, concrete question construction, answer-option generation, and board state in the mechanic. Added pack-shape, registry, and generator coverage for the binding.
- **2026-04-27** — Phase 1 Slice 18 landed: Learner progress moved onto the ADR-0002 shape. New `src/learner/` defines `LearnerProfile`, `SkillMastery`, and the legacy game→skill migration map. `gameStore` now persists `activeLearnerProfile`, migrates the active legacy profile's `levels[profile][game]` into `skillMastery[skillId].level`, and dual-writes level changes through the learner profile. The menu no longer renders the starter/advanced profile selector; cards, pack picker rows, gameplay level progress, and level selection read levels through `getLevelForGame()`. The visible menu UI was simplified around one learner-progress surface, with neutral cards, icon controls, and no hidden 7+ default for fresh users. Legacy `profile` remains only as a temporary generator compatibility input.
- **2026-04-27** — Phase 1 Slice 19 landed: Whole-game QA smoke added. New Playwright coverage iterates every `GAME_CONFIG` id, opens the corresponding `/study/games/:slug` route, verifies game chrome and loaded state, and fails on `console.error` or uncaught page exceptions. This raises the safety net from a single representative game to all current game bindings.
- **2026-04-27** — Phase 1.5 inserted from manual full-game browser QA. The in-app browser pass covered menu surfaces plus all 23 game routes with one real interaction per game. Immediate QA fixes shipped in `c0f834f`: Shape Dash locale text, Shape Shift drag anchoring/window pointer release, Shop/Level close aria labels, and a Shape Shift drag regression test. Roadmap updated with the conclusion that product QA, economy semantics, high-risk interaction E2E, and content-pack audit should precede Phase 2 backend/auth/sync work.
- **2026-04-27** — Phase 1.5 Slice 1 landed: focused interaction E2E added for high-risk mechanics. Coverage now exercises Shape Shift drag/drop, Shape Dash jump input, BattleLearn modal-answer flow, Letter Match answer recording, and Picture Pairs post-peek card taps. Stable QA hooks were added only where role/text selectors were not enough; BattleLearn's hidden cell-type hook is dev-only.
- **2026-04-27** — Phase 1.5 Slice 2 landed: economy semantics settled. `gameStore.stars` is the spendable star balance; `stats.collectedStars` is lifetime earned stars for statistics and achievements. Spending stars on hints/hearts no longer lowers lifetime earned stars, and temporary free star top-up stays in the shop until real purchases exist without counting as earned-star progress.
- **2026-04-27** — Phase 1.5 Slice 3 landed: Shape Shift first-pass QA fixes. The board now shows puzzle names and target shadows by default; the shape model supports rectangular footprints; authored targets are bounds-tested; same-shape pieces such as sun rays can snap and validate interchangeably; generated content-pack item ids are stored in `gameStore.playedContentByPack` and passed back to generators to reduce repeats. The weakest existing puzzles were curated in-place: butterfly and sword were redrawn, and fish/cat/rocket/robot gained the missing details that make them readable. Broader content-quality expansion remains open under the content-pack audit.
- **2026-04-28** — Phase 1.5 Slice 4 landed: content-pack audit baseline added in `docs/qa/2026-04-28-content-pack-audit.md`, backed by `buildCurriculumAuditReport()` in `src/diagnostics/curriculumAudit.ts`. Baseline state: 19 skills, 22 packs, 23 game bindings, no unbound packs/skills, and 9 shallow packs below the audit minimum of 6 items.
- **2026-04-28** — Phase 1.5 Slice 5 landed: `math.balance_equations.core` expanded from one global progression config to 6 explicit level stages with sum ranges, advanced-profile boosts, option counts, and staged distractor offsets. `Generators.balance_scale` now resolves the stage by level. Audit state after the slice: 8 shallow packs below the minimum; next recommended slice is `math.time_reading.core`.
- **2026-04-28** — Phase 1.5 Slice 6 landed: `math.time_reading.core` expanded from 5 precision-only stages to 8 learning-outcome stages covering full hours, half hours, quarter hours, 10-minute precision, 5-minute precision, near-hour before/after practice, 24h digital matching, and mixed review. `Generators.time_match` now uses stage-specific allowed minute pools and distractor offsets. Audit state after the slice: 7 shallow packs below the minimum; next recommended slice is `math.addition_memory.core`.
- **2026-04-28** — Phase 1.5 Slice 7 landed: `math.addition_memory.core` expanded from two profile-level growth configs to 8 explicit profile + level stages with learning outcomes, card counts, answer-sum ranges, and minimum addends. `Generators.memory_math` now resolves the stage by profile + level and only constructs unique equation/answer pairs. Audit state after the slice: 6 shallow packs below the minimum; next recommended slice is arithmetic snake spec-coverage audit semantics.
- **2026-04-28** — Phase 1.5 Slice 8 landed: content-pack audit now treats arithmetic snake packs as DSL spec pools instead of authored item banks. Addition, subtraction, and multiplication snake packs emit `arithmetic-spec=covered` only when required operation variants and value/factor ranges are present; covered spec pools no longer receive `shallow_item_count<6`. Audit state after the slice: 6 raw packs remain below 6 items, but 0 packs carry a shallow warning; next recommended slice is staged difficulty metadata for `math.unit_conversions.core`.
- **2026-04-28** — Phase 1.5 Slice 9 landed: `math.unit_conversions.core` now separates measurement conversion definitions from starter/advanced stage metadata. The pack exposes 7 `conversion` items and 7 `stage` items with learning outcomes, level ranges, value ranges, option counts, and allowed conversion ids. `Generators.unit_conversion` resolves the active stage from curriculum data and only handles conversion sampling plus distractor generation. Audit state after the slice: 6 raw packs remain below 6 items, 0 packs carry a shallow warning, and the remaining explicit-metadata work is concentrated in language packs; next recommended slice is `language.spatial_sentences.scene_pack`.
- **2026-04-28** — Phase 1.5 Slice 10 landed: `language.spatial_sentences.scene_pack` now carries scene-level difficulty, minimum level, focus, and localized learning outcomes. `Generators.sentence_logic` resolves its scene pool through `getSpatialSentenceScenesForLevel()` instead of hardcoded position-count filters, preserving the previous level gates while making them auditable. Audit state after the slice: 6 raw packs remain below 6 items, 0 packs carry a shallow warning, and remaining explicit-metadata work is in `language.syllabification.*` and `language.vocabulary.*`; next recommended slice is syllabification difficulty metadata.
- **2026-04-28** — Phase 1.5 Slice 11 landed: `language.syllabification.et` and `language.syllabification.en` now annotate every word with difficulty, minimum level, focus, and localized learning outcomes based on syllable count. Shared helpers in `language/types.ts` expose `withSyllableWordMetadata()` and `getSyllableWordsForLevel()`, and `Generators.syllable_builder` now resolves its word pool through that metadata instead of local syllable-count branching. Audit state after the slice: 6 raw packs remain below 6 items, 0 packs carry a shallow warning, and the remaining explicit-metadata work is isolated to `language.vocabulary.*`.
- **2026-04-28** — Phase 1.5 Slice 12 landed: `language.vocabulary.et` and `language.vocabulary.en` now annotate every word with difficulty, minimum level, focus, and localized learning outcomes based on word length. Shared helpers in `vocabulary.ts` expose metadata-aware level selection for exact lengths, level progression, and available level pools; `word_builder`, `word_cascade`, `picture_pairs`, and `letter_match` now consume those helpers. Audit state after the slice: 6 raw DSL-spec packs remain below 6 items, 0 packs carry a shallow warning, and all content packs now have explicit metadata or spec-coverage signals. Next recommended slice is Estonian vocabulary copy sanity and duplicate checks.
- **2026-04-28** — Phase 1.5 Slice 13 landed: first vocabulary copy-sanity pass removed duplicate word entries from `language.vocabulary.et` and `language.vocabulary.en` (`PIRN`, `SNOW`, `WATER`) and added pack coverage that requires vocabulary entries to be unique, uppercase, and visually anchored. Audit state after the slice: vocabulary counts are now ET 222 / EN 90, all packs remain bound and warning-free; next recommended slice is Estonian vocabulary age/length review for long or ambiguous words.
- **2026-04-28** — Phase 1.5 Slice 14 landed: `language.vocabulary.et` copy review pass reduced the Estonian pack from 222 to 207 items by removing 9-10 letter words and weak visual anchors (`LOODUS`, `ÕIS`, `KORK`, `TÕRU`, duplicate-emoji cases), while replacing several entries with clearer age-fit matches (`PLOOM` -> `VIRSIK`, `PIPAR` -> `PAPRIKA`, `TELEVIISOR` -> `TELER`, `JOOKSMINE` -> `JOOKS`, `NUGA` -> `KAHVEL`). The pack now has regression coverage for max 8-letter ET words, Estonian uppercase letters, no duplicate emoji anchors, and no reviewed-out words. Next recommended slice is the same copy/emoji audit for `language.vocabulary.en`.
- **2026-04-28** — Phase 1.5 Slice 15 landed: `language.vocabulary.en` copy review pass kept the English pack at 90 items while removing the duplicate `PLANT`/`SPRING` sprout anchor and replacing weak visual anchors (`PIGEON`, `GARDEN`, `SPRING`) with clearer age-fit entries (`PARROT`, `TOMATO`, `ROCKET`). `PLANT` and `CLOCK` now use more direct emoji anchors, and EN vocabulary has regression coverage for max 7-letter words, English uppercase letters, no duplicate emoji anchors, and no reviewed-out words. Next recommended slice is vocabulary-game UI smoke for both locales.
- **2026-04-28** — Phase 1.5 Slice 16 landed: vocabulary-game UI smoke added in `e2e/vocabulary-games.spec.ts`. The test opens `word_builder`, `word_cascade`, `picture_pairs`, and `letter_match` in both `et` and `en`, seeds the learner store/locale, verifies locale chrome and vocabulary render targets, and drives reveal/answer flows through paid-hint or answer controls so the copy-reviewed word packs are covered in real game views. Stable test hooks were added to paid hints and word-game emoji surfaces. Next recommended slice is either Shape Shift authored puzzle expansion or surfacing pack difficulty/focus metadata in the learner UI.
- **2026-04-28** — Phase 1.5 Slice 17 landed: Shape Shift authored puzzle pack expanded from 15 to 20 items with five new readable assemblies: `balloon`, `mushroom`, `car_compact`, `bird_simple`, and `castle`. Difficulty coverage is now easy 7 / medium 8 / hard 5. Pack tests now enforce localized names, unique piece ids per puzzle, known shape types, positive dimensions, minimum tier breadth, and board-bounds safety for every target piece. Next recommended slice is surfacing pack difficulty/focus metadata in learner UI or adding the same UI-smoke pattern to another content-heavy game.
- **2026-04-28** — Phase 1.5 Slice 18 landed: curriculum pack metadata is now visible in the learner menu. New `getGameCurriculumSummary()` resolves each game binding to its direct content pack or locale-specific skill pack, then formats pack title, item count, difficulty tiers, and focus count for the active locale. `GameCard` and `PackPickerModal` render the same compact summary, with full focus learning-outcome labels included in title/aria text. Added focused tests for direct pack bindings, locale-specific vocabulary packs, small DSL-spec packs, and unknown games. Next recommended slice is either a metadata-backed progress/mastery detail view or another content-heavy UI smoke.
- **2026-04-28** — Phase 1.5 Slice 19 landed: curriculum pack metadata is now visible in progress/statistics surfaces too. `StatsModal` highest-level and high-score rows, plus `GameTypeStats` most-played rows, render the same `getGameCurriculumSummary()` label used by menu cards, so a learner can see which content pack and difficulty range a progress number belongs to. Added a React test that renders the stats modal and asserts the Shape Shift pack metadata appears in progress rows. Next recommended slice is using pack difficulty/focus for adaptive practice selection, or adding a UI smoke for the next content-heavy game.
- **2026-04-28** — Phase 1.5 Slice 20 landed: removed dead progress UI components that were no longer rendered anywhere. `LearningProgress.tsx` and `GameProgression.tsx` only referenced their own exports (`LearningProgress`, `SkillBreakdown`, `GameProgressionCard`, `LevelProgressIndicator`) and were not connected to menu, gameplay, stats, or barrel exports. The active learner progress surface remains `StatsModal`/`StatsDashboard`, which now carries pack metadata. This keeps the codebase honest: no zombie UI implying a second progress model exists.
- **2026-04-28** — Phase 1.5 Slice 21 landed: removed the dead support code left behind by the progress UI cleanup. `getProgressionRecommendation()`, `calculateGameSuccessScore()`, the old `calculateOptimalDifficulty()` / `getNextLevelDifficulty()` helpers, and their now-unused i18n/type shapes were removed. `src/engine/progression.ts` now only owns active level-up and star-reward rules; adaptive difficulty remains in `src/engine/adaptiveDifficulty.ts`.
- **2026-05-12** — Phase 1 Slice 22 landed: `fact_drill` mechanic — Fact Sprint. Second proof that "one mechanic, many skills" generalizes beyond `math_snake`. Eight bindings under one `FAKTISPRINT` menu card cover the four basic operations: multiplication 1–5/1–10, addition within 20/100, subtraction within 20/100, division 1–5/1–10. All reuse existing arithmetic skill packs except for the new `math.division_facts_1_to_{5,10}` skills + matching packs (the `EquationOp` DSL gained `div_result` / `div_missing`; `math_snake` engine carries the inverse branches too, so a future snake-division binding is data-only). The mechanic adds a `GameConfig.sessionMode: 'continuous'` flag — `useAnswerHandler` honors per-answer score/streak/highscore but skips mid-session level-up and auto problem generation, and `GameScreen` hides the level-progress HUD for continuous bindings. `FactDrillView` owns the session loop (rAF timer with wall-clock delta, lazy-init RNG, `useState`-based session per `react-hooks/purity`), numpad + keyboard input, educational wrong-answer feedback ("Õige vastus oli N"), and a replay-or-exit overlay at time-up. Engine module `src/engine/factDrill.ts` is pure: `buildFactPool`, `pickNextFact`, `factPairKey`, `makeFact(a, b, opSymbol, factorRange, rng, compute, allowSwap)` — `allowSwap` keeps non-commutative ops (−, ÷) in caller order so subtraction stays non-negative and division stays exact-integer. 20 new engine tests; `curriculumAudit` extended to treat `math.division_*` like multiplication (factorRange + matching ops). 516 unit + lint + format + prod build green.
- **2026-05-19** — Learner migration step 3.5 landed (not roadmap Phase 3): `ProfileType` cleanup. The legacy `'starter' | 'advanced'` profile type and its `PROFILES`, `allowedProfiles`, and generator `profile` parameter all removed from production code. Pack definitions that used profile-keyed stage maps were rewritten as flat level-keyed stage lists. v5→v6 migration drops `levels[profile][game]` after the v4→v5 SkillMastery seed has already extracted the data; the migration retains the active learner's progress and ignores the dormant profile. Every game generator now receives only `level`, `rng`, `context` (with `context.skillChallenge?.factsKnown` for closed-set spaced repetition; no more `profile` parameter).
- **2026-05-19** — Learner migration step 5 landed across six slices (not roadmap Phase 5): mechanic-preset axis split from skill challenge. `LearnerProfile` gained `mechanicPreference: Record<string, MechanicPreference>` (per-mechanic `{ difficulty, variant?, lastUpdatedAt }`). New `getMechanicIdForGame(gameType)` reads `GAME_CONFIG[gameType]?.mechanic ?? gameType`. v6→v7 migration seeds `mechanicPreference` from existing `skillMastery[skillId].level`, grouped by mechanic, max wins ties. **5a** added the field + migration. **5b** dual-wrote: `recordLevelUp` and `setLevel` updated mechanicPreference alongside skill mastery. **5c** introduced `WEAKEST_FACT_PROBABILITY = 0.7` and `pickWeakestFact(pool, factsKnown, rng)` (70% weakest / 30% retention) used by Fact Drill and Math Snake when `isClosedSetSkill(skillId)` is true. **5d** routed `picture_pairs` variant through `mechanicPreference` with `ageHint < 5 ? 'emoji_only' : 'emoji_word'` default; Settings menu now shows the variant toggle only inside the Picture Pairs game, gated by `mechanicId === 'picture_pairs'`. **5e** extended `GeneratorContext` with `skillChallenge?: { factsKnown? }` (Option B — no signature break) and threaded it through `useGameEngine` to generators. **5f** flipped `getLevelForGame` to read only `mechanicPreference` (default 1); `recordLevelUp` and `setLevel` write only the mechanic axis. Skill mastery now owns only `factsKnown` rolling stats. 549 unit + lint + lint:dead + format + prod build green.
- **2026-05-19** — Learner migration step 6 landed (not roadmap Phase 6): multi-learner on one device. `gameStore` gained `learners: LearnerProfile[]` + `activeLearnerId: string`; `activeLearnerProfile` is preserved as a derived mirror. New `addLearner({ displayName, persona?, ageHint? })`, `removeLearner(id)`, `setActiveLearner(id)` actions. `commitActiveLearner(state, next)` keeps `learners[]` and `activeLearnerProfile` in sync from every mutator (`recordMechanicLevelUp`, `setMechanicVariant`, `setLevel`, `recordFactAttempt`). v7→v8 migration wraps the existing single learner in `learners: [it]` and sets `activeLearnerId = it.id`. Settings menu now has a learner switcher (toggle showing active name, expandable list with active highlight, X button per learner when count > 1, "Add a new learner" entry using browser `prompt()`). i18n keys added to ET + EN. 7 new store tests cover switching, add/remove, per-learner isolation of `mechanicPreference` and `skillMastery`, fallback active on removal, last-learner protection. Device-level state (achievements, stars, hearts, stats, high scores) stays shared across learners — per-learner split is deferred until product calls for it. Removed dead `getDifficultyForGame` helper from `src/engine/adaptiveDifficulty.ts` + 5 stale tests as part of the cleanup pass. 549 unit + lint + lint:dead + format + prod build + browser smoke (add → switch → remove) green.
- **2026-05-19** — Phase 1.5 closed. Honest re-audit showed three "Done when" gaps were still open after Slice 21 (repeatable QA checklist, audit owner-decisions, content depth). Closure pass: (1) Content-pack audit refreshed in [docs/qa/2026-05-19-content-pack-audit.md](docs/qa/2026-05-19-content-pack-audit.md) — 23 skills, 28 packs, 34 game bindings, every pack carries an explicit owner-decision (OK / DSL-spec OK / OK; copy-reviewed / OK; expand-recommended); (2) `language.spatial_sentences.scene_pack` expanded 8 → 20 scenes (talu, mängumaa, veealune, aed, vannituba, spordiväljak, talv, kohvik, garderoob, rongijaam, kelder, muusikatuba) with hand-authored Estonian case forms (adessiiv / inessiiv / genitiiv) for every new anchor; (3) `math.geometry_shapes.shape_shift_puzzles` expanded 20 → 25 (flower, ice_cream, kite, snowman, lighthouse), audit owner-decision "OK; expand-recommended" for the ~30 sihtmaht; (4) `language.vocabulary.et` trimmed 207 → 200 by removing 7 duplicate-plural / 9-letter / niche entries (RAAMATUD, TÄHED, LUMESADU, ŠOKOLAAD, MUUSIK, STOPPER, KAARDID); (5) Repeatable full-game QA smoke prompt added at [docs/qa/full-game-qa-smoke-prompt.md](docs/qa/full-game-qa-smoke-prompt.md), drop-in for any Playwright-MCP session. 549 unit + lint + lint:dead + format:check + prod build green. Phase 2 (backend, auth, sync) is now the next phase to start.
- **2026-05-20** — Phase 1.6 inserted + prototype landed. New phase added (§4 Phase 1.6) to deliver the ADR-0001 implied "per-mechanic folder" target; Phase 1's "data-only" was true only for adding a binding to an _existing_ mechanic, not for a new mechanic from scratch (which today still touches 6 central files). Prototype migration: `balance_scale` moved to `src/games/balanceScale/` with colocated `config.ts`, `generator.ts`, `validator.ts`, `View.tsx`, and `register.ts` (side-effect registration). Shared theme palette extracted to `src/games/themes.ts` to break the `data.ts ⇄ <mechanic>/config.ts` cycle. Central files now thin composers: `data.ts` imports `BALANCE_SCALE_CONFIG`, `generators.ts` imports `generateBalanceScale`, `registrations.ts` does one `import './balanceScale/register';`. New mechanic now adds 3 central-file lines (one import per central file) + a folder, down from 6 central-file blocks + 2 new files. 573 unit + lint + lint:dead + format:check + prod build green. 18 remaining mechanics tracked in §4 Phase 1.6 subtask list.
- **2026-09-25** — Stats/achievements P1 closed. Most of it had already shipped (earned vs. spendable split 2026-04-27, locked-card contrast 2026-05-12) without the row being updated. Remaining work: `StatsModal` star labels aligned with `ShopModal` (ET "Tähe saldo" / "Kokku teenitud tähed", EN "Star balance"), lifetime-stars card restyled neutral so it no longer reads as a second balance, `StatsDashboard` achievements tile shows `unlocked / total` like the achievements modal, and achievement descriptions updated to current game titles in both locales (e.g. "Mõõtühikute", "Arvude võrdlemise", "Laevade uputamise", EN "Word Cascade" instead of the legacy uppercase). New `StatsModal` test pins balance and lifetime to separate cards.
- **2026-09-25** — Roadmap checked against the code. Current state (§2) no longer carries counts that drift; the Content packs row is closed (scene pack 8 → 20, Shape Shift 20 → 25); the P2 row records that feedback shipped and task prompts did not; Phases 0, 1, 1.5 and 1.6 carry done markers, Phase 1.6 moved after 1.5; Phase 2 auth and logging follow khe-meta ADR-004 and the existing Loki/Grafana; the change-log entries named Phase 3.5 / 5 / 6 are marked as learner-migration steps, not roadmap phases.
- **2026-09-25** — Standard games P2 closed. Word Builder, Letter Match, Unit Conversion and Compare Sizes show a short task prompt between the task and the answers, as Syllables does; Compare Sizes' small "Vali sümbol" label under the question mark gave way to it. The Letter Match "how to play" text described an older mechanic (a letter at a position in a word) and now matches the game: uppercase letter shown, pick its lowercase form.
- **2026-09-25** — Phase 3 slice 1 landed: themes in the shop, no server. New `src/meta/` context (theme catalog, WCAG contrast check, purchase and apply rules) with its own coverage threshold; themes are folders under `src/meta/themes/<id>/`, so adding one is a data drop. `gameStore` v9 adds `ownedThemeIds` and the `buyTheme` / `applyTheme` actions; `ThemeApplier` writes `--app-bg`, `--app-bg-image` and `--app-accent` on `<html>`, read by `.app-bg`. The game screen's answer flash still overrides the colour, the art stays.
- **2026-09-25** - New §5 Ambitions: adaptive learning engine (A1), measured learning effect (A2), open Estonian curriculum content (A3), offline-first installable app (A4), accessibility as a first-class goal (A5), each with its asset, first measurable step, dependencies and risk. Open decisions, exclusions and change log renumbered to §6-§8. Checking the code for A1 found that per-skill stats are lifetime counters, `lastSeen` is never read (fact selection is weakness-weighted, not time-spaced), and no individual attempt is stored; checking for A4 found no manifest or service worker behind the "PWA only" line.
- **2026-09-28** - Backend language decided at estate level (khe-meta ADR-004): TypeScript/Node for Phase 2, not the Java/Spring Boot default this roadmap recommended, because last-write-wins sync is thin and the server can share the frontend engine. `khe-trips` takes Spring Boot, and the third option in §6 is dropped. Phase 2 deploys as a CI-built image pinned in khe-homelab (khe-meta ADR-008).
- **2026-10-23** - Phase 1.7 (game feel, rounds and progression) inserted before Phase 2: correctness and a play-through audit, then the round, feedback and journey design, the shared layer and each game's growth. §2 debt names the missing session arc and cross-game progression; Phase 3 hands its local economy rules to Phase 1.7.
- **2026-10-23** - Phase 1.7 Run 1 done: the defects inside the games fixed (snake scoring per apple, fact drill reset and pause, BattleLearn cells, one level ladder over two-track packs, one answer per tap, Time Match on the 12-hour dial, achievements across bindings, descriptions, dead code), game-feel E2E added, and all 19 menu entries played for the product audit. What the audit left, including level 6 playing easier than level 5 in some packs, is Run 2 input.
- **2026-10-24** - Phase 1.7 Run 2 done: the operator chose from two Design canvases, recorded in ADR 0005 (rounds with their own lives, a level per three rounds that reach their goal, progress and rewards per learner, today's path with a streak and an album, a parent's focus behind a PIN, the free stars behind a demo switch). Phase 1.7 now runs to Run 10; voice, a story world and the parent's view of skills come after it.
- **2026-11-18** - A4 done: the app installs to a home screen and plays offline (estate ADR-041), and opened directly or installed it shows the product view instead of the KHE frame (estate ADR-035 point 11).
- **2026-11-27** - Tähistaevas, first run: the star game becomes the real Estonian sky in WebGL (three.js in a lazy chunk, d3-celestial data, [ADR 0007](docs/decisions/0007-immersive-play-area-and-webgl.md)): 38 constellations from 59° N set on the evening each is best seen, drawn, named, drawn from memory and found in the sky, a found card with sourced folk names and stories, and Minu taevas with its season rings. Creatures, the night clock, treasures and the owl follow.
- **2026-11-27** - Tähistaevas, second run: the play layer. The ten easy constellations come alive as line-art creatures, each task runs on a night-before-dawn clock (a time budget from level 5), hidden treasures show when zoomed in, a night owl reads the task and hints, and a full season lights up in Minu taevas. Levels 5-8 draw from the easy and medium tiers, traced ones first.
- **2026-11-27** - The game screen on a phone plays under one 56px bar (home, round, hearts, stars, menu) with the KHE header hidden (estate ADR-035 point 11); level and score move into the game menu, which on every width also holds the game description and the theme toggle ([ADR 0004](docs/decisions/0004-dark-theme-and-light-stage.md)). Tähistaevas hides the tip button under its cards and frames the found figure above the card.
- **2026-11-28** - Phase 1.7 Run 4 done: stars, stats, achievements, high scores and owned themes belong to each learner (store v11 moves the device's to the learner active at the update), a reached round gives five to eleven stars and the dearest theme costs 90, the shop's free stars sit behind a switch in settings, and BattleLearn's star cell gives a star and its heart cell a round life.
- **2026-11-28** - Phase 1.7 Run 6 done: the menu opens on today's path, three rounds picked from the learner's weakest skills or a parent's focus, games that need reading left out under seven. Each round that reaches its goal puts the next animal sticker in the album, the last one finishes the day and grows the streak, and the end screen leads to the next round of the path. The album is its own page with the path stickers and one per achievement. Lapsevanemale in settings sets a four-digit PIN, kept as a salted hash, in front of the focus; a forgotten PIN clears the PIN and the focus, never progress (ADR 0005 amended). Store v12.
- **2026-11-28** - Phase 1.7 Run 5 done: feedback stays where the child looks. A right answer fills its button with a tick, a wrong one gets a red border and a cross and the right one is outlined in green, Pattern explains under its train instead of in a sheet, a lost life pulses in the bar, three right in a row shows one line at the top, BattleLearn's star flies to the counter, and achievements and a new level wait for the end screen, each with its own soft tone. Tips open only from their button.
- **2026-12-23** - The app becomes Nupukas and leaves the KHE family look: a home scene with today's three games standing in it, a picker, an album, a parent's page, one bar and menu in every game, one arrival scene at a round's end, drawn pictures instead of emoji, and light only ([ADR 0009](docs/decisions/0009-nupukas-one-lit-shell.md)). Kaalud's play is the first in the lit world ([ADR 0008](docs/decisions/0008-lit-world-in-pictures.md)) and the sounds are wood, water and a kannel. The other 18 play areas keep their old layout in new paints; each moves in on its own.
- **2026-12-23** - Laevade uputamine and Kujundite jooks move into the lit world ([ADR 0008](docs/decisions/0008-lit-world-in-pictures.md)). In the ships a right answer gives three cones to shoot into the mist and only a miss uses one up, the largest board is 7x7, and the questions are shorter. In the run a squirrel stops at each of five gates until the child picks a shape, with 23 gate questions in place of seven. In both only a wrong answer costs a life (ADR 0005 amended), and the hint that slowed time is gone.
- **2026-12-23** - Sõnameister, Silbimeister and Tähedetektiiv move into the lit world as one place, the squirrel's oak ([ADR 0008](docs/decisions/0008-lit-world-in-pictures.md)). The child taps or drags blocks onto a log, a wrong word keeps its right blocks, and the squirrel climbs to its nest through the round. The hint that takes a letter away is offered only when there is one to take, and the next-letter hint also mends a wrong place. Three words are divided by the Estonian rule now: pit-sa, lib-li-kas, po-lit-sei.
- **2026-12-23** - Kujundite jooks gets five stretches with a move of their own: stumps, lily leaves, ropes, a slide and a glide, with a gate after each. A fall goes a few steps back, never to the gate. The nuts of every round stay in the learner's nest, where they bring new squirrels (ADR 0005 amended, store v13).
- **2026-12-23** - The animals of the lit world come alive ([ADR 0008](docs/decisions/0008-lit-world-in-pictures.md)): they blink, look round, breathe, sing and walk, and face the way they go; the fox, the bear, the hedgehog, the duck and the train had gone backwards. Sounds are also heard with an iPhone's silent switch on.
- **2026-12-24** - The last old games are new: Numbrimadu, Sõnakosk, Tehtesprint, Roborada and Kujundaja play in the lit world ([ADR 0008](docs/decisions/0008-lit-world-in-pictures.md)). A game begins where the learner's age does, a round without a lost life raises the level at once, and the end screen says what a coming level brings (ADR 0005 amended). The games made earlier bring something new further up too: three equal unknowns on the scale, differences and products for the magpie, longer patterns, a time so much later, a word and its translation.
- **2026-12-24** - The school games' levels follow the national curriculum: 1 to 4 for the kindergarten, 5 to 8 for grade 1, 9 to 12 for grade 2 and 13 on for grade 3 and past it, and a game begins at the child's school stage in place of the age (ADR 0005 amended). New to ask: some 500 Estonian words with a picture and their syllables, spelling gaps, the order of the alphabet, solids, mirror halves and perimeters, word problems, times earlier and later, half metres and tonnes, and tales in Peitus of who was where before.
- **2026-12-24** - Fun first, and understood without reading (ADR 0005, 0008 and 0009 amended): signs in place of words on a child's buttons, a first move that everything else goes dim for, and today's path with at most one game with sums, never the first. The ships are shot at once and shown only when sunk, the snake eats berries until a big apple brings the sum, the sprint is a leap to one of three stones, the scale tips with every weight, the bridge's logs lie in true length, Peitus and Päev kellaga show the goal as a picture, and the magpie begins by showing a pair. A blind look at the games with every word wiped found what to change.
- **2026-12-24** - Tähistaevas anew, in the lit world ([ADR 0007](docs/decisions/0007-immersive-play-area-and-webgl.md), [ADR 0008](docs/decisions/0008-lit-world-in-pictures.md)): a figure stands over a night camp and the child turns tonight's sky until its stars fit, and from level 6 on finds figures by their pattern. No star has to be hit, so it plays on a small phone. Drawing star by star, naming, the dawn clock and paid hints go; what a learner found stays and stands alive in Minu taevas.
- **2026-12-25** - Every game gone through once more for what a child sees as done, what is left and where to go on (ADR 0005 and 0008 amended), and the path no longer ends until tomorrow: home is the child's own camp, every three games bring a pick of one thing for it and an animal moves in, and a full camp sends the raft down a river map from summer to autumn, winter and the sea ([ADR 0005](docs/decisions/0005-rounds-and-progress-per-learner.md) points 4, 6 and 7, [ADR 0009](docs/decisions/0009-nupukas-one-lit-shell.md) point 3, store v17). The streak of days and the path's stickers go; the stickers earned so far became picks.
- **2026-12-25** - Home says what it is: the three next games stand by name under the camp with a line for what they bring, the map shows only when the raft sails, the full camps moved to the album, and every Estonian text is written anew as one would say it to a child ([ADR 0009](docs/decisions/0009-nupukas-one-lit-shell.md) points 3 and 7). Three games have new Estonian names: Tehtesprint is Võidujooks, Kujundaja is Klotsipildid and Päev kellaga is Keera kella.
- **2026-12-25** - Oma mets, the first game of nature: forty Estonian forest animals ask for help, thirteen kinds of it are short games of their own (following tracks, taking the young to their families, knowing a voice, the fox's hunt, the beaver's dam), and each brings a part of that animal's page in the child's forest book (store v18, [ADR 0002](docs/decisions/0002-learner-profile.md), 0005, 0007 and 0008 amended). The calls are recordings under open licences.
- **2026-12-25** - Lallipall, the first game only for fun: a grinning ball is pulled back and let fly, bounces and knocks crates down in a bog, on the ice and on a beach, with six animals that send it on in their own ways, eight hats to win and a game for two on one device (store v19, [ADR 0007](docs/decisions/0007-immersive-play-area-and-webgl.md) point 6, 0002, 0005 and 0008 amended). It is the second game in live 3D.
- **2026-12-26** - The app is Lallipall: the laughing ball of the game for fun gives it its name, a flat logo and its icons, and is at the child's side from the first start to the end of every round ([ADR 0009](docs/decisions/0009-nupukas-one-lit-shell.md) points 1 and 8). He lives in the camp with the hat won in his game, rides the raft, and comes to be glad, or to sit by quietly, when a round is over. His own game is now Lenda, Lallipall!. The address and every learner's progress stay.
- **2026-12-26** - Four reasons to come back: a child's own record stands at a round's end in Numbrimadu, Võidujooks and Laulurong; the third game of a set is the child's own pick; twenty guests come to visit the full camps; and a song made in Laulurong is kept and sung in the camp, from grade 2 on laid on a board of high and low notes, with a song to repeat as the last train (store v21, [ADR 0002](docs/decisions/0002-learner-profile.md), 0005 and 0009 amended).
- **2026-12-26** - Five friends for Lenda, Lallipall!: Nunnu, Ossu, Liisu, Krästu and Muki come one by one, each on a track that shows what only that one can do in the air, and fly on every track from then on. Once all have come, six tracks let the child find out whom to throw (ADR 0002, 0005 and 0009 amended).
- **2026-12-27** - Lallipall's friends are balls by name too, in both languages: Krästupall, Nunnupall, Ossupall, Mukipall and Liisupall.
- **2026-12-27** - Every animal moves on real joints ([ADR 0008](docs/decisions/0008-lit-world-in-pictures.md)): it gets up, walks, trots or leaps on its own legs, sits down again and does not slide. The animals of a camp hop when they are touched, and in the camps and Oma mets they call with their real voices, each one short clean call; Laulurong keeps its notes.
- **2026-12-27** - Öine metsakoor, a game of listening: a dark forest calls, and those the child finds by ear come to the fire, the birds on the wing to the trees, until they are a choir of its own. Two, three and four voices at once, who calls first, and who fell silent ([ADR 0005](docs/decisions/0005-rounds-and-progress-per-learner.md) and 0008 amended).
- **2026-12-27** - Three games without an end, food for the camp and room in it: Numbrimadu, Võidujooks and Sõnakosk go on until three are wrong, as hard as the child's answers make them ([ADR 0005](docs/decisions/0005-rounds-and-progress-per-learner.md)); a game won brings food that the child gives to an animal who eats it; and each camp is two phones wide and moved by the finger ([ADR 0009](docs/decisions/0009-nupukas-one-lit-shell.md)).
