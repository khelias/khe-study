import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../../../games/data';
import { STAGE } from '../../../learner/schoolStage';
import { MENU_ITEMS, menuFor, packsFor } from '../menuItems';

const packs = (cardId: string) => {
  return MENU_ITEMS.find(({ id }) => id === cardId)?.packs ?? [];
};
const ids = (games: readonly { id: string }[]) => games.map(({ id }) => id);
/** Every game played once, but for these. */
const allBut = (...left: string[]) =>
  Object.fromEntries(
    Object.keys(GAME_CONFIG)
      .filter((id) => !left.includes(id))
      .map((id) => [id, 1]),
  );

describe('menuFor', () => {
  it('has no own games before three have been played', () => {
    const { own, rest } = menuFor({ balance_scale: 4, lallipall: 2 });
    expect(own).toEqual([]);
    expect(rest).toEqual(MENU_ITEMS);
  });

  it("counts a card's packs together", () => {
    const { own } = menuFor({
      balance_scale: 3,
      lallipall: 2,
      pattern: 1,
      addition_snake: 2,
      multiplication_snake: 2,
    });
    expect(ids(own)).toEqual(['math_snake', 'balance_scale', 'lallipall']);
  });

  it('marks what is left to try once only a few games are', () => {
    expect(ids([...menuFor(allBut('unit_conversion', 'time_match')).fresh])).toEqual([
      'unit_conversion',
      'time_match',
    ]);
    expect(menuFor({ balance_scale: 1, lallipall: 1, pattern: 1 }).fresh.size).toBe(0);
  });
});

describe('packsFor', () => {
  it('gives each school stage its sums, the easier first', () => {
    const race = packs('fact_drill');
    expect(ids(packsFor(race, STAGE.grade1).suited)).toEqual([
      'addition_fact_drill_within_20',
      'subtraction_fact_drill_within_20',
    ]);
    const { suited, others } = packsFor(race, STAGE.grade3);
    expect(ids(suited)).toEqual([
      'addition_fact_drill_within_100',
      'subtraction_fact_drill_within_100',
      'multiplication_fact_drill_1_5',
      'multiplication_fact_drill_1_10',
      'division_fact_drill_1_5',
      'division_fact_drill_1_10',
    ]);
    expect(suited.length + others.length).toBe(race.length);
  });

  it('shows them all when the stage is not known or none is for it', () => {
    const snakes = packs('math_snake');
    expect(packsFor(snakes, undefined).others).toEqual([]);
    const tables = snakes.filter(({ drills }) => drills?.sign === '×');
    expect(packsFor(tables, STAGE.kindergarten)).toEqual({ suited: tables, others: [] });
  });

  it('keeps the tables from a child who has not come to them', () => {
    const { suited, others } = packsFor(packs('battlelearn'), STAGE.kindergarten);
    expect(ids(suited)).toEqual(['battlelearn']);
    expect(ids(others)).toEqual(['battlelearn_multiplication_1_5', 'battlelearn_multiplication']);
  });
});
