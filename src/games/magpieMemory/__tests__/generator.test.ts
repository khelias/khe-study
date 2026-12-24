import { afterEach, describe, expect, it } from 'vitest';
import '../../../curriculum';
import { createRng } from '../../../engine/rng';
import { setLocale } from '../../../i18n';
import { generateMemoryMath, generatePicturePairs } from '../generator';

const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);
const worth = (text: string) => text.split(' + ').reduce((sum, one) => sum + Number(one), 0);

describe('what lies under the heaps at the top', () => {
  afterEach(() => setLocale('et'));

  it('is two different sums of the same answer from level 17 on', () => {
    for (const seed of SEEDS)
      for (const board of generateMemoryMath(17, createRng(seed)).boards) {
        const byPair = new Map<number, string[]>();
        for (const { pair, text } of board) byPair.set(pair, [...(byPair.get(pair) ?? []), text]);
        for (const [one = '', other = ''] of byPair.values()) {
          expect(worth(one)).toBe(worth(other));
          expect(one.split(' + ').sort()).not.toEqual(other.split(' + ').sort());
        }
        expect(new Set([...byPair.values()].map(([one = '']) => worth(one))).size).toBe(
          byPair.size,
        );
      }
  });

  it.each(['et', 'en'] as const)('is a word in two languages from level 16 on (%s)', (locale) => {
    setLocale(locale);
    for (const seed of SEEDS)
      for (const board of generatePicturePairs(16, createRng(seed)).boards) {
        expect(board).toHaveLength(20);
        expect(board.every(({ kind }) => kind === 'text')).toBe(true);
        expect(new Set(board.map(({ text }) => text)).size).toBe(20);
      }
  });
});
