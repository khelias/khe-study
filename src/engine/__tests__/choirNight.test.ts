import { describe, expect, it } from 'vitest';
import {
  comeBack,
  nextTurn,
  nightfall,
  soundsIn,
  targetOf,
  touched,
  type Night,
} from '../choirNight';
import { barOf, type ChoirTask, type Sort } from '../forestChoir';
import type { ForestAnimal } from '../ownForest';

const task = (sort: Sort, calls: ForestAnimal[], silent?: ForestAnimal): ChoirTask => ({
  sort,
  shapes: sort === 'silent' ? [] : [...calls, 'fox' as const].map((id, spot) => ({ id, spot })),
  bar: barOf(
    calls.map((id) => ({ id, seconds: 1 })),
    'turn',
  ),
  silent,
});
const hear = task('hear', ['wolf', 'owl']);
const order = task('order', ['duck', 'moose']);
const silent = task('silent', ['wolf', 'owl', 'duck'], 'owl');
const tasks = [hear, order, silent];
const after = (night: Night, of: ChoirTask, ...who: ForestAnimal[]) =>
  who.reduce((now, one) => touched(now, of, one)?.night ?? now, night);
const names = (night: Night, of: ChoirTask) => soundsIn(night, of)?.calls.map(({ id }) => id);

describe('a night in the forest choir', () => {
  it('takes those who call in any order, and in theirs when it asks for that', () => {
    const first = touched(nightfall(tasks), hear, 'owl')!;
    expect(first).toMatchObject({ what: 'found', costs: false });
    expect(targetOf(first.night, hear)).toBe('wolf');
    expect(touched(first.night, hear, 'owl')).toBeNull();
    expect(touched(first.night, hear, 'wolf')).toMatchObject({ what: 'done' });

    const next = nextTurn(after(nightfall(tasks), hear, 'wolf', 'owl'), tasks);
    expect(next).toMatchObject({ phase: 'calls', turn: 1, byFire: ['wolf', 'owl'], found: [] });
    const early = touched(next, order, 'moose')!;
    expect(early.night.said).toEqual({ what: 'later', who: 'moose' });
    // It is touched again once its turn has come.
    expect(after(early.night, order, 'duck', 'moose').phase).toBe('done');
  });

  it('costs one life a task, however many are wrong', () => {
    const one = touched(nightfall(tasks), hear, 'fox')!;
    expect(one).toMatchObject({ what: 'wrong', costs: true });
    expect(touched(one.night, hear, 'moose')).toMatchObject({ what: 'wrong', costs: false });
    expect(touched(one.night, hear, 'fox')).toBeNull();
  });

  it('says what sounds: no longer whoever was found, but an order whole', () => {
    const night = after(nightfall(tasks), hear, 'wolf');
    expect(soundsIn(night, hear)).toEqual({
      calls: [{ id: 'owl', at: 0 }],
      long: hear.bar.long - hear.bar.calls[1]!.at,
    });
    const next = nextTurn(after(night, hear, 'owl'), tasks);
    expect(names(after(next, order, 'duck'), order)).toEqual(['duck', 'moose']);
    expect(soundsIn({ ...next, phase: 'done' }, order)).toBeNull();
  });

  it('lets one fall silent, and leaves the choir to the child at the end', () => {
    const evening: Night = {
      ...nightfall(tasks),
      turn: 2,
      phase: 'sings',
      byFire: ['wolf', 'owl', 'duck', 'moose'],
    };
    expect(names(evening, silent)).toEqual(['wolf', 'owl', 'duck']);
    expect(touched(evening, silent, 'owl')).toBeNull();
    const less: Night = { ...evening, phase: 'less' };
    expect(names(less, silent)).toEqual(['wolf', 'duck']);
    expect(targetOf(less, silent)).toBe('owl');
    // Who did not sing is no answer.
    expect(touched(less, silent, 'moose')).toBeNull();
    expect(touched(less, silent, 'wolf')!.night.said).toEqual({ what: 'still', who: 'wolf' });
    const end = nextTurn(after(less, silent, 'duck', 'owl'), tasks);
    expect(end.tried).toEqual([]);
    expect(end).toMatchObject({ phase: 'end', sings: ['wolf', 'owl', 'duck'] });
    expect(names(after(end, silent, 'wolf', 'moose'), silent)).toEqual(['owl', 'duck', 'moose']);
    expect(targetOf(end, silent)).toBeUndefined();
  });

  it('goes on where the child left it', () => {
    const half = after(nightfall(tasks), hear, 'wolf');
    expect(comeBack(half, tasks)).toMatchObject({ phase: 'calls', found: ['wolf'], said: null });
    // What was done stays done.
    expect(comeBack(after(half, hear, 'owl'), tasks)).toMatchObject({ phase: 'calls', turn: 1 });
    const sung: Night = { ...nightfall(tasks), turn: 2, phase: 'less' };
    expect(comeBack(sung, tasks).phase).toBe('sings');
  });
});
