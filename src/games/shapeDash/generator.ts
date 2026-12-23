import { getPackItems } from '../../curriculum';
import {
  MATH_GEOMETRY_SHAPES_PACK,
  SHAPE_DASH_SHAPES,
  getShapeDashShapeLabel,
  type ShapeDashGateQuestionItem,
} from '../../curriculum/packs/math/geometry_shapes';
import { BOARD, GATE_HALF } from '../../engine/shapeDash';
import { SLOPE, grassAt, slopeLength } from '../../engine/shapeDash/slope';
import { shuffle, uid } from '../../engine/rng';
import { getLocale } from '../../i18n/index';
import type {
  GeneratorContext,
  RngFunction,
  ShapeDashGate,
  ShapeDashProblem,
  ShapeDashStretch,
  ShapeDashThingType,
} from '../../types/game';

/** The round is its gates (ADR 0005 point 1). */
export const GATES = 5;

function pickQuestions(
  level: number,
  rng: RngFunction,
  avoid: readonly string[],
): ShapeDashGateQuestionItem[] {
  const pool = getPackItems<ShapeDashGateQuestionItem>(MATH_GEOMETRY_SHAPES_PACK.id).filter(
    (item) => item.from <= level,
  );
  const order = shuffle(pool, rng);
  const fresh = order.filter((item) => !avoid.includes(item.id));
  return [...fresh, ...order.filter((item) => avoid.includes(item.id))].slice(0, GATES);
}

function layGate(question: ShapeDashGateQuestionItem, x: number, rng: RngFunction): ShapeDashGate {
  const lang = getLocale() === 'et' ? 'et' : 'en';
  const named = (type: (typeof SHAPE_DASH_SHAPES)[number]) => ({
    type,
    label: getShapeDashShapeLabel(type, lang),
  });
  const wrong = shuffle(
    SHAPE_DASH_SHAPES.filter((shape) => shape !== question.correctShape),
    rng,
  );
  // A row is asked about with its own shapes first, or the odd one out gives it away.
  const inRow = wrong.filter((shape) => question.row?.includes(shape));
  const others = [...inRow, ...wrong.filter((shape) => !inRow.includes(shape))].slice(0, 2);
  return {
    x,
    contentItemId: question.id,
    prompt: question.prompt[lang],
    row: question.row?.map(named),
    shapes: shuffle([question.correctShape, ...others], rng).map((type) => ({
      ...named(type),
      isCorrect: type === question.correctShape,
    })),
  };
}

type Place = readonly [dx: number, y: number];
/** What a stretch is laid with; `hard` goes from 0 at level 1 to 4 from level 5 on. */
interface Laying {
  from: number;
  hard: number;
  speed: number;
  rng: RngFunction;
  /** Nuts around `x`, by how far along and how high over the boards. */
  nuts: (x: number, ...places: Place[]) => void;
}

const OVER_THING: readonly Place[] = [
  [-30, 88],
  [0, 108],
  [30, 88],
];
const UNDER_BRANCH: readonly Place[] = [
  [-34, 20],
  [0, 20],
  [34, 20],
];
const OFF_MUSHROOM: readonly Place[] = [
  [70, 150],
  [110, 185],
  [150, 195],
  [190, 185],
  [230, 150],
];
const OFF_WAVE: readonly Place[] = [
  [10, 72],
  [50, 92],
  [90, 100],
  [130, 96],
  [170, 82],
];

function layStumps({ from, hard, speed, rng, nuts }: Laying): ShapeDashStretch {
  const types: ShapeDashThingType[] = ['gap', 'tallStump', 'boulder', 'mushroom'];
  types.push(hard > 0 ? 'boulder' : 'stump');
  if (hard > 1) types.push('branch');

  const things: { x: number; type: ShapeDashThingType }[] = [];
  let x = from + 190;
  for (const type of ['stump' as const, ...shuffle(types, rng)]) {
    // Boards are missing whole.
    if (type === 'gap') x = Math.round(x / BOARD) * BOARD;
    things.push({ x, type });
    if (type === 'mushroom') nuts(x, ...OFF_MUSHROOM);
    else if (type === 'branch') nuts(x, ...UNDER_BRANCH);
    else if (type !== 'boulder') nuts(x, ...OVER_THING);
    const room = type === 'mushroom' ? 430 : 250 - hard * 10 + rng() * 40;
    x += (room * speed) / SLOWEST;
  }
  return { kind: 'stumps', from, to: x - 40, things };
}

