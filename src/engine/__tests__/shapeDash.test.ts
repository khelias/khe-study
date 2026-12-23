import { describe, expect, it } from 'vitest';
import {
  GATE_STOP,
  HOME_S,
  floorAt,
  moveRun,
  nutsInHand,
  openGate,
  startRun,
  type RunEvent,
  type RunState,
} from '../shapeDash';
import { depthOf } from '../shapeDash/leaves';
import { ropeSpeed } from '../shapeDash/ropes';
import { SLOPE, slopeLength } from '../shapeDash/slope';
import { createRng } from '../rng';
import { generateShapeDash } from '../../games/shapeDash/generator';
import { createRunPlayer, playRun } from '../../test/runPlayer';
import type { ShapeDashProblem, ShapeDashStretch, ShapeDashThingType } from '../../types/game';

const FRAME = 1 / 60;
const TAP = { down: true, pressed: true };
const HOLD = { down: true, pressed: false };
const NOTHING = { down: false, pressed: false };

const track = (over: Partial<ShapeDashProblem> = {}): ShapeDashProblem => ({
  type: 'shape_dash',
  uid: 'run',
  scrollSpeed: 150,
  stretches: [],
  nuts: [],
  gates: [gateAt(5000)],
  nest: 5300,
  ...over,
});
const gateAt = (x: number) => ({ x, contentItemId: 'q', prompt: '?', shapes: [] });
const stumps = (type: ShapeDashThingType, x = 300): ShapeDashStretch => ({
  kind: 'stumps',
  from: 100,
  to: 600,
  things: [{ x, type }],
});
const leaves = (...dives: boolean[]): ShapeDashStretch => ({
  kind: 'leaves',
  from: 100,
  to: 224 + (dives.length - 1) * 92,
  leaves: dives.map((d, i) => ({ x: 162 + i * 92, dives: d, turn: 0 })),
  pace: 2.5,
});
const ropes: ShapeDashStretch = {
  kind: 'ropes',
  from: 100,
  to: 630,
  ropes: [
    { x: 250, turn: 0 },
    { x: 455, turn: 0.7 },
  ],
};
const slope: ShapeDashStretch = { kind: 'slope', from: 100, to: 100 + slopeLength(6), waves: 6 };
const glide = (bees: { x: number; y: number; turn: number }[] = []): ShapeDashStretch => ({
  kind: 'glide',
  from: 100,
  to: 2100,
  bees,
});

/** Runs until `until`, or a minute; `touch` says what the finger does. */
function play(
  problem: ShapeDashProblem,
  state: RunState,
  until: (events: RunEvent[], state: RunState) => boolean,
  touch: (state: RunState) => { down: boolean; pressed: boolean } = () => NOTHING,
): RunEvent[] {
  const all: RunEvent[] = [];
  for (let t = 0; t < 60; t += FRAME) {
    const events = moveRun(state, problem, FRAME, touch(state));
    all.push(...events);
    if (until(events, state)) return all;
  }
  throw new Error(`nothing happened in a minute: ${state.mode} at ${state.x}`);
}
const has = (type: RunEvent) => (events: RunEvent[]) => events.includes(type);
const is = (mode: RunState['mode']) => (_: RunEvent[], state: RunState) => state.mode === mode;

describe('jumping', () => {
  it('jumps once more in the air, not twice', () => {
    const state = startRun();
    expect(moveRun(state, track(), FRAME, TAP)).toEqual(['jump']);
    expect(moveRun(state, track(), FRAME, TAP)).toEqual(['jump']);
    expect(moveRun(state, track(), FRAME, TAP)).toEqual([]);
    play(track(), state, has('land'));
    expect(state.lift).toBe(0);
    expect(moveRun(state, track(), FRAME, TAP)).toEqual(['jump']);
  });
});

