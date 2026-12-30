import { afterEach, describe, expect, it } from 'vitest';
import { getPackItemsForLocale } from '../../../curriculum';
import type { VocabularyWord } from '../../../curriculum/packs/language/types';
import { LANGUAGE_VOCABULARY_SKILL } from '../../../curriculum/skills/language';
import { pairsAt } from '../../../engine/magpieMemory';
import { createRng } from '../../../engine/rng';
import { setLocale } from '../../../i18n';
import { generateMemoryMath, generatePicturePairs } from '../generator';

const SEEDS = Array.from({ length: 30 }, (_, i) => i + 1);
const worth = (text: string): number => {
  const [a = 0, b] = text.split(/ [+×] /).map(Number);
  return b === undefined ? a : text.includes('×') ? a * b : a + b;
};
const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);

describe('what lies under the heaps of sums', () => {
  /** The two texts of each pair on many boards of a level. */
  const pairsOn = (level: number): string[][][] =>
    SEEDS.flatMap((seed) => generateMemoryMath(level, createRng(seed)).boards).map((board) => {
      const byPair = new Map<number, string[]>();
      for (const { pair, text } of board) byPair.set(pair, [...(byPair.get(pair) ?? []), text]);
      return [...byPair.values()];
    });

  it('is as many pairs as the level lays, each with an answer of its own', () => {
    for (const level of LEVELS)
      for (const pairs of pairsOn(level)) {
        expect(pairs).toHaveLength(pairsAt(level));
        for (const [one = '', other = ''] of pairs) expect(worth(one)).toBe(worth(other));
        expect(new Set(pairs.map(([one = '']) => worth(one))).size).toBe(pairs.length);
      }
  });

  it('goes from sums within ten to the times tables', () => {
    const texts = (level: number) => pairsOn(level).flat(2);
    const most = (level: number) => Math.max(...texts(level).map(worth));
    expect([1, 3, 5, 9].map(most)).toEqual([7, 10, 20, 100]);
    expect(texts(12).join()).not.toContain('×');
    expect(texts(13).join()).not.toContain('+');
    // Over a ten, or whole tens.
    for (const text of texts(9).filter((one) => one.includes('+'))) {
      const [a = 0, b = 0] = text.split(' + ').map(Number);
      expect((a < 10 && b < 10 && a + b > 10) || (a % 10 === 0 && b % 10 === 0), text).toBe(true);
    }
  });

  it('is two different products of one number from level 17 on, where there are two', () => {
    for (const pairs of pairsOn(17)) {
      const both = pairs.filter(([, other = '']) => other.includes('×'));
      expect(both.length).toBeGreaterThan(5);
      for (const [one = '', other = ''] of both)
        expect(one.split(' × ').sort()).not.toEqual(other.split(' × ').sort());
    }
  });
});

describe('what lies under the heaps of words', () => {
  afterEach(() => setLocale('et'));

  it('is a word in two languages from level 16 on in Estonian', () => {
    setLocale('et');
    for (const seed of SEEDS)
      for (const board of generatePicturePairs(16, createRng(seed)).boards) {
        expect(board).toHaveLength(20);
        expect(board.every(({ kind }) => kind === 'text')).toBe(true);
        expect(new Set(board.map(({ text }) => text)).size).toBe(20);
      }
  });

  it('stays a picture and its own English word in English', () => {
    const pictureOf = new Map(
      getPackItemsForLocale<VocabularyWord>(LANGUAGE_VOCABULARY_SKILL.id, 'en').map(
        ({ w, e }) => [w, e] as const,
      ),
    );
    setLocale('en');
    for (const level of [15, 16, 20])
      for (const seed of SEEDS)
        for (const board of generatePicturePairs(level, createRng(seed)).boards)
          for (const pair of new Set(board.map(({ pair }) => pair))) {
            const faces = board.filter((face) => face.pair === pair);
            const word = faces.find(({ kind }) => kind === 'text');
            const picture = faces.find(({ kind }) => kind === 'picture');
            expect(word && picture, String(level)).toBeTruthy();
            expect(picture?.text).toBe(pictureOf.get(word?.text ?? ''));
          }
  });
});
