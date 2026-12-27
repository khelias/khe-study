/** Every school game from kindergarten to past grade 3: what each step brings, and what it leaves behind. */
import { beforeEach, describe, expect, it } from 'vitest';
import { createRng } from '../../engine/rng';
import { setLocale } from '../../i18n';
import { et } from '../../i18n/locales/et';
import { GAME_CONFIG, getMechanicIdForGame } from '../data';
import { gameRegistry } from '../registry';
import '../registrations';

/** Those with an order of their own, and the races, whose rivals are their levels. */
const NOT_SCHOOL = [
  'forest_choir',
  'lallipall',
  'own_forest',
  'pattern',
  'picture_pairs',
  'robo_path',
  'shape_shift',
  'star_mapper',
];
const SCHOOL = Object.keys(GAME_CONFIG).filter(
  (id) => ![...NOT_SCHOOL, 'word_cascade', 'fact_drill'].includes(getMechanicIdForGame(id)),
);
const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);

const asked = (id: string, level: number): Set<string> => {
  const game = gameRegistry.get(id)!;
  const items = Array.from({ length: 30 }, (_, seed) =>
    game.itemsOf!(
      game.generator(level, createRng(seed * 7919 + level), { contentPackId: game.contentPackId }),
    ),
  );
  return new Set(items.flat());
};

beforeEach(() => setLocale('et'));

describe.each(SCHOOL)('the ladder of %s', (id) => {
  it('deals something at every level, and its easy tasks stop coming', () => {
    const levels = LEVELS.map((level) => asked(id, level));
    for (const [i, items] of levels.entries())
      expect(items.size, `level ${i + 1}`).toBeGreaterThan(4);
    const easy = levels.slice(0, 4).flatMap((items) => [...items]);
    const top = [...levels[16]!];
    // A times story is told again with a harder table.
    expect(top.filter((item) => easy.includes(item)).length / top.length).toBeLessThan(0.35);
  });

  it('tells what each school step brings', () => {
    const news: Record<string, object | undefined> = et.news;
    const numbers: Record<string, object | undefined> = et.numberNews;
    const told = [news[id] ?? news[getMechanicIdForGame(id)], numbers[id]]
      .flatMap((one) => Object.keys(one ?? {}))
      .map(Number);
    // The numbers of these have nothing new for grade 3, and the path leaves the first two out.
    const nothingNew: Record<string, number[]> = {
      addition_snake: [13],
      subtraction_snake: [13],
      multiplication_snake: [13, 17],
    };
    for (const step of [5, 9, 13, 17].filter((one) => !nothingNew[id]?.includes(one)))
      expect(
        told.some((level) => Math.abs(level - step) <= 1),
        `step ${step}`,
      ).toBe(true);
  });
});
