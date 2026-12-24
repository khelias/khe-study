import { describe, expect, it } from 'vitest';
import { noteAnswer, noteAsked, normalizeSeen, restedIn, SEEN_CAP, type SeenItems } from '../seen';

const at = (day: number, hour: number) => new Date(2026, 0, day, hour).getTime();

describe('what a learner has met', () => {
  it('keeps the newest and drops the oldest past its size', () => {
    let items: SeenItems = {};
    for (let i = 0; i < SEEN_CAP + 5; i++) items = noteAsked(items, [`w${i}`], i + 1);
    expect(Object.keys(items)).toHaveLength(SEEN_CAP);
    expect(items.w4).toBeUndefined();
    expect(items.w5).toBeDefined();
  });

  it('has a missed one wait for the next day, however few hours away', () => {
    const items = noteAnswer({}, 'kass', false, at(5, 20));
    expect(restedIn(items, at(5, 23)).rankOf('KASS')).toBeGreaterThan(0);
    expect(restedIn(items, at(6, 7)).rankOf('KASS')).toBe(-1);
  });

  it('leaves a right answer to something never missed alone', () => {
    const items = noteAsked({}, ['kass'], 1);
    expect(noteAnswer(items, 'kass', true, 2)).toBe(items);
  });

  it('reads a malformed one as nothing met', () => {
    expect(normalizeSeen(undefined)).toEqual({});
    expect(normalizeSeen({ a: 3, b: { x: { at: 'now' }, y: { at: 5, missed: null } } })).toEqual({
      b: { y: { at: 5 } },
    });
  });
});
