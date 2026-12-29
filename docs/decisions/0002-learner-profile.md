# ADR-0002: Learner identity separates from difficulty tier

- **Status:** Accepted (2026-04-23), amended 2026-12-24, 2026-12-25, 2026-12-26 and 2026-12-27
- **Supersedes:** none
- **Superseded by:** none
- **Related:** [ADR-0001](0001-bounded-contexts.md)

## Context

The current identity concept in the codebase is `Profile`, defined in `src/types/profile.ts` and `src/types/game.ts:27`:

```ts
export type ProfileType = 'starter' | 'advanced';

export interface Profile {
  id: ProfileType;
  label: string;
  desc: string;
  levelStart: number;
  difficultyOffset: number;
  emoji: string;
}
```

A `ProfileType` is two values — `'starter'` and `'advanced'` — and each profile conflates four different things:

1. Who the learner is (`label`, `emoji`)
2. What difficulty tier they start at (`levelStart`, `difficultyOffset`)
3. How their progress is stored (`gameStore.levels[profileType][gameType] = number`)
4. Which UX to render (current code branches on `profile === 'starter'` in a few places)

The conflation has three concrete problems:

- **Difficulty is per-profile, not per-skill.** A learner who is strong at counting but weak at reading gets the same level in both. The current adaptive-difficulty engine (`src/engine/adaptiveDifficulty.ts`) can nudge within a profile but cannot express the fact that mastery of one skill is independent of mastery of another.
- **Adult persona cannot be expressed.** `ROADMAP.md` §5 targets a second persona (adult) that shares the engine but needs a different UX register (calmer visuals, spaced-repetition cadence, different copy voice). Adding `'adult'` as a third `ProfileType` value only multiplies the `levels[profile][gameType]` space; it does not model what actually changes between kid and adult.
- **Identity has no stable handle.** Profile is a category, not a name. Two children sharing the device cannot have separate inventories and achievements because they share `'starter'` or `'advanced'`. Phase 2 sync cannot key server state on `ProfileType`.

The Learner bounded context introduced in [ADR-0001](0001-bounded-contexts.md) needs a concrete aggregate root. This ADR defines it.

## Decision

Introduce `LearnerProfile` as the root aggregate of the Learner context. Deprecate `Profile` and `ProfileType` in their current form.

```ts
type Persona = 'kid' | 'adult';

interface LearnerProfile {
  id: string; // uuid, stable across renames
  displayName: string;
  persona: Persona; // drives UX register, not difficulty
  ageHint?: number; // optional, for default content curation only
  schoolStage?: SchoolStage; // since 2026-12-24, see point 3
  preferences: {
    locale: 'et' | 'en';
    theme?: string; // meta-progression context populates this
  };
  skillMastery: Record<SkillId, SkillMastery>; // SkillId arrives in Phase 1
  createdAt: number;
  updatedAt: number;
}

interface SkillMastery {
  skillId: SkillId;
  level: number;
  rollingStats: { attempts: number; correct: number; avgResponseMs: number };
  lastPlayedAt: number;
}
```

Four properties of this shape are load-bearing:

1. **`persona` drives UX register, nothing else.** It is not age. It is not relationship. It is not mode. It is the bundle of visual register, motion scale, copy voice, and session cadence targets. `'kid'` and `'adult'` is the minimum set the product currently supports; `'teen'` is a cheap future addition; anything orthogonal (e.g. "family mode", "classroom mode") goes elsewhere, not in `persona`.
2. **Difficulty is per-skill, via `SkillMastery`.** There is no `difficultyOffset` on the profile. The adaptive engine reads from `skillMastery[skillId].level` and writes back to the same record.
3. **`ageHint` is optional and advisory.** It exists so that when a new adult profile is created, the default content pack suggestions skew accordingly. Since 2026-12-24 the profile also has an optional `schoolStage`, which says at which level a game begins (ADR-0005 point 3) and when the path brings it (point 6); an `ageHint` given before stands for the stage of that age. What the child does from there on sets the difficulty, and a stage that is not known holds nothing back.
4. **`id` is a uuid.** Not an incrementing integer, not a slug. Sync requires stability under rename; the same learner on two devices must share an id without collision.

**What a learner has met is theirs (2026-12-24).** `seen` keeps, for each game, when each word, sum, figure or question was last asked and when it was missed, at most 200 a game, and 600 in the word games, whose pools are that large. A game with a fixed pool deals what was missed on an earlier day first, then what was never met, then what was met longest ago; one that makes its tasks up deals several and takes the best by the same order. Before, a list per device held the last items of three games and the rest was forgotten when the app closed, so siblings took each other's new tasks and yesterday's came back today. A library that schedules reviews (`ts-fsrs`) was set aside: it plans cards that somebody grades, while most tasks here are made up at a level when they are dealt.

**A learner has a forest of their own (2026-12-25).** `forest`, beside `meta` as the camps are, keeps where its year is, who asks for help, which parts of each animal's page are won, how often each kind of help is done, and what the child has built or grown there (Oma mets, `src/engine/ownForest.ts`). It is state of its own and not a mastery: a part once won stays, also when the fact is forgotten.

