import { describe, expect, it } from 'vitest';
import { cameraFor, fitRun, follow, placePlate, stripAt, TREE } from '../layout';
import { GATE_STOP, HOME_S, startRun, type RunState } from '../../../engine/shapeDash';
import type { ShapeDashGate, ShapeDashProblem } from '../../../types/game';

const BAR = 60;
const screens = [
  [320, 568],
  [390, 664],
  [390, 844],
  [667, 375],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1024, 1366],
  [1280, 800],
] as const;
const fit = (width: number, height: number) =>
  fitRun({ width }, { left: 0, top: BAR, width, height: height - BAR });
const gate = (x: number): ShapeDashGate => ({ x, contentItemId: 'q', prompt: '?', shapes: [] });
const problem: ShapeDashProblem = {
  type: 'shape_dash',
  uid: 'run',
  scrollSpeed: 182,
  stretches: [],
  nuts: [],
  gates: [gate(1000), gate(2200)],
  nest: 2500,
};
/** The camera after it has followed a squirrel that stays as it is. */
const settled = (at: ReturnType<typeof fit>, over: Partial<RunState>, still = false) => {
  const state = { ...startRun(), time: 60, ...over };
  const camera = cameraFor(at, state, problem);
  for (let i = 0; i < 300; i++) follow(camera, at, state, problem, 1 / 60, still);
  return camera;
};

describe('fitRun', () => {
  it.each(screens)('sees far enough ahead to jump on a %i by %i screen', (width, height) => {
    const at = fit(width, height);
    const behind = 500 - settled(at, { x: 500 }).x;
    expect(behind).toBeGreaterThanOrEqual(98);
    expect((at.width - behind) / problem.scrollSpeed).toBeGreaterThan(1.2);
  });

  it.each(screens)('has a gate and its plates whole on a %i by %i screen', (width, height) => {
    const at = fit(width, height);
    const gateAt = (1000 - settled(at, { x: 1000 - GATE_STOP, mode: 'gate' }).x) * at.scale;
    expect(gateAt).toBeCloseTo(width / 2);
    const [first, , last] = [0, 1, 2].map((i) => placePlate(at, i));
    expect(gateAt + first!.left).toBeGreaterThanOrEqual(0);
    expect(gateAt + last!.left + last!.size).toBeLessThanOrEqual(width);
    // Under the bar and the prompt's strip, over the boards, and a finger wide.
    expect(at.ground - 192 * at.scale).toBeGreaterThanOrEqual(BAR + 50);
    expect(at.ground).toBeLessThan(height - 30);
    expect(first!.size).toBeGreaterThanOrEqual(48);
  });

  it.each(screens)('has the squirrel, the nest and its nuts whole on a %i by %i screen', (w, h) => {
    const at = fit(w, h);
    const { x } = settled(at, { x: problem.nest, mode: 'home', gate: 2 });
    const tree = problem.nest + TREE;
    expect(problem.nest - 25).toBeGreaterThanOrEqual(x);
    expect(tree + 190).toBeLessThanOrEqual(x + at.width);
  });
});

describe('the camera', () => {
  it.each(screens)(
    'keeps the squirrel in the picture on its run home, %i by %i',
    (width, height) => {
      const at = fit(width, height);
      const speed = (problem.nest - 2200 + GATE_STOP) / HOME_S;
      const state = {
        ...startRun(),
        x: 2200 - GATE_STOP,
        gate: 1,
        mode: 'gate' as RunState['mode'],
      };
      const camera = cameraFor(at, state, problem);
      Object.assign(state, { gate: 2, mode: 'run' });
      for (let i = 0; i < 120; i++) {
        state.x = Math.min(problem.nest, state.x + speed / 60);
        if (state.x === problem.nest) state.mode = 'home';
        follow(camera, at, state, problem, 1 / 60, false);
        expect(state.x - camera.x).toBeGreaterThan(21);
        expect(state.x - camera.x).toBeLessThan(at.width - 21);
      }
    },
  );

  it('rises with the squirrel only as far as it has to, and less when nothing may slide apart', () => {
    const at = fit(390, 844);
    expect(settled(at, { x: 500, lift: 60 }).up).toBe(0);
    const high = settled(at, { x: 500, lift: 285, mode: 'glide' }).up;
    const still = settled(at, { x: 500, lift: 285, mode: 'glide' }, true).up;
    expect(high).toBeGreaterThan(still);
    // The squirrel's ears are on the screen.
    expect(285 + 72 - still).toBeLessThanOrEqual(at.above);
  });
});

describe('stripAt', () => {
  it('covers the screen from its left edge, whichever way the camera went', () => {
    for (const camera of [-300, 0, 1519, 5000]) {
      expect(stripAt(0, camera, 0.3)).toBeLessThanOrEqual(0);
      expect(stripAt(1, camera, 0.3)).toBeGreaterThan(0);
    }
  });

  it('slides a strip slower than the walk', () => {
    expect(stripAt(0, 0, 0.12) - stripAt(0, 100, 0.12)).toBeCloseTo(12);
  });
});
