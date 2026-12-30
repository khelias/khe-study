import { describe, expect, it } from 'vitest';
import { RUBBER, sway } from '../stage/scene/spring';

describe('sway', () => {
  // The slowest frame moves the game by a tenth of a second (`View.tsx`).
  it.each(Object.entries(RUBBER))('%s comes to rest at any pace of frames', (_, rubber) => {
    for (const dt of [1 / 60, 0.05, 0.07, 0.1]) {
      const spring = { at: 0, speed: 12 };
      for (let time = 0; time < 3; time += dt) sway(spring, rubber, dt);
      expect(Math.abs(spring.at)).toBeLessThan(0.01);
    }
  });

  it('comes to rest where it is held', () => {
    const spring = { at: 0, speed: 0 };
    for (let i = 0; i < 40; i++) sway(spring, RUBBER.his, 0.1, 0.24);
    expect(spring.at).toBeCloseTo(0.24, 2);
  });
});