**And what they won in Lallipall (2026-12-25).** `ball`, beside `forest` (store v19), keeps the tracks cleared, each once, and the hat he wears; which hats are won follows from the number of tracks, and which friends have come from their own tracks among them (`src/engine/lallipall.ts`). `ball.since` counts the tracks cleared in rounds since the last friend's track (2026-12-26); without it the count is 0, so the store keeps its version, and an older build that drops it only makes the next friend come later. `golden` (store v20, 2026-12-26) keeps the tracks cleared with as few throws as a golden crate asks. It stands beside `ball` and not in it, since a build from before it writes `ball` back without what it does not know.

**And how far they have climbed its map (2026-12-29).** `ladder` (store v23) keeps the stars of each track, the throws that missed, the crates opened, how far the map was open from the start, and the hat he wears; friends and hats follow from the crates. Who had `ball` begins as far up as it went, with the same friends and hats, and what the map's draft had won on the device is joined in. Two saves of one learner are joined track by track, since most of a climb is made within one visit. `ball` and `golden` are no longer written; they stay for a while so that the older game could come back with them.

**And what they come back for (2026-12-26, store v21).** Three more fields stand beside `meta` for the same reason. `songs` holds the songs made in Laulurong and kept, at most 24 (`src/engine/song.ts`); `records` the quickest won race in each of Võidujooks's games and the longest song repeated (`src/meta/records.ts`), while the longest snake stays in the stats, where it was; `guests` who has come to visit the full camps and how many are still to be asked (`src/meta/guests.ts`).

**And the food for the camp (2026-12-27, store v22).** `food`, beside them for the same reason, holds what the child has brought from the games and not given yet, at most three (`src/meta/food.ts`). The points of an endless game are in `records` under `climb:<game>`, so they needed no version.

## Alternatives considered

**Retrofit `Profile` with a `persona` field.** Leaves `difficultyOffset` and `levelStart` in place. Rejected — the four-way conflation above remains, and the migration cost is not meaningfully smaller than doing it right.

**Two separate types, `KidProfile` and `AdultProfile`.** Rejected — every store, selector, and UI component then branches on the discriminator. A tagged union with a single `persona` discriminator expresses the same intent with none of the branching.

**Per-skill profiles with no top-level `LearnerProfile`.** The learner becomes an emergent property of their skill records. Rejected — achievements, inventory, wallet, and theme ownership all need a stable identity to attach to. A top-level aggregate is required for the Meta-progression context (ADR-0001) to function.

**Keep `ProfileType` but add `'adult'` as a third tier.** Rejected — worst of both worlds: adds a code branch everywhere without solving the difficulty-per-skill problem, and commits the project to growing `ProfileType` indefinitely.

**Full identity service now — email, password, PII, birth year.** Rejected for this phase. `LearnerProfile.id` is enough identity for the client-only MVP. Phase 2 backend introduces auth (magic link per ROADMAP §4 Phase 2), at which point `LearnerProfile` links to an `AccountIdentity` record; the aggregate boundary does not move.

## Consequences

**Positive.**

- The adult persona from `ROADMAP.md` §5 becomes a data change: create a `LearnerProfile` with `persona: 'adult'`. No new code branches.
- Difficulty matches how learning actually works: a child may be at level 5 for `multiplication_1_10` and level 2 for `estonian_vocabulary_a1`. The engine already supports per-dimension progression; this ADR lets the data model reflect it.
- Collection, inventory, achievement, and wallet ownership (Meta-progression context, ADR-0001) all attach to a stable `LearnerProfile.id`.
- Phase 2 backend sync has an obvious boundary: one `LearnerProfile` row server-side per learner, with a one-to-many to `SkillMastery` rows.
- Multiple learners on one device become cheap. Today there is one active `profile` string; tomorrow `gameStore` holds a `LearnerProfile[]` and an `activeLearnerId`.

**Negative.**

- This ADR cannot be implemented in isolation. `SkillId` is defined by the Curriculum context, which is Phase 1 work. Until Phase 1 names skills, the `skillMastery` field stays empty.
- Migration from existing localStorage data requires a mapping from the current `(ProfileType, gameType) → level` matrix onto `(SkillId) → SkillMastery.level`. The mapping itself becomes a Phase 1 deliverable and must be covered by a round-trip test before old data is discarded.
- UX-register implementation (theme, typography, motion scale, copy voice) is Phase 5 work. Until then, `persona` is stored but not visually differentiated.

**Irreversible commitments.**

- `LearnerProfile.id` format (uuid) is persisted the moment the first profile is created. Changing it later means migrating every persisted record and every server reference.
- `persona` enum values carry UX-register meaning. Once shipped, values cannot be repurposed without a visible product change.
- `ageHint` remains optional forever. Making it required in a future ADR would break every profile that predates the change.

## References

- [ADR-0001](0001-bounded-contexts.md) — Learner is one of five bounded contexts.
- `ROADMAP.md` §5 — adult UX register; §4 Phase 1 — where the `Skill` vocabulary and the migration arrive.
- `src/types/profile.ts`, `src/types/game.ts:27` — current `Profile` and `ProfileType` to be deprecated.
- `src/stores/gameStore.ts` — current `levels[profile][gameType]` structure to be migrated.
- `src/engine/adaptiveDifficulty.ts` — current adaptive engine; rewires to read `SkillMastery` in Phase 1.
