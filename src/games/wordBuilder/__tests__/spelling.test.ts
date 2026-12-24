import { beforeEach, describe, expect, it } from 'vitest';
import { spelledWords } from '../../../curriculum/packs/language/spelling_et';
import { isFull, isLaid, startLaying, wrongBlocks } from '../../../engine/laying';
import { createRng } from '../../../engine/rng';
import { setLocale } from '../../../i18n';
import { generateWordBuilder } from '../generator';
import { blocksOf, readings, spellingTasks } from '../spelling';

const LEVELS = [9, 11, 13, 15, 17, 19];
const gapOf = (word: string, kind: string, text: string) =>
  spelledWords()
    .find((one) => one.word === word)
    ?.gaps.find((gap) => gap.kind === kind && gap.text === text)?.rivals;

beforeEach(() => setLocale('et'));

describe('what an Estonian word is misspelled in', () => {
  it.each([
    ['tigu', 'stop', 'g', ['k', 'kk']],
    ['banaan', 'stop', 'b', ['p']],
    ['hani', 'h', 'ha', ['a']],
    ['õun', 'h', 'õ', ['hõ']],
    ['kukk', 'length', 'kk', ['g', 'k']],
    ['kass', 'length', 'ss', ['s']],
    ['kool', 'length', 'oo', ['o']],
    ['kala', 'length', 'a', ['aa']],
    ['kapsas', 'cluster', 'p', ['b', 'pp']],
    ['lind', 'cluster', 'd', ['t', 'tt']],
    ['leht', 'hidden', 'eh', ['e', 'ee']],
    ['kirss', 'hidden', 'ss', ['s', 'z']],
  ])('%s: %s of %s', (word, kind, text, rivals) => {
    expect(gapOf(word, kind, text)).toEqual(rivals);
  });

  it('asks nothing across the seam of a compound, nor the length of a diphthong', () => {
    // jää+karu, kaart, aed: no `ääk`, and `ei` of leib is no long vowel.
    expect(gapOf('jääkaru', 'stop', 'k')).toBeUndefined();
    expect(gapOf('leib', 'length', 'ei')).toBeUndefined();
    for (const { word, gaps } of spelledWords())
      for (const { at, text } of gaps) expect(word.slice(at, at + text.length)).toBe(text);
  });
});

describe('Sõnameister from level 9', () => {
  it.each(LEVELS)('level %i has a round of every way, each with one right answer', (level) => {
    const words = new Set(spelledWords().map(({ word }) => word));
    for (const tasks of spellingTasks(level)) {
      expect(new Set(tasks.map(({ word }) => word.word)).size).toBeGreaterThan(15);
      for (const { word, gaps } of tasks) {
        const { parts, given } = blocksOf({ word: word.word, gaps });
        expect(parts.join('')).toBe(word.word);
        expect(parts.length).toBeLessThanOrEqual(7);
        expect(parts.length - given.length).toBe(level === 15 || level === 19 ? 2 : 1);
        const made = readings(word.word, gaps);
        expect(made.filter((one) => words.has(one))).toEqual([word.word]);
        expect(new Set(made).size).toBe(made.length);
      }
    }
  });

  it.each(LEVELS)('level %i leaves the gaps and every choice for them loose', (level) => {
    for (let seed = 1; seed <= 100; seed++) {
      const problem = generateWordBuilder(level, createRng(seed));
      const laying = startLaying(
        problem.parts!,
        problem.shuffled.map(({ id, char }) => ({ id, text: char })),
        problem.preFilledPositions,
      );
      expect(isFull(laying)).toBe(false);
      const gaps = laying.places.flatMap((id, place) =>
        id === null ? [laying.parts[place]!] : [],
      );
      expect(wrongBlocks(laying)).toEqual([]);
      const loose = laying.blocks.filter(({ id }) => !isLaid(laying, id)).map(({ text }) => text);
      expect(loose).toEqual(expect.arrayContaining(gaps));
      expect(loose.length).toBeGreaterThan(gaps.length);
    }
  });
});
