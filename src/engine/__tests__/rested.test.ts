import { describe, expect, it } from 'vitest';
import { metBefore } from '../../test/metBefore';
import { leastMet, nothingMet, restedBy, restedFirst } from '../rested';
import { createRng } from '../rng';

const own = (item: string) => item;
const pool = ['a', 'b', 'c', 'd'];

describe('restedFirst', () => {
  it('puts what is due first, then the never met, then the longest ago', () => {
    const ranks: Record<string, number> = { a: 7, b: -1, d: 3 };
    const rested = restedBy((item) => ranks[item] ?? 0, true);
    for (let seed = 1; seed < 20; seed++)
      expect(restedFirst(pool, own, rested, createRng(seed))).toEqual(['b', 'c', 'd', 'a']);
  });

  it('leaves equals to chance', () => {
    const first = (seed: number) => restedFirst(pool, own, nothingMet(), createRng(seed * 7919))[0];
    expect(new Set(Array.from({ length: 40 }, (_, i) => first(i + 1))).size).toBe(4);
  });

  it('knows a word in capitals and in small letters as the same', () => {
    const rested = metBefore('A');
    expect(rested.rankOf('a')).toBe(rested.rankOf('A'));
    rested.note('B');
    expect(rested.rankOf('b')).toBeGreaterThan(rested.rankOf('a'));
  });

  it('keeps what was dealt in this problem for last', () => {
    const rested = metBefore('a');
    rested.note('b', 'c');
    expect(restedFirst(pool, own, rested, createRng(1))).toEqual(['d', 'a', 'b', 'c']);
  });
});

describe('leastMet', () => {
  const dealing = (...items: string[]) => {
    let at = 0;
    const deal = () => items[at++ % items.length]!;
    return { deal, dealt: () => at };
  };

  it('stops at the first never met', () => {
    const { deal, dealt } = dealing('a', 'b', 'c');
    expect(leastMet(deal, (one) => [one], metBefore('a'))).toBe('b');
    expect(dealt()).toBe(2);
  });

  it('looks on for one that is due', () => {
    const rested = restedBy((item) => (item === 'c' ? -1 : 0), true);
    expect(leastMet(dealing('a', 'b', 'c').deal, (one) => [one], rested)).toBe('c');
  });

  it('takes a round with something due before one that is all new', () => {
    const ranks: Record<string, number> = { due: -1, met: 50 };
    const rounds = [
      ['new', 'newer'],
      ['met', 'due'],
      ['newest', 'other'],
    ];
    let at = 0;
    const rested = restedBy((item) => ranks[item] ?? 0, true);
    expect(
      leastMet(
        () => rounds[at++ % 3]!,
        (one) => one,
        rested,
      ),
    ).toEqual(['met', 'due']);
  });

  it('takes the one met longest ago when all are met', () => {
    const { deal, dealt } = dealing('a', 'b', 'c');
    expect(leastMet(deal, (one) => [one], metBefore('a', 'b', 'c'))).toBe('c');
    expect(dealt()).toBeLessThanOrEqual(40);
  });
});
