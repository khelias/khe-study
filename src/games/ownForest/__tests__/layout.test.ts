import { describe, expect, it } from 'vitest';
import { isLow } from '../../../components/world/fit';
import { FOREST_ANIMALS, FOREST_THINGS } from '../../../engine/ownForest';
import { DWELLINGS, layCards, layForest, onGround, THING_AT } from '../layout';

const SCREENS = [
  [320, 568],
  [390, 664],
  [390, 844],
  [768, 1024],
  [844, 390],
  [1180, 820],
  [1280, 800],
  [2560, 1300],
] as const;

describe.each(SCREENS)('the forest on %i by %i', (width, height) => {
  const safe = { left: 0, top: 58, width, height: height - 58 };
  const layout = layForest({ width, height }, safe);
  const low = isLow(safe);

  it('has a place for everything on the ground, clear of the cards', () => {
    const { dock } = layout;
    const points = [
      ...FOREST_THINGS.map((thing) => THING_AT[thing]),
      ...FOREST_ANIMALS.flatMap((animal) => {
        const { home, roam } = DWELLINGS[animal];
        return roam ? [home, roam] : [home];
      }),
    ].map((place) => onGround(layout, place));
    for (const { x, y } of [...points, layout.guest]) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(low ? dock.left : width);
      expect(y).toBeGreaterThan(height * 0.3);
      expect(y).toBeLessThanOrEqual(low ? height : dock.top);
    }
  });

  it.each([3, 4, 5])(
    'lays %i cards on the screen, apart and large enough for a finger',
    (count) => {
      const cards = layCards(layout, count, low);
      expect(cards).toHaveLength(count);
      for (const card of cards) {
        expect(card.width).toBeGreaterThanOrEqual(44);
        expect(card.height).toBeGreaterThanOrEqual(44);
        expect(card.left).toBeGreaterThanOrEqual(0);
        expect(card.left + card.width).toBeLessThanOrEqual(width);
        expect(card.top).toBeGreaterThanOrEqual(safe.top);
        expect(card.top + card.height).toBeLessThanOrEqual(height);
      }
      for (const [i, a] of cards.entries())
        for (const b of cards.slice(i + 1))
          expect(
            a.left + a.width <= b.left ||
              b.left + b.width <= a.left ||
              a.top + a.height <= b.top ||
              b.top + b.height <= a.top,
          ).toBe(true);
    },
  );
});
