import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createStats } from '../../engine/stats';
import { APP_KEY } from '../../games/data';
import { LANGUAGE_VOCABULARY_SKILL } from '../../curriculum/skills/language';
import {
  MATH_GEOMETRY_SHAPES_SPATIAL_SKILL,
  MATH_GEOMETRY_SHAPES_VERBAL_SKILL,
} from '../../curriculum/skills/math';
import { createLearnerMeta } from '../../meta/learnerMeta';
import { EMPTY_BALL, EMPTY_CLIMB, normalizeClimb } from '../../engine/lallipall';
import { EMPTY_FOREST } from '../../engine/ownForest';

describe('gameStore persist migration', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it('declares an explicit persist version', async () => {
    const { GAME_STORE_VERSION, useGameStore } = await import('../gameStore');

    expect(useGameStore.persist.getOptions().version).toBe(GAME_STORE_VERSION);
  });

  it('migrates legacy serialized payloads during hydration', async () => {
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({
        state: {
          profile: 'starter',
          levels: {
            starter: {
              word_builder: 6,
              word_cascade: 3,
              shape_dash: 2,
              shape_shift: 5,
            },
            advanced: {
              word_builder: 9,
            },
          },
          stats: {
            ...createStats(),
            collectedStars: 2,
          },
          collectedStars: 14,
          hearts: 9,
          featuredGameIds: ['battlelearn', 'word_cascade', 42],
        },
        version: 0,
      }),
    );

    const { GAME_STORE_VERSION, useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();
    const state = useGameStore.getState();

    expect(state.activeLearnerProfile.meta.stars).toBe(14);
    expect(state.activeLearnerProfile.meta.stats.collectedStars).toBe(14);
    expect('hearts' in state).toBe(false);
    expect('favouriteGameIds' in state).toBe(false);
    expect('featuredGameIds' in state).toBe(false);
    expect('playedContentByPack' in state).toBe(false);
    // Legacy `levels` (v4 nested + v5 flat) is folded into the learner's
    // skill mastery so v6 keeps the highest level reached, then dropped from
    // the persisted state.
    expect('levels' in state).toBe(false);
    expect(state.activeLearnerProfile.persona).toBe('kid');
    expect(state.activeLearnerProfile.displayName).toBe('Learner');
    expect(state.activeLearnerProfile.skillMastery[LANGUAGE_VOCABULARY_SKILL.id]?.level).toBe(9);
    expect(
      state.activeLearnerProfile.skillMastery[MATH_GEOMETRY_SHAPES_SPATIAL_SKILL.id]?.level,
    ).toBe(5);
    expect(
      state.activeLearnerProfile.skillMastery[MATH_GEOMETRY_SHAPES_VERBAL_SKILL.id]?.level,
    ).toBe(2);
    // v6 → v7 (Phase 5a): mechanic difficulty seeded from highest skill level
    // among games sharing that mechanic. word_builder and word_cascade share
    // LANGUAGE_VOCABULARY_SKILL (level 9 after starter+advanced merge), but
    // each is its own mechanic id, so each gets difficulty 9 individually.
    expect(state.activeLearnerProfile.mechanicPreference.word_builder?.difficulty).toBe(9);
    expect(state.activeLearnerProfile.mechanicPreference.word_cascade?.difficulty).toBe(9);
    expect(state.activeLearnerProfile.mechanicPreference.shape_shift?.difficulty).toBe(5);
    expect(state.activeLearnerProfile.mechanicPreference.shape_dash?.difficulty).toBe(2);

    const persisted = JSON.parse(localStorage.getItem(APP_KEY) ?? '{}') as { version?: number };
    expect(persisted.version).toBe(GAME_STORE_VERSION);
  });

  it('seeds mechanicPreference from the highest skill level across games sharing a mechanic', async () => {
    // All three snake bindings share mechanic `math_snake`. The migration must
    // keep the highest level reached on any of them so an existing user does
    // not restart from level 1 on the new TASE axis.
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({
        state: {
          levels: {
            starter: {
              addition_snake: 4,
              subtraction_snake: 7,
              multiplication_snake: 2,
            },
          },
          stats: createStats(),
          hearts: 3,
        },
        version: 5,
      }),
    );

    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();
    const state = useGameStore.getState();

    // math_snake mechanic should pick up the max (7) across all three snake
    // bindings, even though each binding maps to its own skill.
    expect(state.activeLearnerProfile.mechanicPreference.math_snake?.difficulty).toBe(7);
  });

  it('exposes mechanic difficulty via getLevelForGame for snake mechanic', async () => {
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({
        state: {
          levels: { starter: { addition_snake: 5 } },
          stats: createStats(),
          hearts: 3,
        },
        version: 5,
      }),
    );

    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();
    // All snake bindings share mechanic `math_snake`, so the mechanic
    // difficulty drives the level for every snake binding (not just the one
    // that was levelled up).
    expect(useGameStore.getState().getLevelForGame('subtraction_snake')).toBe(5);
    expect(useGameStore.getState().getLevelForGame('multiplication_snake')).toBe(5);
  });

  it('migrates a v9 store with hearts and levels: hearts go, levels become reached levels', async () => {
    const { createLearnerProfileFromLegacyProgress } = await import('../../learner');
    const base = createLearnerProfileFromLegacyProgress({
      displayName: 'A',
      legacyProfileId: '__active__',
      levelsByProfile: { __active__: {} },
      locale: 'et',
      now: 0,
    });
    const active = {
      ...base,
      id: 'a',
      mechanicPreference: {
        math_snake: { mechanicId: 'math_snake', difficulty: 4, lastUpdatedAt: 0 },
      },
    };
    const sibling = {
      ...base,
      id: 'b',
      displayName: 'B',
      mechanicPreference: {
        word_builder: { mechanicId: 'word_builder', difficulty: 2, lastUpdatedAt: 0 },
      },
    };
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({
        state: {
          hearts: 2,
          stars: 7,
          learners: [active, sibling],
          activeLearnerId: 'a',
          activeLearnerProfile: active,
        },
        version: 9,
      }),
    );

    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();
    const state = useGameStore.getState();

    expect('hearts' in state).toBe(false);
    expect(state.activeLearnerProfile.meta.stars).toBe(7);
    expect(state.activeLearnerProfile.mechanicPreference.math_snake).toMatchObject({
      difficulty: 4,
      highestLevel: 4,
      roundsReached: 0,
    });
    expect(state.getLevelForGame('addition_snake')).toBe(4);
    expect(state.getLevelProgress('addition_snake').highestLevel).toBe(4);
    const b = state.learners.find((l) => l.id === 'b');
    expect(b?.mechanicPreference.word_builder).toMatchObject({ highestLevel: 2, roundsReached: 0 });
    expect(JSON.parse(localStorage.getItem(APP_KEY) ?? '{}').state.hearts).toBeUndefined();
  });

  it('gives every learner of a v12 store an empty nest, and keeps the rest', async () => {
    const { createActiveLearnerProfile } = await import('../gameStoreHelpers');
    const { nestNuts: _, ...v12Meta } = { ...createLearnerMeta(), stars: 7 };
    const learner = {
      ...createActiveLearnerProfile(),
      id: 'mia',
      meta: v12Meta,
    };
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({
        state: {
          learners: [learner],
          activeLearnerId: 'mia',
          activeLearnerProfile: learner,
        },
        version: 12,
      }),
    );
    const { GAME_STORE_VERSION, useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();

    const { learners, activeLearnerProfile, addNestNuts } = useGameStore.getState();
    expect(activeLearnerProfile.meta).toEqual({ ...createLearnerMeta(), stars: 7 });
    expect(learners[0]?.meta).toEqual(activeLearnerProfile.meta);
    addNestNuts(12);
    addNestNuts(0);
    addNestNuts(5);
    const stored = JSON.parse(localStorage.getItem(APP_KEY) ?? '{}');
    expect(stored.version).toBe(GAME_STORE_VERSION);
    expect(stored.state.learners[0].meta.nestNuts).toBe(17);
  });

  it('shows the move of every game once more to a v15 learner', async () => {
    const { createActiveLearnerProfile } = await import('../gameStoreHelpers');
    const { movesShown: _, ...v15Meta } = createLearnerMeta();
    const learner = { ...createActiveLearnerProfile(), id: 'mia', meta: v15Meta };
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({
        state: { learners: [learner], activeLearnerId: 'mia', activeLearnerProfile: learner },
        version: 15,
      }),
    );
    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();
    const shown = () => useGameStore.getState().activeLearnerProfile.meta.movesShown;
    expect(shown()).toEqual([]);
    // One snake shows it for all of them.
    useGameStore.getState().noteMoveShown('addition_snake');
    useGameStore.getState().noteMoveShown('subtraction_snake');
    expect(shown()).toEqual(['math_snake']);
  });

  it('gives a v17 learner an empty forest, and leaves one an older build wrote back', async () => {
    const { createActiveLearnerProfile } = await import('../gameStoreHelpers');
    const { forest: _, ...v17 } = createActiveLearnerProfile();
    const learner = { ...v17, id: 'mia' };
    const own = { ...EMPTY_FOREST, step: 4, book: { duck: ['home' as const] }, oaks: 2 };
    const other = { ...learner, id: 'jaan', forest: own };
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({
        state: {
          learners: [learner, other],
          activeLearnerId: 'mia',
          activeLearnerProfile: learner,
        },
        version: 17,
      }),
    );
    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();
    const forestOf = (id: string) =>
      useGameStore.getState().learners.find((one) => one.id === id)?.forest;
    expect(forestOf('mia')).toEqual(EMPTY_FOREST);
    expect(forestOf('jaan')).toEqual(own);
    const grown = { ...own, lodge: true };
    useGameStore.getState().changeForest(() => grown);
    expect(forestOf('mia')).toEqual(grown);
    expect(forestOf('jaan')).toEqual(own);
  });

  it('gives a v18 learner no tracks of Lallipall, and leaves what an older build wrote back', async () => {
    const { createActiveLearnerProfile } = await import('../gameStoreHelpers');
    const { ball: _, ...v18 } = createActiveLearnerProfile();
    const learner = { ...v18, id: 'mia' };
    const own = { cleared: ['bog-1', 'ice-1', 'beach-1'], hat: 'bobble' as const };
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({
        state: {
          learners: [learner, { ...learner, id: 'jaan', ball: own }],
          activeLearnerId: 'mia',
          activeLearnerProfile: learner,
        },
        version: 18,
      }),
    );
    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();
    const ballOf = (id: string) =>
      useGameStore.getState().learners.find((one) => one.id === id)?.ball;
    expect(ballOf('mia')).toEqual(EMPTY_BALL);
    expect(ballOf('jaan')).toEqual({ ...own, since: 0 });
  });

  it('gives a v19 learner no golden crates, and keeps each one once', async () => {
    const { createActiveLearnerProfile } = await import('../gameStoreHelpers');
    const { golden: _, ...v19 } = createActiveLearnerProfile();
    const learner = { ...v19, id: 'mia' };
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({
        state: {
          learners: [learner, { ...learner, id: 'jaan', golden: ['bog-2', 'bog-2', 7] }],
          activeLearnerId: 'mia',
          activeLearnerProfile: learner,
        },
        version: 19,
      }),
    );
    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();
    const goldenOf = (id: string) =>
      useGameStore.getState().learners.find((one) => one.id === id)?.golden;
    expect(goldenOf('mia')).toEqual([]);
    expect(goldenOf('jaan')).toEqual(['bog-2']);
  });

  describe('the map of Lallipall (v23)', () => {
    const DRAFT = { at: 4, won: { 0: 3, 1: 2 }, missed: { 2: 5 }, opened: [1, 5] };
    const friends = ['friend-nunnu', 'friend-ossu'];
    const ball = {
      cleared: [...friends, ...Array.from({ length: 10 }, (_, i) => `bog-${i}`)],
      hat: 'goggles' as const,
      since: 2,
    };
    /** The learners of a stored version, brought up to date; the first is the active one. */
    const bring = async (version: number, ...own: object[]) => {
      const { createActiveLearnerProfile } = await import('../gameStoreHelpers');
      const { ladder: _, ...before } = createActiveLearnerProfile();
      const learners = own.map((one, i) => ({ ...before, ...one, id: `l${i}` }));
      localStorage.setItem(
        APP_KEY,
        JSON.stringify({
          state: { learners, activeLearnerId: 'l0', activeLearnerProfile: learners[0] },
          version,
        }),
      );
      const { useGameStore } = await import('../gameStore');
      await useGameStore.persist.rehydrate();
      return useGameStore.getState().learners;
    };

    it('begins empty for who had nothing, and where the older game was left for who had', async () => {
      const [none, some] = await bring(22, {}, { ball, golden: ['bog-1'] });
      expect(none!.ladder).toEqual(EMPTY_CLIMB);
      expect(some!.ladder).toMatchObject({ won: {}, from: 12, hat: 'goggles' });
      // What the older game kept is there for it, should it come back.
      expect([some!.ball, some!.golden]).toEqual([ball, ['bog-1']]);
    });

    it('takes in what the draft had won, each learner their own, and leaves it on the device', async () => {
      localStorage.setItem('lallipall_draft:l1', JSON.stringify(DRAFT));
      const [none, some, other] = await bring(22, {}, { ball }, {});
      expect(some!.ladder).toMatchObject({ won: DRAFT.won, missed: DRAFT.missed, from: 12 });
      expect(some!.ladder.opened).toEqual(expect.arrayContaining([1, 2, 5, 9]));
      expect(some!.ladder.hat).toBe('goggles');
      expect([none!.ladder, other!.ladder]).toEqual([EMPTY_CLIMB, EMPTY_CLIMB]);
      expect(localStorage.getItem('lallipall_draft:l1')).not.toBeNull();
    });

    it('gives what the first draft kept for the whole device to the active learner, hat and all', async () => {
      localStorage.setItem('lallipall_draft', JSON.stringify(DRAFT));
      const [active, other] = await bring(22, {}, {});
      expect(active!.ladder).toEqual(normalizeClimb({ ...DRAFT, hat: 'bobble' }));
      expect(other!.ladder).toEqual(EMPTY_CLIMB);
    });

    it('joins its own map with what an older build has added since', async () => {
      const ladder = { ...EMPTY_CLIMB, won: { 0: 3 }, opened: [5], hat: 'bobble' as const };
      const [one] = await bring(22, { ladder, ball });
      expect(one!.ladder).toMatchObject({ won: { 0: 3 }, from: 12, hat: 'bobble' });
      expect(one!.ladder.opened).toContain(4);
    });

    it('stays as it is once it is there', async () => {
      const ladder = { ...EMPTY_CLIMB, won: { 0: 3 } };
      localStorage.setItem('lallipall_draft:l0', JSON.stringify(DRAFT));
      const [one] = await bring(23, { ladder, ball });
      expect(one!.ladder).toEqual(ladder);
    });
  });

  it('gives a v20 learner an empty shelf, no records and no guests, and keeps everything else', async () => {
    const { createActiveLearnerProfile } = await import('../gameStoreHelpers');
    const {
      songs: _songs,
      records: _records,
      guests: _guests,
      ...v20
    } = createActiveLearnerProfile();
    const mia = {
      ...v20,
      id: 'mia',
      golden: ['bog-2'],
      camps: { ...v20.camps, things: { ...v20.camps.things, summer: ['seats'] }, sets: 3, owed: 1 },
      meta: { ...v20.meta, stars: 42, stats: { ...v20.meta.stats, maxSnakeLength: 19 } },
    };
    const broken = { songs: 'la', records: [1], guests: { here: ['dragon'], owed: -3 } };
    const song = [{ who: 'owl', height: 3 }, ...Array(7).fill(null)];
    const kept = { songs: [song], records: { echo: 6 }, guests: { here: ['moose'], owed: 1 } };
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({
        state: {
          learners: [mia, { ...mia, id: 'jaan', ...broken }, { ...mia, id: 'ott', ...kept }],
          activeLearnerId: 'mia',
          activeLearnerProfile: mia,
        },
        version: 20,
      }),
    );
    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();
    const learner = (id: string) => useGameStore.getState().learners.find((one) => one.id === id);
    const empty = { songs: [], records: {}, guests: { here: [], owed: 0 } };
    expect(learner('mia')).toEqual({ ...mia, ...empty });
    expect(learner('jaan')).toMatchObject(empty);
    expect(learner('ott')).toMatchObject(kept);

    useGameStore.getState().keepRecord('snake', 'addition_snake', 23);
    useGameStore.getState().keepRecord('echo', 'pattern', 4);
    useGameStore.getState().changeSongs((songs) => [...songs, song]);
    expect(learner('mia')).toMatchObject({
      songs: [song],
      records: { echo: 4 },
      meta: { stats: { maxSnakeLength: 23 } },
    });
    expect(learner('ott')).toMatchObject(kept);
  });

  it('gives a v21 learner no food for the camp, and keeps everything else', async () => {
    const { createActiveLearnerProfile } = await import('../gameStoreHelpers');
    const { food: _food, ...v21 } = createActiveLearnerProfile();
    const mia = {
      ...v21,
      id: 'mia',
      records: { echo: 6 },
      guests: { here: ['moose'], owed: 1 },
      camps: {
        ...v21.camps,
        things: { ...v21.camps.things, summer: ['seats'] },
        sets: 3,
        owed: 1,
      },
      meta: { ...v21.meta, stars: 42 },
    };
    const others = [
      { ...mia, id: 'jaan', food: { berries: 1 } },
      { ...mia, id: 'ott', food: ['berries', 'dragon', 'nut', 'berries'] },
    ];
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({
        state: { learners: [mia, ...others], activeLearnerId: 'mia', activeLearnerProfile: mia },
        version: 21,
      }),
    );
    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();
    const learner = (id: string) => useGameStore.getState().learners.find((one) => one.id === id);
    expect(learner('mia')).toEqual({ ...mia, food: [] });
    expect(learner('jaan')).toEqual({ ...mia, id: 'jaan', food: [] });
    expect(learner('ott')).toEqual({ ...mia, id: 'ott', food: ['berries', 'nut'] });
  });

  it('gives a v14 learner an empty memory, and mends a broken one', async () => {
    const { createActiveLearnerProfile } = await import('../gameStoreHelpers');
    const { seen: _, ...v14 } = { ...createActiveLearnerProfile(), id: 'mia' };
    const broken = {
      ...createActiveLearnerProfile(),
      id: 'ott',
      seen: { word_builder: { kala: { at: 5 }, koer: 'x' }, star_mapper: null },
    };
    const state = {
      learners: [v14, broken],
      activeLearnerId: 'mia',
      activeLearnerProfile: v14,
      playedContentByPack: { x: ['kala'] },
    };
    localStorage.setItem(APP_KEY, JSON.stringify({ state, version: 14 }));
    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();

    const { learners } = useGameStore.getState();
    expect(learners[0]?.seen).toEqual({});
    expect(learners[1]?.seen.word_builder).toEqual({ kala: { at: 5 } });
    expect(useGameStore.getState()).not.toHaveProperty('playedContentByPack');
  });

  it('migrates v8 state with no theme ownership', async () => {
    localStorage.setItem(APP_KEY, JSON.stringify({ state: { stars: 12 }, version: 8 }));

    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();

    expect(useGameStore.getState().activeLearnerProfile.meta.ownedThemeIds).toEqual([]);
    expect(useGameStore.getState().activeLearnerProfile.meta.stars).toBe(12);
  });

  it('keeps string theme ids, including unknown ones, and drops the rest', async () => {
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({ state: { ownedThemeIds: ['sea', 7, 'retired', 'sea'] }, version: 8 }),
    );

    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();

    expect(useGameStore.getState().activeLearnerProfile.meta.ownedThemeIds).toEqual([
      'sea',
      'retired',
    ]);
  });

  it('migrates stars from legacy stats when top-level stars are missing', async () => {
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({
        state: {
          stats: {
            ...createStats(),
            collectedStars: 8,
          },
        },
        version: 0,
      }),
    );

    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();

    expect(useGameStore.getState().activeLearnerProfile.meta.stars).toBe(8);
  });

  it('preserves lifetime earned stars separately from spendable balance', async () => {
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({
        state: {
          stars: 4,
          stats: {
            ...createStats(),
            collectedStars: 18,
          },
        },
        version: 2,
      }),
    );

    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();

    expect(useGameStore.getState().activeLearnerProfile.meta.stars).toBe(4);
    expect(useGameStore.getState().activeLearnerProfile.meta.stats.collectedStars).toBe(18);
  });

  it('does not treat legacy spendable-only star balance as lifetime earned stars', async () => {
    localStorage.setItem(
      APP_KEY,
      JSON.stringify({
        state: {
          stars: 50,
          stats: {
            ...createStats(),
            collectedStars: 0,
          },
        },
        version: 2,
      }),
    );

    const { useGameStore } = await import('../gameStore');
    await useGameStore.persist.rehydrate();

    expect(useGameStore.getState().activeLearnerProfile.meta.stars).toBe(50);
    expect(useGameStore.getState().activeLearnerProfile.meta.stats.collectedStars).toBe(0);
  });

  describe('v10 -> v11: rewards move to the learner', () => {
    const deviceRewards = {
      stars: 23,
      score: 900,
      stats: { ...createStats(), gamesPlayed: 4, collectedStars: 31 },
      unlockedAchievements: ['first_game'],
      highScores: { word_builder: 120 },
      ownedThemeIds: ['sea'],
      soundEnabled: false,
      hasSeenTutorial: true,
      favouriteGameIds: ['word_builder'],
      playedContentByPack: { pack: ['x'] },
    };

    async function learnerPair() {
      const { createLearnerProfileFromLegacyProgress } = await import('../../learner');
      const make = (id: string, theme?: string) => {
        const { meta: _meta, ...v10 } = createLearnerProfileFromLegacyProgress({
          id,
          displayName: id.toUpperCase(),
          legacyProfileId: '__active__',
          levelsByProfile: { __active__: {} },
          locale: 'et',
          now: 0,
        });
        return { ...v10, preferences: { locale: 'et', theme } };
      };
      return { a: make('a', 'sea'), b: make('b', 'space') };
    }

    async function hydrate(state: Record<string, unknown>) {
      localStorage.setItem(APP_KEY, JSON.stringify({ state, version: 10 }));
      const { useGameStore } = await import('../gameStore');
      await useGameStore.persist.rehydrate();
      return useGameStore;
    }

    it('gives one learner the device rewards and drops the device fields', async () => {
      const { a } = await learnerPair();
      const store = await hydrate({
        ...deviceRewards,
        learners: [a],
        activeLearnerId: 'a',
        activeLearnerProfile: a,
      });
      const state = store.getState();

      expect(state.activeLearnerProfile.meta).toEqual({
        ...createLearnerMeta(),
        stars: 23,
        stats: deviceRewards.stats,
        achievements: ['first_game'],
        highScores: { word_builder: 120 },
        ownedThemeIds: ['sea'],
      });
      expect(state.learners[0]?.meta).toEqual(state.activeLearnerProfile.meta);
      expect(state.soundEnabled).toBe(false);
      expect(state.hasSeenTutorial).toBe(true);
      expect('favouriteGameIds' in state).toBe(false);
      expect('playedContentByPack' in state).toBe(false);
      expect(state.demoStarsEnabled).toBe(false);
      const stored = JSON.parse(localStorage.getItem(APP_KEY) ?? '{}').state;
      for (const field of ['stars', 'score', 'stats', 'unlockedAchievements', 'highScores']) {
        expect(stored[field]).toBeUndefined();
      }
      expect(stored.ownedThemeIds).toBeUndefined();
    });

    it('gives the active one of two learners the rewards; the other keeps only its shown theme', async () => {
      const { a, b } = await learnerPair();
      const store = await hydrate({
        ...deviceRewards,
        learners: [a, b],
        activeLearnerId: 'b',
        activeLearnerProfile: b,
      });
      const state = store.getState();

      expect(state.activeLearnerProfile.id).toBe('b');
      expect(state.activeLearnerProfile.meta.stars).toBe(23);
      const other = state.learners.find((l) => l.id === 'a');
      expect(other?.meta).toEqual({
        ...createLearnerMeta(),
        stars: 0,
        stats: createStats(),
        achievements: [],
        highScores: {},
        ownedThemeIds: ['sea'],
      });
    });

    it('gives both learners of an old store an empty memory', async () => {
      const { a, b } = await learnerPair();
      const old = [a, b].map(({ seen: _, ...learner }) => learner);
      const store = await hydrate({
        ...deviceRewards,
        learners: old,
        activeLearnerId: 'a',
        activeLearnerProfile: old[0],
      });
      expect(store.getState().learners.map(({ id, seen }) => [id, seen])).toEqual([
        ['a', {}],
        ['b', {}],
      ]);
    });

    it('gives a store without learners one learner holding the rewards', async () => {
      const store = await hydrate({ ...deviceRewards });
      const state = store.getState();

      expect(state.learners).toHaveLength(1);
      expect(state.learners[0]?.id).toBe(state.activeLearnerId);
      expect(state.activeLearnerProfile.meta.stars).toBe(23);
      expect(state.activeLearnerProfile.meta.ownedThemeIds).toEqual(['sea']);
    });

    it('a second learner keeps a theme it shows that the device owned', async () => {
      const { a, b } = await learnerPair();
      const shown = { ...b, preferences: { locale: 'et', theme: 'sea' } };
      const store = await hydrate({
        ...deviceRewards,
        learners: [a, shown],
        activeLearnerId: 'a',
        activeLearnerProfile: a,
      });

      const sibling = store.getState().learners.find((l) => l.id === 'b');
      expect(sibling?.meta.ownedThemeIds).toEqual(['sea']);
      expect(sibling?.meta.stars).toBe(0);
    });

    it('joins a learner meta written back by an older build with the device values', async () => {
      const { a } = await learnerPair();
      const kept = {
        ...a,
        meta: {
          stars: 200,
          stats: { ...createStats(), gamesPlayed: 9 },
          achievements: ['streak_5'],
          highScores: { word_builder: 300 },
          ownedThemeIds: ['space'],
        },
      };
      const store = await hydrate({
        ...deviceRewards,
        learners: [kept],
        activeLearnerId: 'a',
        activeLearnerProfile: kept,
      });

      expect(store.getState().activeLearnerProfile.meta).toEqual({
        ...createLearnerMeta(),
        stars: 223,
        stats: { ...createStats(), gamesPlayed: 9 },
        achievements: ['streak_5', 'first_game'],
        highScores: { word_builder: 300 },
        ownedThemeIds: ['space', 'sea'],
      });
    });

    it('a second learner showing a theme it does not own falls back to the default', async () => {
      const { a, b } = await learnerPair();
      const store = await hydrate({
        ...deviceRewards,
        learners: [a, b],
        activeLearnerId: 'a',
        activeLearnerProfile: a,
      });
      const { renderHook } = await import('@testing-library/react');
      const { useAppliedTheme } = await import('../../features/theme/useAppliedTheme');
      const { getDefaultTheme } = await import('../../meta/themeCatalog');

      expect(renderHook(() => useAppliedTheme()).result.current.id).toBe('sea');
      store.getState().setActiveLearner('b');
      expect(store.getState().activeLearnerProfile.preferences.theme).toBe('space');
      expect(renderHook(() => useAppliedTheme()).result.current.id).toBe(getDefaultTheme().id);
    });
  });
});
