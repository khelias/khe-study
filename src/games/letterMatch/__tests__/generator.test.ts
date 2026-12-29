import { beforeEach, describe, expect, it } from 'vitest';
import { ALPHABET, FOREIGN, LETTERS } from '../../../curriculum/packs/language/alphabet';
import { createRng } from '../../../engine/rng';
import { setLocale } from '../../../i18n';
import { generateLetterMatch, LOOK_ALIKES, stretchName } from '../generator';

const deal = (level: number, count = 200) =>
  Array.from({ length: count }, (_, seed) => generateLetterMatch(level, createRng(seed + 1)));

beforeEach(() => setLocale('et'));

describe('Tähedetektiiv', () => {
  it.each([
    [1, 3],
    [4, 4],
    [8, 4],
  ])('level %i asks a small letter among %i', (level, count) => {
    for (const { display, parts, given, options } of deal(level)) {
      expect(parts).toEqual([display!.toLowerCase()]);
      expect(given).toEqual([]);
      expect(new Set(options).size).toBe(count);
      expect(options).toContain(parts[0]);
      for (const letter of options) expect(LETTERS.et).toContain(letter.toUpperCase());
    }
  });

  it('leaves the letters of foreign words for level 5', () => {
    const met = (level: number) =>
      new Set(deal(level, 400).flatMap(({ display, options }) => [display!, ...options]));
    for (const letter of FOREIGN.et) {
      for (const level of [1, 4]) {
        expect(met(level)).not.toContain(letter);
        expect(met(level)).not.toContain(letter.toLowerCase());
      }
      expect(met(5)).toContain(letter);
    }
    expect(met(1)).toContain('Õ');
    setLocale('en');
    expect(met(1)).toContain('C');
  });

  it('names letters of the alphabet as look-alikes, and offers them from level 5', () => {
    for (const [letter, like] of Object.entries(LOOK_ALIKES)) expect(like).not.toContain(letter);
    for (const letter of [...LETTERS.et, ...LETTERS.en])
      expect(LOOK_ALIKES[letter.toLowerCase()]?.length, letter).toBeGreaterThan(1);
    for (const { parts, options } of deal(5)) {
      const like = Array.from(LOOK_ALIKES[parts[0]!]!).filter((letter) =>
        LETTERS.et.includes(letter.toUpperCase()),
      );
      for (const letter of like) expect(options).toContain(letter);
    }
  });

  it.each([
    [9, /^[^_]{2}_$/],
    [11, /^[^_]__$/],
    [13, /^[^_]_[^_]$/],
    [15, /^[^_]__[^_]$/],
    [17, /^_[^_]{2}$/],
    [20, /^__[^_]$/],
  ])('level %i leaves a gap in the alphabet', (level, shape) => {
    for (const language of ['et', 'en'] as const) {
      setLocale(language);
      for (const { display, parts, given, options } of deal(level)) {
        expect(display).toBeUndefined();
        expect(stretchName(parts, given)).toMatch(shape);
        // The whole alphabet too has them side by side, so Q is never what a child is missing.
        expect(ALPHABET[language].join('')).toContain(parts.join(''));
        const missing = parts.filter((_, place) => !given.includes(place));
        expect(new Set(options).size).toBe(5);
        expect(options).toEqual(expect.arrayContaining(missing));
        for (const place of given) expect(options).not.toContain(parts[place]);
      }
    }
  });
});
