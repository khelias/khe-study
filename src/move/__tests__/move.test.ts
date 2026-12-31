import { beforeEach, describe, expect, it } from 'vitest';
import { APP_KEY } from '../../games/data';
import { EMPTY_CLIMB } from '../../engine/lallipall';
import { STAGE } from '../../learner/schoolStage';
import { createActiveLearnerProfile } from '../../stores/gameStoreHelpers';
import { useGameStore, type SavedState } from '../../stores/gameStore';
import { copyableSave, mergeSaves, takePasted } from '../merge';
import { readSave } from '../readSave';

function learner(id: string, rounds: number, name = id) {
  const one = createActiveLearnerProfile(name);
  one.id = id;
  one.meta.stats.gamesPlayed = rounds;
  // Someone who has played has answered too.
  if (name !== 'Learner') one.meta.stats.correctAnswers = rounds;
  return one;
}

function save(learners: ReturnType<typeof learner>[], rest: Partial<SavedState> = {}): SavedState {
  return {
    learners,
    activeLearnerId: learners[0]!.id,
    activeLearnerProfile: learners[0]!,
    soundEnabled: true,
    hasSeenTutorial: false,
    demoStarsEnabled: false,
    sharesPlay: false,
    ...rest,
  };
}

/** The learner a device makes, after the first throw: it has cleared one track, and said its class. */
function thrower(id: string, track = 0) {
  const one = learner(id, 1, 'Learner');
  one.ladder = { ...EMPTY_CLIMB, won: { [track]: 3 }, missed: { [track]: 2 } };
  one.schoolStage = STAGE.reader;
  return one;
}

const names = (state: SavedState) =>
  state.learners.map((l) => `${l.id}:${l.meta.stats.gamesPlayed}`);

describe('mergeSaves', () => {
  it('keeps the same learner once, the one with more rounds, and is repeatable', () => {
    const here = save([learner('a', 2), learner('b', 9)]);
    const arriving = save([learner('a', 5), learner('b', 1), learner('c', 1)]);
    const once = mergeSaves(here, arriving);
    expect(names(once)).toEqual(['a:5', 'b:9', 'c:1']);
    expect(names(mergeSaves(once, arriving))).toEqual(names(once));
  });

  it('keeps the map of Lallipall from both, whichever has more rounds', () => {
    const here = learner('a', 2);
    here.ladder = { ...EMPTY_CLIMB, won: { 0: 3, 1: 1 }, opened: [1] };
    const there = learner('a', 5);
    there.ladder = { ...EMPTY_CLIMB, won: { 1: 2 }, from: 6 };
    const once = mergeSaves(save([here]), save([there]));
    const joined = { ...EMPTY_CLIMB, won: { 0: 3, 1: 2 }, opened: [1], from: 6 };
    expect(once.learners[0]!.ladder).toEqual(joined);
    expect(mergeSaves(once, save([there])).learners[0]!.ladder).toEqual(joined);
  });

  it('lets an untouched default learner give way, with its settings', () => {
    const here = save([learner('x', 0, 'Learner')]);
    const arriving = save([learner('a', 3)], { soundEnabled: false });
    const merged = mergeSaves(here, arriving);
    expect(names(merged)).toEqual(['a:3']);
    expect(merged.activeLearnerId).toBe('a');
    expect(merged.soundEnabled).toBe(false);
  });

  it('lets a learner that only opened a game give way', () => {
    const here = save([learner('x', 1, 'Learner')]);
    expect(names(mergeSaves(here, save([learner('a', 3)])))).toEqual(['a:3']);
  });

  it('lets the first throw of a child who is new here give way, but no track after it', () => {
    const arriving = save([learner('a', 3)]);
    const merged = mergeSaves(save([thrower('x')]), arriving);
    expect(names(merged)).toEqual(['a:3']);
    expect(merged.activeLearnerId).toBe('a');
    expect(names(mergeSaves(save([thrower('x', 1)]), arriving))).toEqual(['x:1', 'a:3']);
  });

  it('keeps the first throw where nobody has done more, and on a device others play on', () => {
    const empty = save([learner('y', 0, 'Learner')]);
    expect(names(mergeSaves(save([thrower('x')]), empty))).toEqual(['x:1']);
    expect(names(mergeSaves(empty, save([thrower('x')])))).toEqual(['x:1']);
    const shared = save([thrower('x'), learner('b', 20)]);
    const merged = mergeSaves(shared, save([learner('a', 3)]));
    expect(names(merged)).toEqual(['x:1', 'b:20', 'a:3']);
    expect(merged.activeLearnerId).toBe('x');
  });

  it('keeps the settings of a device that has been played on', () => {
    const merged = mergeSaves(
      save([learner('a', 1)]),
      save([learner('b', 1)], { soundEnabled: false }),
    );
    expect(merged.activeLearnerId).toBe('a');
    expect(merged.soundEnabled).toBe(true);
  });

  it("keeps this device's own answer about telling what is played", () => {
    const allowed = save([learner('a', 3)], { sharesPlay: true });
    expect(mergeSaves(save([learner('x', 0, 'Learner')]), allowed).sharesPlay).toBe(false);
    expect(mergeSaves(allowed, save([learner('b', 1)])).sharesPlay).toBe(true);
  });

  it('keeps one learner when nobody has played', () => {
    const merged = mergeSaves(
      save([learner('x', 0, 'Learner')]),
      save([learner('y', 0, 'Learner')]),
    );
    expect(merged.learners).toHaveLength(1);
  });
});

