import { beforeEach, describe, expect, it } from 'vitest';
import { useGameStore } from '../gameStore';
import { migrateGameStoreState } from '../gameStoreMigration';
import { createLearnerProfileFromLegacyProgress, type LearnerProfile } from '../../learner';
import { GAME_CONFIG } from '../../games/data';
import { campOffer, createCamps } from '../../meta/camps';
import { isPathDone } from '../../meta/path';
import { createPin, checkPin } from '../../meta/pin';

const learnerNamed = (id: string) =>
  createLearnerProfileFromLegacyProgress({
    id,
    displayName: id,
    legacyProfileId: '__active__',
    levelsByProfile: { __active__: {} },
    locale: 'et',
    now: 0,
  });

const NOON = new Date(2026, 10, 28, 12).getTime();
const meta = () => useGameStore.getState().activeLearnerProfile.meta;

describe('gameStore: the path', () => {
  beforeEach(() => {
    const mia = learnerNamed('mia');
    useGameStore.setState({
      learners: [mia, learnerNamed('ott')],
      activeLearnerId: mia.id,
      activeLearnerProfile: mia,
      parentPin: null,
    });
  });

  it('deals a path once and keeps it until it is done, over midnight too', () => {
    const path = useGameStore.getState().ensurePath(NOON);
    expect(path.day).toBe('2026-11-28');
    expect(path.slots).toHaveLength(3);
    expect(path.slots.every((s) => s.gameId in GAME_CONFIG && !s.done)).toBe(true);
    expect(useGameStore.getState().ensurePath(NOON + 30 * 3_600_000)).toBe(path);
    expect(meta().path).toBe(path);
  });

  it('gives each learner a path of their own', () => {
    useGameStore.getState().ensurePath(NOON);
    useGameStore.getState().setActiveLearner('ott');
    expect(meta().path).toBeNull();
    useGameStore.getState().ensurePath(NOON);
    expect(meta().path).not.toBeNull();
    const mia = useGameStore.getState().learners.find((l) => l.id === 'mia')!;
    expect(mia.meta.path?.day).toBe('2026-11-28');
  });

  const finish = (now = NOON) => {
    const { ensurePath, completePathSlot } = useGameStore.getState();
    const games = ensurePath(now).slots.map(({ gameId }) => gameId);
    return { games, brings: games.map((id, i) => completePathSlot(i, id, now)!.brings) };
  };
  const camps = () => useGameStore.getState().activeLearnerProfile.camps;

  it('brings a pick on the third round, and new games at once', () => {
    const { games, brings } = finish();
    expect(brings).toEqual([null, null, 'pick']);
    expect(camps().owed).toBe(1);
    expect(isPathDone(meta().path!)).toBe(true);
    const next = useGameStore.getState().ensurePath(NOON);
    expect(next.slots.some((slot) => slot.done || games.includes(slot.gameId))).toBe(false);
    expect(meta().album).toEqual([]);
    expect(useGameStore.getState().learners[0]!.camps).toEqual(camps());
  });

  it('puts what is on offer into the camp, once a pick', () => {
    const { pickCampThing } = useGameStore.getState();
    expect(pickCampThing('seats')).toBe(false);
    finish();
    const [thing] = campOffer(camps(), 'mia');
    expect(pickCampThing('treehouse')).toBe(false);
    expect(pickCampThing(thing!)).toBe(true);
    expect(pickCampThing(thing!)).toBe(false);
    expect(camps().things.summer).toEqual([thing]);
  });

  it('sails on from a full camp only', () => {
    const { sailOn } = useGameStore.getState();
    sailOn();
    expect(camps().at).toBe(0);
    for (let i = 0; i < 8; i++) {
      finish();
      useGameStore.getState().pickCampThing(campOffer(camps(), 'mia')[0]!);
    }
    sailOn();
    expect(camps().at).toBe(1);
  });

  it('turns the open rounds to the focus and back', () => {
    useGameStore.getState().ensurePath(NOON);
    useGameStore.getState().setParentFocus({ kind: 'subject', subject: 'memory' }, NOON);
    const focused = meta().path!.slots.map((s) => GAME_CONFIG[s.gameId]!.category);
    expect(focused.filter((c) => c === 'memory').length).toBeGreaterThanOrEqual(2);
    expect(meta().focus).toEqual({ kind: 'subject', subject: 'memory' });

    useGameStore.getState().setParentFocus(null, NOON);
    expect(meta().focus).toBeNull();
  });

  it('forgets the PIN and every focus, never progress', async () => {
    useGameStore.getState().setParentPin(await createPin('1234'));
    useGameStore.getState().setParentFocus({ kind: 'skill', skillId: 'x' }, NOON);
    useGameStore.getState().earnStars(5);
    useGameStore.getState().clearParentPin();
    const state = useGameStore.getState();
    expect(state.parentPin).toBeNull();
    expect(state.learners.every((l) => l.meta.focus === null)).toBe(true);
    expect(meta().stars).toBe(5);
  });

  it('picks the open rounds again without the focus a forgotten PIN removes', () => {
    const now = Date.now();
    useGameStore.getState().setParentFocus({ kind: 'subject', subject: 'memory' }, now);
    useGameStore.getState().ensurePath(now);
    useGameStore.getState().setParentFocus({ kind: 'subject', subject: 'memory' }, now);
    const focused = meta().path!.slots.map((s) => s.gameId);
    useGameStore.getState().clearParentPin();
    useGameStore.getState().setParentFocus(null, now);
    const unfocused = meta().path!.slots.map((s) => s.gameId);
    useGameStore.getState().setParentFocus({ kind: 'subject', subject: 'memory' }, now);
    useGameStore.getState().clearParentPin();
    expect(meta().path!.slots.map((s) => s.gameId)).toEqual(unfocused);
    expect(unfocused).not.toEqual(focused);
  });
});

