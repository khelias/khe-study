import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_KEY } from '../../games/data';
import { startLevel } from '../../games/startLevels';
import {
  commitActiveLearner,
  createActiveLearnerProfile,
  withLearnerMeta,
  withSchoolStage,
} from '../gameStoreHelpers';
import * as migration from '../gameStoreMigration';
import { endDeleted, savedState, useGameStore, type SavedState } from '../gameStore';
import { UNREAD_KEY, UNREAD_LATEST_KEY } from '../deviceSave';
import { usePlaySessionStore } from '../playSessionStore';
import { learnerMeta } from '../../test/utils';

const GAME = 'letter_match';
const store = () => useGameStore.getState();
const stored = () =>
  (JSON.parse(localStorage.getItem(APP_KEY)!) as { state: SavedState; version: number }).state;

/** What another tab saves from here on, without this one having heard of it. */
function otherTabSaves(change: (save: SavedState) => SavedState, version?: number): string {
  const save = JSON.stringify({
    state: change(stored()),
    version: version ?? migration.GAME_STORE_VERSION,
  });
  localStorage.setItem(APP_KEY, save);
  return save;
}

const withStars = (stars: number) => (save: SavedState) => ({
  ...save,
  ...withLearnerMeta(save, { stars }),
});

const tellOfSave = () => window.dispatchEvent(new StorageEvent('storage', { key: APP_KEY }));

