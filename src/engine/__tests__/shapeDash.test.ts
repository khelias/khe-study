import { describe, expect, it } from 'vitest';
import {
  BODY,
  GATE_STOP,
  JUMP_S,
  openGate,
  runsInto,
  startRun,
  stepRun,
  type RunEvent,
  type RunState,
} from '../shapeDash';
import { createRng } from '../rng';
import { generateShapeDash } from '../../games/shapeDash/generator';
import type { ShapeDashObstacleType, ShapeDashProblem } from '../../types/game';

const FRAME = 1 / 60;
const track = (over: Partial<ShapeDashProblem> = {}): ShapeDashProblem => ({
  type: 'shape_dash',
  uid: 'run',
  scrollSpeed: 100,
  obstacles: [],
  nuts: [],
  mushrooms: [],
  gates: [],
  ...over,
});
const gateAt = (x: number) => ({ x, contentItemId: 'q', prompt: '?', shapes: [] });
const obstacle = (type: ShapeDashObstacleType, x = 200) => ({ x, type });

/** Runs until `until` or two minutes; `jumps` says when to tap. */
function play(
  problem: ShapeDashProblem,
  state: RunState,
  jumps: (state: RunState) => boolean,
  until: (events: RunEvent[]) => boolean,
  dt = FRAME,
): RunEvent[] {
  const all: RunEvent[] = [];
  for (let t = 0; t < 120; t += dt) {
    const events = stepRun(state, problem, dt, jumps(state));
    all.push(...events);
    if (until(events)) return all;
  }
  throw new Error('nothing happened in two minutes');
}
const has = (type: RunEvent) => (events: RunEvent[]) => events.includes(type);
const never = () => false;

describe('jumping', () => {
  it('goes up and comes back to the boards in the time the generator counts on', () => {
    const state = startRun();
    expect(has('jump')(stepRun(state, track(), FRAME, true))).toBe(true);
    const events = play(track(), state, never, has('land'));
    expect(events).toHaveLength(1);
    expect(state.x / 100).toBeCloseTo(JUMP_S, 1);
    expect(state.lift).toBe(0);
  });

  it('jumps once more in the air, not twice', () => {
    const state = startRun();
    stepRun(state, track(), FRAME, true);
    expect(has('jump')(stepRun(state, track(), FRAME, true))).toBe(true);
    expect(has('jump')(stepRun(state, track(), FRAME, true))).toBe(false);
    play(track(), state, never, has('land'));
    expect(has('jump')(stepRun(state, track(), FRAME, true))).toBe(true);
  });

  it('is thrown high by a mushroom', () => {
    const state = startRun();
    let highest = 0;
    play(
      track({ mushrooms: [{ x: 100 }] }),
      state,
      (now) => {
        highest = Math.max(highest, now.lift);
        return false;
      },
      has('land'),
    );
    expect(highest).toBeGreaterThan(140);
  });
});

describe('obstacles', () => {
  it.each(['stump', 'gap', 'tallStump', 'boulder'] as const)('a %s is jumped over', (type) => {
    const problem = track({ obstacles: [obstacle(type)], gates: [gateAt(500)] });
    expect(has('stumble')(play(problem, startRun(), never, has('stumble')))).toBe(true);
    const jumped = play(problem, startRun(), ({ x }) => x > 164 && x < 167, has('gate'));
    expect(has('stumble')(jumped)).toBe(false);
  });

  it('a branch is run under, not jumped into', () => {
    const problem = track({ obstacles: [obstacle('branch')], gates: [gateAt(500)] });
    expect(has('stumble')(play(problem, startRun(), never, has('gate')))).toBe(false);
    play(problem, startRun(), ({ x }) => x > 164 && x < 167, has('stumble'));
  });

  it('lets a touch at the edge go', () => {
    const problem = track({ obstacles: [obstacle('stump')] });
    expect(runsInto(problem, { x: 200 - (BODY + 24) / 2 + 11, lift: 0 })).toBe(false);
    expect(runsInto(problem, { x: 200 - (BODY + 24) / 2 + 13, lift: 0 })).toBe(true);
  });
});

describe('a gate', () => {
  const problem = track({ gates: [gateAt(200), gateAt(600)] });

  it('holds the run, and no jump, until it opens', () => {
    const state = startRun();
    play(problem, state, never, has('gate'));
    expect(state).toMatchObject({ mode: 'gate', x: 200 - GATE_STOP, gate: 0 });
    for (let i = 0; i < 100; i++) expect(stepRun(state, problem, FRAME, true)).toEqual([]);
    openGate(state);
    openGate(state);
    expect(state).toMatchObject({ mode: 'run', gate: 1, lift: 0 });
    stepRun(state, problem, FRAME, false);
    expect(state.x).toBeGreaterThan(200 - GATE_STOP);
    expect(state.lift).toBe(0);
  });

  it('lets a squirrel in the air come down first', () => {
    const state = startRun();
    const events = play(problem, state, ({ x }) => x > 130 && x < 133, has('gate'));
    expect(events.slice(-2)).toEqual(['land', 'gate']);
  });

  it('is where a stumble goes back to, with the nuts kept', () => {
    const withStump = track({
      gates: [gateAt(200), gateAt(900)],
      obstacles: [obstacle('stump', 500)],
      nuts: [{ id: 'nut', x: 300, y: 20 }],
    });
    const state = startRun();
    play(withStump, state, never, has('gate'));
    openGate(state);
    const { opened } = state;
    play(withStump, state, never, has('go'));
    // The gate stays open behind it.
    expect(state.opened).toBe(opened);
    expect(state.time - opened).toBeGreaterThan(1);
    expect(state).toMatchObject({ mode: 'run', gate: 1, x: 200 - GATE_STOP });
    expect([...state.nuts.keys()]).toEqual(['nut']);
  });

  it('sends a stumble before the first one back to the start', () => {
    const state = startRun();
    play(track({ obstacles: [obstacle('stump')] }), state, never, has('go'));
    expect(state.x).toBe(0);
  });
});

describe('nuts', () => {
  it('are taken once', () => {
    const problem = track({ nuts: [{ id: 'low', x: 60, y: 20 }], gates: [gateAt(300)] });
    const events = play(problem, startRun(), never, has('gate'));
    expect(events.filter((event) => event === 'nut')).toEqual(['nut']);
  });
});

describe('every generated run', () => {
  // Jumps when what is ahead is near, as a child who has the idea does.
  const jumpsOver = (problem: ShapeDashProblem) => (state: RunState) =>
    state.lift === 0 &&
    problem.obstacles.some(
      ({ type, x }) =>
        type !== 'branch' && x > state.x && x - state.x < problem.scrollSpeed * 0.3 + 6,
    );

  it.each([1 / 60, 0.032])('can be run to its end without a stumble, a frame at %f s', (dt) => {
    for (let level = 1; level <= 20; level++) {
      for (let seed = 1; seed <= 12; seed++) {
        const problem = generateShapeDash(level, createRng(seed * 100 + level));
        const state = startRun();
        for (let gate = 0; gate < problem.gates.length; gate++) {
          const events = play(problem, state, jumpsOver(problem), has('gate'), dt);
          expect(has('stumble')(events), `level ${level}, seed ${seed}, gate ${gate}`).toBe(false);
          openGate(state);
        }
      }
    }
  });
});