describe('a pasted save', () => {
  beforeEach(() => {
    localStorage.clear();
    useGameStore.getState().resetGame();
  });

  it('is taken', () => {
    const store = JSON.stringify({ state: save([learner('a', 3)]), version: 21 });
    expect(takePasted(JSON.stringify({ s: store, l: 'en' }))).toBe(true);
    expect(useGameStore.getState().learners.map((l) => l.id)).toEqual(['a']);
    expect(localStorage.getItem('app_locale')).toBe('en');
    expect(localStorage.getItem(APP_KEY)).not.toBeNull();
  });

  it('gives nobody of another device what the draft of the map kept on this one', () => {
    localStorage.setItem('lallipall_draft', JSON.stringify({ won: { 0: 3 }, opened: [1] }));
    const { ladder: _ladder, ...older } = learner('a', 3);
    const store = JSON.stringify({
      state: { ...save([learner('a', 3)]), learners: [older], activeLearnerProfile: older },
      version: 22,
    });
    expect(takePasted(JSON.stringify({ s: store, l: 'et' }))).toBe(true);
    const taken = useGameStore.getState().learners.find(({ id }) => id === 'a');
    expect(taken?.ladder).toEqual(EMPTY_CLIMB);
  });

  it.each([
    'shopping list',
    '{"s":null,"l":"et"}',
    '{"s":"{}"}',
    '{"s":"{\\"version\\":1,\\"state\\":{\\"learners\\":[1]}}"}',
    'null',
  ])('is refused and changes nothing: %s', (text) => {
    const before = useGameStore.getState().learners;
    expect(takePasted(text)).toBe(false);
    expect(useGameStore.getState().learners).toBe(before);
  });

  it('reads an empty save as nothing here', () => {
    expect(readSave('{"s":null,"l":null}')).toEqual({ store: null, locale: null });
  });
});

describe('copyableSave', () => {
  it('is nothing before anyone has played, and is what takePasted reads', () => {
    localStorage.clear();
    useGameStore.getState().resetGame();
    useGameStore.setState(save([learner('x', 0, 'Learner')]));
    expect(copyableSave()).toBeNull();

    useGameStore.setState(save([thrower('x')]));
    expect(copyableSave()).not.toBeNull();

    useGameStore.setState(save([learner('a', 3)]));
    const copied = copyableSave()!;
    useGameStore.setState(save([learner('x', 0, 'Learner')]));
    expect(takePasted(copied)).toBe(true);
    expect(names(useGameStore.getState())).toEqual(['a:3']);
  });
});