beforeEach(() => {
  localStorage.clear();
  store().resetGame();
  usePlaySessionStore.getState().resetSessionState();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('a save made in another tab', () => {
  it('survives a write from this one, which has not heard of it', () => {
    otherTabSaves(withStars(500));
    store().toggleSound();
    expect(learnerMeta().stars).toBe(500);
    expect(stored().activeLearnerProfile.meta.stars).toBe(500);
    expect(stored().soundEnabled).toBe(false);
  });

  it('is what this tab adds its own stars to', () => {
    otherTabSaves(withStars(500));
    store().earnStars(3);
    expect(stored().activeLearnerProfile.meta.stars).toBe(503);
  });

  it('shows here as soon as the browser tells of it', () => {
    otherTabSaves(withStars(500));
    tellOfSave();
    expect(learnerMeta().stars).toBe(500);
  });

  it('shows when the tab is looked at again, should the browser not have told', () => {
    otherTabSaves(withStars(500));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(learnerMeta().stars).toBe(500);
  });

  it('brings a learner added there, and each tab keeps the child playing in it', () => {
    const here = store().activeLearnerId;
    const sibling = createActiveLearnerProfile('Teine');
    otherTabSaves((save) => ({
      ...save,
      learners: [...save.learners, sibling],
      activeLearnerId: sibling.id,
      activeLearnerProfile: sibling,
    }));
    store().earnStars(3);
    expect(store().activeLearnerId).toBe(here);
    expect(stored().learners.map(({ id, meta }) => [id, meta.stars])).toEqual([
      [here, 3],
      [sibling.id, 0],
    ]);
  });

  it('does not bring a learner deleted there back', () => {
    const fresh = createActiveLearnerProfile();
    otherTabSaves((save) => ({
      ...save,
      learners: [fresh],
      activeLearnerId: fresh.id,
      activeLearnerProfile: fresh,
    }));
    store().toggleSound();
    expect(stored().learners.map(({ id }) => id)).toEqual([fresh.id]);
    expect(store().activeLearnerProfile.id).toBe(fresh.id);
  });

  it('is not written back by only being taken over, or two builds would answer each other for ever', () => {
    const save = otherTabSaves(withStars(500), migration.GAME_STORE_VERSION - 1);
    tellOfSave();
    expect(learnerMeta().stars).toBe(500);
    expect(localStorage.getItem(APP_KEY)).toBe(save);
  });

  it('leaves the round being played as it is, its level too', () => {
    const level = store().getLevelForGame(GAME);
    usePlaySessionStore.getState().startGame(GAME);
    usePlaySessionStore.getState().recordRoundAnswer(true);
    const before = usePlaySessionStore.getState();
    // The class raises where a game nobody has played begins.
    otherTabSaves((save) => ({
      ...save,
      ...commitActiveLearner(save, withSchoolStage(save.activeLearnerProfile, 3, 1)),
    }));
    tellOfSave();
    expect(usePlaySessionStore.getState()).toBe(before);
    expect(store().getLevelForGame(GAME)).toBe(level);
    store().earnStars(1);
    expect(stored().activeLearnerProfile.mechanicPreference).toEqual({});

    usePlaySessionStore.getState().returnToMenu();
    expect(store().getLevelForGame(GAME)).toBe(startLevel(GAME, 3));
    expect(startLevel(GAME, 3)).toBeGreaterThan(level);
  });

  it('gives nothing of a round to another child when the one playing is deleted there', () => {
    const jaan = createActiveLearnerProfile('Jaan');
    usePlaySessionStore.getState().startGame(GAME);
    otherTabSaves((save) => ({
      ...save,
      learners: [jaan],
      activeLearnerId: jaan.id,
      activeLearnerProfile: jaan,
    }));
    store().earnStars(3);
    usePlaySessionStore.getState().returnToMenu();
    // What a game's view puts away as it goes.
    store().addNestNuts(12);
    expect(stored().learners).toEqual([JSON.parse(JSON.stringify(jaan))]);
    expect(stored().activeLearnerId).toBe(jaan.id);
    otherTabSaves(withStars(7));
    endDeleted();
    expect(store().activeLearnerProfile).toEqual(store().learners[0]);
    expect(learnerMeta()).toMatchObject({ stars: 7, nestNuts: 0 });
  });

  it('takes a consent back even from a save that cannot be taken over', () => {
    store().setSharesPlay(true);
    vi.spyOn(migration, 'migrateGameStoreState').mockImplementation(() => {
      throw new Error('broken');
    });
    otherTabSaves((save) => ({ ...save, sharesPlay: false }), migration.GAME_STORE_VERSION + 1);
    store().toggleSound();
    expect(store().sharesPlay).toBe(false);
    expect(stored().sharesPlay).toBe(false);
  });

  it('keeps what it did not change the same object', () => {
    store().changeSongs(() => [[{ who: 'cuckoo', height: 1 }]] as never);
    const [song] = store().activeLearnerProfile.songs;
    otherTabSaves(withStars(500));
    tellOfSave();
    expect(learnerMeta().stars).toBe(500);
    expect(store().activeLearnerProfile.songs[0]).toBe(song);
    expect(store().learners[0]).toBe(store().activeLearnerProfile);
  });
});

describe('a save that cannot be brought up to date', () => {
  const failToLoad = async (): Promise<string> => {
    store().earnStars(40);
    const save = otherTabSaves((state) => state, migration.GAME_STORE_VERSION - 1);
    vi.spyOn(migration, 'migrateGameStoreState').mockImplementation(() => {
      throw new Error('broken');
    });
    await useGameStore.persist.rehydrate();
    return save;
  };

  it('leaves a copy that later play does not overwrite', async () => {
    const save = await failToLoad();
    store().toggleSound();
    expect(localStorage.getItem(APP_KEY)).not.toBe(save);
    expect(localStorage.getItem(UNREAD_KEY)).toBe(save);
  });

  it('keeps the first copy and the latest when another update fails too', async () => {
    const save = await failToLoad();
    store().toggleSound();
    otherTabSaves(withStars(1), migration.GAME_STORE_VERSION - 1);
    await useGameStore.persist.rehydrate();
    const latest = otherTabSaves(withStars(2), migration.GAME_STORE_VERSION - 1);
    await useGameStore.persist.rehydrate();
    expect(localStorage.getItem(UNREAD_KEY)).toBe(save);
    expect(localStorage.getItem(UNREAD_LATEST_KEY)).toBe(latest);
  });

  it('goes when a parent deletes all, or a learner in it, and not for another learner', async () => {
    await failToLoad();
    store().resetGame();
    expect(localStorage.getItem(UNREAD_KEY)).toBeNull();

    const save = await failToLoad();
    const inCopy = store().activeLearnerId;
    store().removeLearner(store().addLearner({ displayName: 'Teine' }));
    expect(localStorage.getItem(UNREAD_KEY)).toBe(save);
    store().addLearner({ displayName: 'Kolmas' });
    store().removeLearner(inCopy);
    expect(localStorage.getItem(UNREAD_KEY)).toBeNull();
  });

  it('leaves no copy when it can', async () => {
    otherTabSaves(withStars(7), migration.GAME_STORE_VERSION - 1);
    await useGameStore.persist.rehydrate();
    expect(learnerMeta().stars).toBe(7);
    expect(localStorage.getItem(UNREAD_KEY)).toBeNull();
  });
});

it('saves what was played', () => {
  store().earnStars(2);
  expect(stored()).toEqual(JSON.parse(JSON.stringify(savedState(store()))));
});
