import { describe, expect, it } from 'vitest';
import {
  EMPTY_FOREST,
  FOREST_ANIMALS,
  isNight,
  MOST_OAKS,
  normalizeForest,
  seasonOf,
  stepAt,
  YEAR,
} from '../ownForest';

describe('the time in the forest', () => {
  it('has forty different animals', () => {
    expect(new Set(FOREST_ANIMALS).size).toBe(40);
  });

  it('has its seasons and its nights as Estonia does', () => {
    expect([12, 1, 2].map(seasonOf)).toEqual(['winter', 'winter', 'winter']);
    expect([3, 6, 9, 11].map(seasonOf)).toEqual(['spring', 'summer', 'autumn', 'autumn']);
    expect(isNight({ month: 6, hour: 22 })).toBe(false);
    expect(isNight({ month: 12, hour: 16 })).toBe(true);
    expect(isNight({ month: 12, hour: 8 })).toBe(true);
  });

  it('begins its year where the real one is', () => {
    for (let month = 1; month <= 12; month += 1)
      for (const dark of [false, true]) {
        const at = YEAR[stepAt(month, dark)]!;
        expect(seasonOf(at.month)).toBe(seasonOf(month));
        expect(at.dark).toBe(dark);
      }
  });
});

describe('a stored forest', () => {
  it('comes back as it was', () => {
    const forest = {
      step: 3,
      needs: [{ id: 'fox', kind: 'tracks', done: true }],
      book: { fox: ['track', 'fact'] },
      helps: { tracks: 2 },
      last: [{ id: 'fox', kind: 'tracks' }],
      met: ['fox', 'mole'],
      oaks: 3,
      lodge: true,
    };
    expect(normalizeForest(JSON.parse(JSON.stringify(forest)))).toEqual(forest);
  });

  it('is empty when nothing of it makes sense', () => {
    for (const value of [undefined, null, 3, 'x', [], {}, { things: ['pond'], homes: {} }])
      expect(normalizeForest(value)).toEqual(EMPTY_FOREST);
  });

  it('loses only what is broken in it', () => {
    expect(
      normalizeForest({
        step: 99,
        needs: [{ id: 'fox', kind: 'unheard' }, { id: 'dragon', kind: 'night' }, null],
        book: { fox: ['track', 'unheard'], dragon: ['fact'], owl: null },
        helps: { tracks: 2, dam: -1, honey: 'x' },
        met: ['fox', 'dragon', 4],
        oaks: 400,
        lodge: 'yes',
      }),
    ).toEqual({
      ...EMPTY_FOREST,
      book: { fox: ['track'], owl: [] },
      helps: { tracks: 2 },
      met: ['fox'],
      oaks: MOST_OAKS,
    });
  });
});
