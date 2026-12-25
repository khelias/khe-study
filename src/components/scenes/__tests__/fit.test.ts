import { describe, expect, it } from 'vitest';
import { ARRIVAL_KEEP, fitScene, CAMP_KEEP, MAP_KEEP, SCENE } from '../fit';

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
