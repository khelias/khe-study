import { describe, expect, it } from 'vitest';
import { fitLake, fitStage } from '../fit';

const SCREENS = [
  [320, 512],
  [390, 608],
  [390, 788],
  [768, 840],
  [844, 334],
  [1280, 560],
  [1920, 840],
  [3440, 1200],
] as const;

describe('the lit world on a screen', () => {
  it.each(SCREENS)('covers %i by %i with the lake through the whole crossing', (width, height) => {
    const fit = fitStage(width, height);
    for (const crossed of [0, 0.5, 1]) {
      const lake = fitLake({ width, height }, fit, crossed);
      const left = fit.left + lake.left * fit.scale;
      const top = fit.top + lake.top * fit.scale;
      expect(left).toBeLessThanOrEqual(0.01);
      expect(top).toBeLessThanOrEqual(0.01);
      expect(left + lake.width * fit.scale).toBeGreaterThanOrEqual(width - 0.01);
      expect(top + lake.height * fit.scale).toBeGreaterThanOrEqual(height - 0.01);
    }
  });

  it('puts the pier beside the raft only where that shows both larger', () => {
    expect(fitStage(390, 788).beside).toBe(false);
    expect(fitStage(768, 840).beside).toBe(false);
    expect(fitStage(844, 334).beside).toBe(true);
    expect(fitStage(1280, 560).beside).toBe(true);
  });

  it('keeps the drawn horizon beside the scale when the phone lies on its side', () => {
    const fit = fitStage(844, 334);
    const lake = fitLake({ width: 844, height: 334 }, fit, 0);
    expect(fit.beside).toBe(true);
    expect(lake.top + lake.height).toBeCloseTo(640);
  });

  it('reaches under a home bar', () => {
    const fit = fitStage(390, 754);
    const lake = fitLake({ width: 390, height: 788 }, fit, 0);
    expect(fit.top + (lake.top + lake.height) * fit.scale).toBeCloseTo(788);
  });
});