describe('stumps', () => {
  const near = (x: number) => (state: RunState) =>
    state.x > x - 45 && state.x < x - 42 ? TAP : NOTHING;

  it.each(['stump', 'gap', 'tallStump'] as const)('a %s is jumped over', (type) => {
    const problem = track({ stretches: [stumps(type)] });
    play(problem, startRun(), has(type === 'gap' ? 'splash' : 'trip'));
    const events = play(problem, startRun(), (_, { x }) => x > 600, near(300));
    expect(events).toEqual(['jump', 'land']);
  });

  it('a boulder comes nearer once the squirrel does, and waits after a fall', () => {
    const problem = track({ stretches: [stumps('boulder', 500)] });
    const state = startRun();
    play(problem, state, has('trip'));
    expect(state.x).toBeLessThan(450);
    play(problem, state, is('run'));
    expect(state.rolling.get(0)).toBeGreaterThan(state.time);
  });

  it('a boulder ahead starts over when the squirrel falls before it', () => {
    const things = [
      { x: 500, type: 'stump' },
      { x: 750, type: 'boulder' },
    ] as const;
    const problem = track({
      stretches: [{ kind: 'stumps', from: 100, to: 900, things: [...things] }],
    });
    const state = startRun();
    play(problem, state, has('trip'));
    expect(state.rolling.size).toBe(0);
    play(problem, state, is('run'));
    // One jump over each, in time, is then enough.
    const jumpAt = (now: RunState) => {
      const boulder = 750 - 75 * Math.max(0, now.time - (now.rolling.get(1) ?? Infinity));
      const near = (x: number, by: number) => x > now.x && x - now.x < by;
      return now.lift === 0 && (near(500, 63) || near(boulder, 85)) ? TAP : NOTHING;
    };
    expect(play(problem, state, (_, { x }) => x > 900, jumpAt)).not.toContain('trip');
  });

  it('a branch is run under, not jumped into', () => {
    const problem = track({ stretches: [stumps('branch')] });
    expect(play(problem, startRun(), (_, { x }) => x > 600)).toEqual([]);
    play(problem, startRun(), has('trip'), near(300));
  });

  it('a mushroom throws the squirrel high', () => {
    const state = startRun();
    play(track({ stretches: [stumps('mushroom')] }), state, has('bounce'));
    play(track({ stretches: [stumps('mushroom')] }), state, (_, { rise }) => rise <= 0);
    expect(state.lift).toBeGreaterThan(180);
  });

  it('a fall goes back to before the thing, with the nuts kept', () => {
    const problem = track({
      stretches: [{ ...stumps('stump', 1500), to: 1700 }],
      gates: [gateAt(3000)],
      nuts: [{ id: 'nut', x: 700, y: 20 }],
    });
    const state = startRun();
    play(problem, state, has('trip'));
    play(problem, state, is('run'));
    expect(state.x).toBe(1330);
    expect(nutsInHand(state)).toBe(1);
  });
});

describe('leaves', () => {
  it('stops at the shore, and a tap is a hop to the next leaf', () => {
    const problem = track({ stretches: [leaves(false, false)] });
    const state = startRun();
    play(problem, state, is('stand'));
    expect(state).toMatchObject({ x: 100, on: -1 });
    for (const [on, x] of [
      [0, 162],
      [1, 254],
    ] as const) {
      expect(moveRun(state, problem, FRAME, TAP)).toEqual(['jump']);
      play(problem, state, has('land'));
      expect(state.on).toBe(on);
      expect(state.x).toBeCloseTo(x);
    }
    moveRun(state, problem, FRAME, TAP);
    play(problem, state, has('land'));
    expect(state.mode).toBe('run');
  });

  it('a jump just before the water comes down on the shore', () => {
    const problem = track({ stretches: [leaves(false, false)] });
    const state = startRun();
    let furthest = 0;
    play(
      problem,
      state,
      (_, now) => {
        furthest = Math.max(furthest, now.x);
        return now.mode === 'stand';
      },
      ({ x }) => (x > 90 && x < 100 ? TAP : NOTHING),
    );
    expect(furthest).toBe(100);
  });

  it('a leaf sinks under one who stays, and the squirrel is back on it', () => {
    const problem = track({ stretches: [leaves(false, false)] });
    const state = startRun();
    play(problem, state, is('stand'));
    moveRun(state, problem, FRAME, TAP);
    play(problem, state, has('splash'));
    play(problem, state, is('stand'));
    expect(state).toMatchObject({ on: 0, x: 162 });
  });

  it('from a leaf that dives it is back on the dry one before it', () => {
    const problem = track({ stretches: [leaves(false, true)] });
    const state = startRun();
    play(problem, state, is('stand'));
    state.on = 1;
    state.x = 254;
    play(problem, state, has('splash'));
    play(problem, state, is('stand'));
    expect(state).toMatchObject({ on: 0, x: 162 });
  });

  it('a hop to a leaf under water goes back to the last dry one', () => {
    const stretch = leaves(false, true);
    const problem = track({ stretches: [stretch] });
    const state = startRun();
    play(problem, state, is('stand'));
    moveRun(state, problem, FRAME, TAP);
    play(problem, state, has('land'));
    // The dive is a sine, so this is just before it is deepest.
    play(problem, state, (_, now) => stretch.kind === 'leaves' && depthOf(now, stretch, 1) > 0.9);
    moveRun(state, problem, FRAME, TAP);
    play(problem, state, has('splash'));
    play(problem, state, is('stand'));
    expect(state.on).toBe(0);
  });
});