describe('the parent PIN', () => {
  it('keeps a salted hash and checks the digits against it', async () => {
    const a = await createPin('2580');
    const b = await createPin('2580');
    expect(a.hash).not.toContain('2580');
    expect(a.salt).not.toBe(b.salt);
    expect(await checkPin(a, '2580')).toBe(true);
    expect(await checkPin(a, '2581')).toBe(false);
    expect(await checkPin(a, '25800')).toBe(false);
  });
});

describe('gameStore migration v11 -> v12', () => {
  it('starts each learner with an empty path, album and focus', () => {
    const mia = learnerNamed('mia');
    const { meta: v11Meta } = mia;
    const old = {
      stars: v11Meta.stars,
      stats: v11Meta.stats,
      achievements: ['first_game'],
      highScores: {},
      ownedThemeIds: [],
    };
    const state = migrateGameStoreState(
      {
        learners: [{ ...mia, meta: old }],
        activeLearnerId: mia.id,
        activeLearnerProfile: { ...mia, meta: old },
      },
      11,
    ) as { activeLearnerProfile: { meta: Record<string, unknown> }; parentPin: unknown };
    expect(state.activeLearnerProfile.meta).toMatchObject({
      achievements: ['first_game'],
      path: null,
      streak: { days: 0, lastDay: null },
      album: [],
      focus: null,
    });
    expect(state.parentPin).toBeNull();
  });

  it('keeps a stored PIN and drops a malformed one', () => {
    const mia = learnerNamed('mia');
    const base = { learners: [mia], activeLearnerId: mia.id, activeLearnerProfile: mia };
    const kept = migrateGameStoreState({ ...base, parentPin: { salt: 'aa', hash: 'bb' } }, 12) as {
      parentPin: unknown;
    };
    expect(kept.parentPin).toEqual({ salt: 'aa', hash: 'bb' });
    const dropped = migrateGameStoreState({ ...base, parentPin: '1234' }, 12) as {
      parentPin: unknown;
    };
    expect(dropped.parentPin).toBeNull();
  });
});

describe('gameStore migration v16 -> v17', () => {
  const day = '2026-12-24';
  const sticker = (i: number) => ({ stickerId: 'fox', gameId: 'pattern', earnedAt: i });
  /** A learner as v16 kept it: `done` of the path's three have their sticker. */
  const v16 = (stickers: number, done: number | null) => {
    const { camps: _, ...mia } = learnerNamed('mia');
    const path = done !== null && {
      day,
      slots: ['pattern', 'robo_path', 'letter_match'].map((gameId, i) => ({
        gameId,
        stickerId: i < done ? 'fox' : null,
      })),
    };
    const album = Array.from({ length: stickers }, (_, i) => sticker(i));
    return {
      ...mia,
      meta: { ...mia.meta, album, path: path || null, streak: { days: 3, lastDay: day } },
    };
  };
  const migrated = (learner: object, version = 16) =>
    (
      migrateGameStoreState(
        { learners: [learner], activeLearnerId: 'mia', activeLearnerProfile: learner },
        version,
      ) as { activeLearnerProfile: LearnerProfile }
    ).activeLearnerProfile;

  it.each([
    [0, null, 0],
    [2, null, 0],
    [6, null, 2],
    [20, 2, 6],
    [6, 3, 2],
    [60, null, 7],
  ])('turns %i stickers with %s of the path done into %i picks', (stickers, done, picks) => {
    const learner = migrated(v16(stickers, done));
    expect(learner.camps).toEqual({ ...createCamps(), owed: picks });
    expect(learner.meta.album).toHaveLength(stickers);
    expect(learner.meta.streak.days).toBe(3);
  });

  it('keeps an open path with what is done, and counts a finished one as played on its day', () => {
    const open = migrated(v16(1, 1));
    expect(open.meta.path!.slots.map((slot) => slot.done)).toEqual([true, false, false]);
    expect(open.meta.pathDays).toEqual({});
    const finished = migrated(v16(3, 3));
    expect(finished.meta.pathDays).toEqual({ pattern: day, robo_path: day, letter_match: day });
  });

  it('gives no picks twice to a learner whose store an older build wrote back', () => {
    const learner = migrated(v16(9, null));
    const camps = {
      ...learner.camps,
      owed: 0,
      things: { ...learner.camps.things, summer: ['boat'] },
    };
    // The build before the camps keeps what it does not know on the learner, but not in `meta`.
    expect(migrated({ ...learner, camps }).camps).toEqual(camps);
    expect(migrated({ ...learner, camps: 'broken' }).camps).toEqual(createCamps());
  });

  it('does not count a path again that its stickers were counted for', () => {
    const learner = migrated(v16(6, 3));
    expect(learner.camps).toMatchObject({ owed: 2, sets: 0, recent: [] });
    expect(migrated(learner, 17).camps).toEqual(learner.camps);
  });

  it('counts a path finished in the older build, once', () => {
    const learner = migrated(v16(3, 3));
    const games = learner.meta.path!.slots.map((slot) => slot.gameId);
    const back = migrated({ ...learner, camps: createCamps() });
    expect(back.camps).toMatchObject({ owed: 1, sets: 1, recent: games });
    expect(Object.keys(back.meta.pathDays).sort()).toEqual([...games].sort());
    expect(migrated(back).camps).toEqual(back.camps);
  });
});
