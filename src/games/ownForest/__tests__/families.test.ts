import { afterEach, describe, expect, it } from 'vitest';
import { YEAR, type ForestAnimal } from '../../../engine/ownForest';
import { createRng } from '../../../engine/rng';
import { setLocale } from '../../../i18n';
import { aboutIn } from '../cast';
import { byWord, dealFamilies, familiesAt } from '../families';
import { canPlay } from '../needs';
import { drawnYoung } from '../pictures';
import { youngOf } from '../words';
import { nothingMet } from '../../../engine/rested';

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const STEPS = YEAR.map((_, step) => step);
const askers = (step: number): ForestAnimal[] =>
  aboutIn(YEAR[step]!.month, YEAR[step]!.dark)
    .map(({ id }) => id)
    .filter((id) => canPlay('young', id, step));

afterEach(() => setLocale('et'));

describe.each(['et', 'en'] as const)('the families, in %s', (locale) => {
  it('have each a young one that is drawn, told by its word at first and by its name later', () => {
    setLocale(locale);
    for (const step of STEPS)
      for (const [i, id] of askers(step).entries())
        for (const level of [1, 2, 3, 4, 5, 6])
          for (const seed of SEEDS.slice(i % 5, (i % 5) + 8)) {
            const { who, asked, strayed } = dealFamilies(
              id,
              level,
              step,
              nothingMet(),
              createRng(seed),
            );
            expect(who).toHaveLength(familiesAt(level));
            expect([...asked].sort()).toEqual([...who].sort());
            expect([...strayed].sort()).toEqual([...who].sort());
            expect(asked[0]).toBe(id);
            expect(who.every(drawnYoung)).toBe(true);
            const said = who.map((one) => youngOf(one)[byWord(level) ? 'word' : 'young']);
            expect(new Set(said).size, `${id} ${level} ${said.join()}`).toBe(who.length);
          }
  });
});