describe('ropes', () => {
  const problem = track({ stretches: [ropes] });

  it('catches the first by itself, and one let go forward catches the next', () => {
    const state = startRun();
    play(problem, state, has('catch'));
    play(problem, state, (_, now) => ropeSpeed(now) > 0 && now.lean > 0.3);
    moveRun(state, problem, FRAME, TAP);
    expect(state.mode).toBe('fly');
    play(problem, state, has('catch'));
    expect(state).toMatchObject({ mode: 'swing', on: 1 });
  });

  it('slides to the end of a rope it caught higher, not in one frame', () => {
    const state = startRun();
    play(problem, state, has('catch'));
    play(problem, state, (_, now) => ropeSpeed(now) > 0 && now.lean > 0.3);
    moveRun(state, problem, FRAME, TAP);
    let [last, furthest] = [{ x: state.x, lift: state.lift }, 0];
    play(problem, state, (_, now) => {
      furthest = Math.max(furthest, Math.hypot(now.x - last.x, now.lift - last.lift));
      last = { x: now.x, lift: now.lift };
      return now.mode === 'swing' && now.since > 0.5;
    });
    expect(state.on).toBe(1);
    expect(furthest).toBeLessThan(14);
  });

  it('holds on while it swings back', () => {
    const state = startRun();
    play(problem, state, has('catch'));
    play(problem, state, (_, now) => ropeSpeed(now) < -100);
    expect(moveRun(state, problem, FRAME, TAP)).toEqual([]);
    expect(state.mode).toBe('swing');
  });

  it('let go too early it falls in, and is back on the same rope', () => {
    const state = startRun();
    play(problem, state, has('catch'));
    play(problem, state, (_, now) => ropeSpeed(now) > 80);
    moveRun(state, problem, FRAME, TAP);
    play(problem, state, has('splash'));
    play(problem, state, is('swing'));
    expect(state.on).toBe(0);
  });
});

describe('the slope', () => {
  it('meets the boards at both ends', () => {
    const problem = track({ stretches: [slope] });
    expect(floorAt(problem, slope.from)).toBe(0);
    expect(floorAt(problem, slope.to)).toBeCloseTo(0);
    expect(floorAt(problem, slope.from + SLOPE.climb)).toBeCloseTo(6 * SLOPE.step);
  });

  it('gives more nuts to the right timing than to always or never holding', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const whole = generateShapeDash(1 + (seed % 5), createRng(seed));
      const only = whole.stretches.find(({ kind }) => kind === 'slope')!;
      const problem = { ...whole, stretches: [only], gates: [gateAt(only.to + 300)] };
      const nuts = (how: 'right' | 'always' | 'never') => {
        const state = { ...startRun(), x: only.from - 50 };
        playRun(state, problem, createRunPlayer({ late: 0, rng: createRng(seed), slope: how }));
        return [...state.nuts.keys()].filter((id) => {
          const { x } = problem.nuts.find((nut) => nut.id === id)!;
          return x >= only.from && x <= only.to + 200;
        }).length;
      };
      const right = nuts('right');
      expect(right).toBeGreaterThan(nuts('always'));
      expect(right).toBeGreaterThan(nuts('never'));
    }
  });
});

