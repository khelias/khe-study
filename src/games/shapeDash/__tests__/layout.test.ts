import { describe, expect, it } from 'vitest';
import { cameraAt, fitRun, placePlates, stripAt } from '../layout';
import { GATE_STOP } from '../../../engine/shapeDash';
import type { ShapeDashGate } from '../../../types/game';

const BAR = 60;
const screens = [
  [320, 568],
  [390, 664],
  [390, 844],
  [667, 375],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1280, 800],
] as const;
const speeds = [110, 180, 250];
const fit = (width: number, height: number, speed: number) =>
  fitRun({ width }, { left: 0, top: BAR, width, height: height - BAR }, speed);
const shape = { type: 'circle' as const, label: 'Ring', isCorrect: true };
const gate = (x: number): ShapeDashGate => ({
  x,
  contentItemId: 'q',
  prompt: '?',
  shapes: [shape, shape, shape],
});
const gates = [gate(1000), gate(2200)];

describe('fitRun', () => {
  it.each(screens)('sees far enough ahead to jump on a %i by %i screen', (width, height) => {
    for (const speed of speeds) {
      const { width: seen, runAt } = fit(width, height, speed);
      expect(runAt).toBeGreaterThanOrEqual(98);
      expect((seen - runAt) / speed).toBeGreaterThan(1);
    }
  });

  it.each(screens)('has a gate and its plates whole on a %i by %i screen', (width, height) => {
    for (const speed of speeds) {
      const at = fit(width, height, speed);
      const plates = placePlates(at, gates, gates[0]!);
      expect(plates[0]!.left).toBeGreaterThanOrEqual(0);
      expect(plates[2]!.left + plates[2]!.size).toBeLessThanOrEqual(width);
      // Under the bar and the prompt's strip, over the boards, and a finger wide.
      expect(at.ground - 192 * at.scale).toBeGreaterThanOrEqual(BAR + 50);
      expect(at.ground).toBeLessThan(height - 30);
      expect(plates[0]!.size).toBeGreaterThanOrEqual(48);
    }
  });
});

describe('stripAt', () => {
  it('covers the screen from its left edge, whichever way the camera went', () => {
    for (const camera of [-300, 0, 1519, 5000]) {
      expect(stripAt(0, camera, 0.45, false)).toBeLessThanOrEqual(0);
      expect(stripAt(1, camera, 0.45, false)).toBeGreaterThan(0);
    }
  });

  it('slides the bog slower than the walk, and with it when nothing may slide apart', () => {
    const moved = (rate: number, still: boolean) =>
      stripAt(0, 0, rate, still) - stripAt(0, 100, rate, still);
    expect(moved(0.12, false)).toBeCloseTo(12);
    expect(moved(0.12, true)).toBeCloseTo(100);
  });
});

describe('cameraAt', () => {
  it('has a gate in the middle when the run stands at it, and never goes back on the way', () => {
    const at = fit(1280, 800, 110);
    expect(cameraAt(at, gates, 1000 - GATE_STOP)).toBeCloseTo(1000 - at.width / 2);
    expect(cameraAt(at, gates, 0)).toBeCloseTo(-at.runAt);
    let last = -Infinity;
    for (let x = 0; x < 2200 - GATE_STOP; x += 5) {
      const now = cameraAt(at, gates, x);
      expect(now).toBeGreaterThan(last);
      last = now;
    }
  });
});
