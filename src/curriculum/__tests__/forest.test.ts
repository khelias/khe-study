import { describe, expect, it } from 'vitest';
import { FOREST_ANIMALS, FOREST_THINGS } from '../../engine/ownForest';
import { getPackItems } from '../index';
import { ANIMAL_ITEMS, NATURE_FOREST_PACK, THING_NAMES } from '../packs/nature/forest';
import type { AnimalItem, Words } from '../packs/nature/forestAnimal';

const isWords = (value: unknown): value is Words =>
  typeof value === 'object' && value !== null && 'et' in value && 'en' in value;
/** Every text of an animal in both languages, by its path. */
function wordsOf(value: unknown, path = ''): [string, Words][] {
  if (isWords(value)) return [[path, value]];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, one]) => wordsOf(one, `${path}.${key}`));
}
const has = (text: string, name: string) =>
  new RegExp(`(^|[^\\p{L}])${name}([^\\p{L}]|$)`, 'iu').test(text);

describe('the forest pack', () => {
  it('is registered, with every animal and thing of the game', () => {
    expect(getPackItems<AnimalItem>(NATURE_FOREST_PACK.id)).toBe(NATURE_FOREST_PACK.items);
    expect(NATURE_FOREST_PACK.items.map(({ id }) => id)).toEqual(FOREST_ANIMALS);
    expect(Object.keys(THING_NAMES).sort()).toEqual([...FOREST_THINGS].sort());
  });

  it.each(FOREST_ANIMALS)('says the same of the %s in both languages, with its sources', (id) => {
    const animal = ANIMAL_ITEMS[id];
    expect(animal.homes.length).toBeGreaterThan(0);
    expect(animal.sources.length).toBeGreaterThan(0);
    const sources = [...animal.sources, ...(animal.call ? [animal.call.source] : [])];
    for (const source of sources) expect(source).toMatch(/^https?:\/\/\S+$/);
    for (const [path, { et, en }] of wordsOf(animal)) {
      expect(et.trim(), path).not.toBe('');
      expect(en.trim(), path).not.toBe('');
      expect(`${et}${en}`, path).not.toMatch(/[–—]/);
      // Estonian left in the English by mistake.
      expect(en, path).not.toMatch(/[õäöü]/i);
      const isSentence = /[.!]$/.test(et);
      expect(/[.!]$/.test(en), path).toBe(isSentence);
    }
    for (const { et, en } of [animal.home, animal.food, animal.fact, ...animal.clues]) {
      expect(et).toMatch(/[.!]$/);
      expect(en).toMatch(/[.!]$/);
    }
  });

  it.each(FOREST_ANIMALS)('has three clues that do not name the %s', (id) => {
    const { clues, name } = ANIMAL_ITEMS[id];
    for (const locale of ['et', 'en'] as const) {
      expect(new Set(clues.map((clue) => clue[locale])).size).toBe(3);
      for (const clue of clues) expect(has(clue[locale], name[locale])).toBe(false);
    }
  });

  it('gives each a name, a fact and a last clue of its own', () => {
    for (const locale of ['et', 'en'] as const)
      for (const pick of [
        (one: AnimalItem) => one.name,
        (one: AnimalItem) => one.fact,
        (one: AnimalItem) => one.clues[2],
      ])
        expect(new Set(NATURE_FOREST_PACK.items.map((one) => pick(one)[locale])).size).toBe(40);
  });
});
