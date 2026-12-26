import { describe, expect, it } from 'vitest';
import {
  ARRIVAL_KEEP,
  CAMP_KEEP,
  fitScene,
  HIS_ARRIVAL,
  MAP_KEEP,
  PLACES,
  SCENE,
  TAIL,
} from '../fit';
import { himBox } from '../../lallipall/pictures';

const SCREENS = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 932],
  [768, 1024],
  [844, 390],
  [932, 430],
  [1280, 800],
  [2560, 1440],
] as const;

describe('the camp over a sheet as wide as the screen', () => {
  it.each([
    [320, 568, 300],
    [390, 844, 350],
    [390, 844, 220],
    [430, 932, 420],
    [600, 900, 380],
  ])('fills what is left of %ix%i above %i', (width, height, below) => {
    const fit = fitScene({ width, height }, { ...CAMP_KEEP, below, sheet: true });
    const side = ((SCENE.width - SCENE.phone) / 2) * fit.scale;
    expect(fit.left - side).toBeLessThanOrEqual(0);
    expect(fit.left + SCENE.phone * fit.scale + side).toBeGreaterThanOrEqual(width);
    expect(fit.top).toBeLessThanOrEqual(0);
    expect(fit.top + (CAMP_KEEP.foot + TAIL) * fit.scale).toBeCloseTo(height - below);
    // Under the sheet's round corners too.
    expect(fit.top + SCENE.height * fit.scale).toBeGreaterThan(height - below + 24);
  });
});

describe.each([
  ['camp', CAMP_KEEP],
  ['map', MAP_KEEP],
  ['arrival', ARRIVAL_KEEP],
])('the %s scene', (_name, keep) => {
  it.each(SCREENS)('covers a %ix%i screen', (width, height) => {
    const fit = fitScene({ width, height }, keep);
    const side = ((SCENE.width - SCENE.phone) / 2) * fit.scale;
    expect(fit.left - side).toBeLessThanOrEqual(0);
    expect(fit.left + SCENE.phone * fit.scale + side).toBeGreaterThanOrEqual(width);
    expect(fit.top).toBeLessThanOrEqual(0);
    expect(fit.top + SCENE.height * fit.scale).toBeGreaterThanOrEqual(height - 0.01);
  });

  it.each(SCREENS)('keeps its places above the buttons on %ix%i', (width, height) => {
    const fit = fitScene({ width, height }, keep);
    const foot = fit.top + keep.foot * fit.scale;
    if (!fit.low) expect(foot).toBeLessThanOrEqual(height - keep.below + 0.01);
  });
});

it('the round end shows Lallipall whole, antlers and all, on a phone under every card', () => {
  for (const width of [360, 375, 390]) {
    const fit = fitScene({ width, height: 812 }, { ...ARRIVAL_KEEP, below: 404 });
    const { x, size } = HIS_ARRIVAL;
    const right = x + (himBox('antlers')[0]! + himBox('antlers')[2]!) * size;
    expect(fit.left + right * fit.scale, String(width)).toBeLessThanOrEqual(width);
    expect(fit.left + (PLACES.arrival[0]!.x - PLACES.arrival[0]!.half) * fit.scale).toBeGreaterThan(
      0,
    );
  }
});
