import { describe, expect, it } from 'vitest';
import { FOREST_THINGS } from '../../../engine/ownForest';
import { layForest, onGround, THING_AT } from '../layout';
import { layNear } from '../things';

const SCREENS = [
  [320, 568],
  [390, 664],
  [390, 844],
  [768, 1024],
  [740, 360],
  [844, 390],
  [1180, 820],
  [1280, 800],
  [2560, 1300],
] as const;

describe.each(SCREENS)('the forest on %i by %i', (width, height) => {
  it.each([0, 60])('has everything on its ground under a bar of %i', (bar) => {
    const layout = layForest({ width, height }, bar);
    expect(layout.unit).toBeGreaterThan(0.4);
    for (const thing of FOREST_THINGS) {
      const { x, y } = onGround(layout, THING_AT[thing]);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(width);
      expect(y).toBeGreaterThan(height * 0.3);
      expect(y).toBeLessThanOrEqual(height);
    }
  });

  it('is as wide as the screen for a help', () => {
    const { ground } = layNear({ width, height });
    expect(ground.width).toBeCloseTo(width, 0);
    expect(ground.top + ground.height).toBeLessThanOrEqual(height);
  });
});