describe('the glide', () => {
  it('rises while held and sinks when let go', () => {
    const problem = track({ stretches: [glide()] });
    const state = startRun();
    play(problem, state, is('glide'));
    moveRun(state, problem, FRAME, TAP);
    for (let i = 0; i < 60; i++) moveRun(state, problem, FRAME, HOLD);
    const high = state.lift;
    expect(high).toBeGreaterThan(150);
    for (let i = 0; i < 60; i++) moveRun(state, problem, FRAME, NOTHING);
    expect(state.lift).toBeLessThan(high);
  });

  it('a bee takes three nuts, once, and never more than there are', () => {
    const bees = [{ x: 700, y: 60, turn: 0 }];
    const nuts = (count: number) =>
      Array.from({ length: count }, (_, i) => ({ id: `${i}`, x: 40, y: 20 }));
    for (const [had, left] of [
      [5, 2],
      [2, 0],
    ] as const) {
      const problem = track({ stretches: [glide(bees)], nuts: nuts(had) });
      const state = startRun();
      const events = play(problem, state, (_, { x }) => x > 900);
      expect(events.filter((event) => event === 'sting')).toHaveLength(1);
      expect(nutsInHand(state)).toBe(left);
    }
  });
});

describe('a gate', () => {
  const problem = track({ gates: [gateAt(200), gateAt(900)], nest: 1200, stretches: [glide()] });

  it('holds the run, and no jump, until it opens', () => {
    const state = startRun();
    const plain = { ...problem, stretches: [] };
    play(plain, state, has('gate'));
    expect(state).toMatchObject({ mode: 'gate', x: 200 - GATE_STOP, gate: 0 });
    for (let i = 0; i < 100; i++) expect(moveRun(state, plain, FRAME, TAP)).toEqual([]);
    openGate(state);
    openGate(state);
    expect(state).toMatchObject({ mode: 'run', gate: 1, lift: 0 });
  });

  it('a finger held since before it holds nothing after it', () => {
    const gated = track({
      gates: [gateAt(200), gateAt(4000)],
      stretches: [{ ...glide(), from: 400, to: 2400 }],
    });
    const state = startRun();
    moveRun(state, gated, FRAME, TAP);
    play(gated, state, has('gate'), () => HOLD);
    openGate(state);
    play(gated, state, is('glide'), () => HOLD);
    for (let i = 0; i < 120; i++) moveRun(state, gated, FRAME, HOLD);
    expect(state.lift).toBeLessThan(40);
  });

  it('the last one open, the squirrel is home in a second at any speed', () => {
    for (const scrollSpeed of [150, 182]) {
      const last = track({ gates: [gateAt(200)], nest: 530, scrollSpeed });
      const state = startRun();
      play(last, state, has('gate'));
      openGate(state);
      play(last, state, has('home'));
      expect(state.time - state.opened).toBeCloseTo(HOME_S, 1);
    }
  });
});

describe('every generated run', () => {
  it.each([0.05, 0.25, 0.4])(
    'can be ended with taps about %f s late',
    (late) => {
      for (let level = 1; level <= 20; level++) {
        for (let seed = 1; seed <= 20; seed++) {
          // Far apart, as a seed near 0 always draws the same thing first.
          const rng = createRng(1e9 + (seed * 20 + level) * 7919);
          const problem = generateShapeDash(level, rng);
          const state = startRun();
          playRun(state, problem, createRunPlayer({ late, rng }));
          expect(state.mode, `level ${level}, seed ${seed}`).toBe('home');
        }
      }
    },
    60_000,
  );
});