function layLeaves({ from, hard, rng, nuts }: Laying): ShapeDashStretch {
  const [shore, apart] = [62, 92];
  const count = 7 + Math.min(3, hard);
  const leaves = Array.from({ length: count }, (_, i) => ({
    x: from + shore + i * apart,
    // Never two in a row: they would have to be up together.
    dives: i > 1 && i % 2 === 0,
    turn: rng() * 2,
  }));
  for (const { x, dives } of leaves.slice(1)) nuts(x, [0, dives ? 60 : 44]);
  const to = from + 2 * shore + (count - 1) * apart;
  return { kind: 'leaves', from, to, leaves, pace: 2.5 + hard * 0.25 };
}

function layRopes({ from, hard, nuts }: Laying): ShapeDashStretch {
  const apart = 205 + hard * 6;
  const count = hard > 1 ? 5 : 4;
  const [before, after] = [150, 175];
  const ropes = Array.from({ length: count }, (_, i) => ({
    x: from + before + i * apart,
    turn: i * 0.7,
  }));
  for (const { x } of ropes.slice(0, -1)) nuts(x, [80, 150], [102, 160], [124, 150]);
  return { kind: 'ropes', from, to: from + before + (count - 1) * apart + after, ropes };
}

function laySlope({ from, hard, nuts }: Laying): ShapeDashStretch {
  const waves = hard > 1 ? 8 : 6;
  const slope = { kind: 'slope' as const, from, to: from + slopeLength(waves), waves } as const;
  for (let i = 1; i <= waves; i++) {
    const top = from + SLOPE.climb + (i - 0.02) * SLOPE.wave;
    const high = grassAt(slope, top);
    nuts(top, ...OFF_WAVE.map(([dx, y]): Place => [dx, high + y]));
    for (const back of [0.45, 0.36]) {
      const x = top - back * SLOPE.wave;
      nuts(x, [0, grassAt(slope, x) + 26]);
    }
  }
  return slope;
}

function layGlide({ from, hard, rng, nuts }: Laying): ShapeDashStretch {
  const long = 2100 + hard * 200;
  // The nuts go up and down in a line, and the bees fly where it does not.
  const line = (dx: number) => Math.sin(dx / 150);
  for (let dx = 260; dx < long - 220; dx += 46) nuts(from, [dx, 150 + 82 * line(dx)]);
  const bees: { x: number; y: number; turn: number }[] = [];
  for (let dx = 520; dx < long - 250; dx += 330 - hard * 25) {
    bees.push({ x: from + dx, y: 150 - 60 * line(dx), turn: rng() * 6 });
  }
  return { kind: 'glide', from, to: from + long, bees };
}

/** Units per second at level 1, which the stretches are measured by. */
const SLOWEST = 150;
/** The walk before the first stretch, after each, and past a gate; and then home after the last. */
const WALK = { start: 330, after: 160, past: 80, home: 135 };

/**
 * Lays a run along the walk: five stretches, each once, and a gate after each. A new player starts
 * with the stumps; later any of them can come first.
 */
export function generateShapeDash(
  level: number,
  rng: RngFunction = Math.random,
  context: GeneratorContext = {},
): ShapeDashProblem {
  const hard = Math.min(4, Math.max(0, level - 1));
  const speed = SLOWEST + hard * 8;
  const others = [layLeaves, layRopes, laySlope, layGlide];
  const order =
    level <= 1 ? [layStumps, ...shuffle(others, rng)] : shuffle([layStumps, ...others], rng);
  const questions = pickQuestions(level, rng, context.avoidContentIds ?? []);

  const nuts: ShapeDashProblem['nuts'] = [];
  const stretches: ShapeDashStretch[] = [];
  const gates: ShapeDashGate[] = [];
  let x = WALK.start;
  for (const [i, question] of questions.entries()) {
    const stretch = order[i % order.length]!({
      from: x,
      hard,
      speed,
      rng,
      nuts: (at, ...places) => {
        for (const [dx, y] of places) nuts.push({ id: `nut-${uid(rng)}`, x: at + dx, y });
      },
    });
    stretches.push(stretch);
    const gate = stretch.to + WALK.after + GATE_HALF;
    gates.push(layGate(question, gate, rng));
    x = gate + GATE_HALF + WALK.past;
  }

  return {
    type: 'shape_dash',
    uid: uid(rng),
    scrollSpeed: speed,
    stretches,
    nuts,
    gates,
    nest: x + WALK.home,
  };
}
