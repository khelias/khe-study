import { describe, expect, it } from 'vitest';
import { FOREST_ANIMALS, FOREST_THINGS, isAbout, isCold } from '../../engine/ownForest';
import { getPackItems } from '../index';
import {
  ANIMAL_ITEMS,
  NATURE_FOREST_PACK,
  THING_ITEMS,
  type ForestItem,
  type Words,
} from '../packs/nature/forest';

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

describe('the forest pack', () => {
  it('is registered, with every animal and thing of the game', () => {
    expect(getPackItems<ForestItem>(NATURE_FOREST_PACK.id)).toBe(NATURE_FOREST_PACK.items);
    expect(Object.keys(ANIMAL_ITEMS).sort()).toEqual([...FOREST_ANIMALS].sort());
    expect(Object.keys(THING_ITEMS).sort()).toEqual([...FOREST_THINGS, 'hollow'].sort());
  });

  it.each(FOREST_ANIMALS)(
    'says what is true of the %s in both languages, with its sources',
    (id) => {
      const animal = ANIMAL_ITEMS[id];
      expect(animal.sources.length).toBeGreaterThan(0);
      for (const source of animal.sources) expect(source).toMatch(/^https?:\/\/\S+$/);
      const { home, cold, warm } = animal.says;
      const said = [animal.name, animal.fact, animal.riddle, home, cold, warm, animal.signName];
      for (const words of said.filter((one): one is Words => !!one)) {
        expect(words.et.trim()).not.toBe('');
        expect(words.en.trim()).not.toBe('');
        expect(`${words.et}${words.en}`).not.toMatch(/[–—]/);
      }
      // What it eats in the snow is told only of one that is about then.
      if (cold ?? animal.food.cold)
        expect(MONTHS.some((month) => isCold(month) && isAbout(animal, month))).toBe(true);
    },
  );

  it.each(FOREST_ANIMALS)(
    'has something the %s leaves, and a riddle that does not name it',
    (id) => {
      const { track, sign, signName, riddle, name } = ANIMAL_ITEMS[id];
      expect(track || sign).toBe(true);
      expect(signName !== undefined).toBe(sign);
      expect(riddle.et.toLowerCase()).not.toContain(name.et);
      expect(riddle.en.toLowerCase()).not.toContain(name.en);
    },
  );

  it('never offers what an animal needs under one name as another thing', () => {
    const names = Object.values(THING_ITEMS).flatMap(({ name }) => [name.et]);
    expect(new Set(names).size).toBe(names.length);
    const foods = Object.values(THING_ITEMS).flatMap(({ food }) => [food.et]);
    expect(new Set(foods).size).toBe(foods.length);
  });
});
