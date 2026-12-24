import { describe, expect, it } from 'vitest';
import { getPackItems } from '../../../curriculum';
import {
  MATH_GEOMETRY_SHAPES_PACK,
  obeys,
  type ShapeDashItem,
} from '../../../curriculum/packs/math/geometry_shapes';
import { nothingMet } from '../../../engine/rested';
import { createRng } from '../../../engine/rng';
import { dealGates } from '../gates';

describe('the gates of round after round', () => {
  /** The questions of some rounds in a row, without the rows, for a child who remembers them all. */
  const asked = (level: number, rounds: number): string[] => {
    const rng = createRng(level * 7919);
    const rested = nothingMet();
    return Array.from({ length: rounds }, () => {
      const gates = dealGates(level, rng, rested);
      rested.note(...gates.map(({ contentItemId }) => contentItemId));
      return gates.filter(({ row }) => !row || row.length === 1);
    })
      .flat()
      .map(({ contentItemId }) => contentItemId);
  };

  it.each([
    [3, 4, 12],
    [5, 5, 15],
    [9, 4, 16],
  ])('at level %i ask something new for %i rounds', (level, rounds, different) => {
    expect(new Set(asked(level, rounds)).size).toBe(different);
  });

  it('at the top bring back a perimeter only after the other ones', () => {
    const perimeters = asked(17, 4).filter((id) => /^(round|side)_/.test(id));
    expect(new Set(perimeters.slice(0, 6)).size).toBe(6);
  });

  it('lay two plates beside the right one that a question does not fit', () => {
    const rules = new Map(
      getPackItems<ShapeDashItem>(MATH_GEOMETRY_SHAPES_PACK.id).flatMap((item) =>
        item.kind === 'shape' ? [[item.id, item.rule] as const] : [],
      ),
    );
    let checked = 0;
    for (let level = 3; level <= 20; level++)
      for (let seed = 1; seed <= 20; seed++)
        for (const { contentItemId, shapes } of dealGates(
          level,
          createRng(seed * 7919),
          nothingMet(),
        )) {
          const rule = rules.get(contentItemId);
          if (!rule) continue;
          checked++;
          for (const { type, isCorrect } of shapes)
            if (type !== 'number')
              expect(obeys(type, rule), `${contentItemId}: ${type}`).toBe(isCorrect);
        }
    expect(checked).toBeGreaterThan(200);
  });
});
