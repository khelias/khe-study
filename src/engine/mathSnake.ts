/**
 * What Numbrimadu asks: a round is one list of tasks, each a set of numbers on apples and the order
 * or the company in which they may be eaten. How the snake moves is `snakeMeadow.ts`.
 */
import { leastMet, nothingMet, type Rested } from './rested';
import { randomInt, shuffle, uid } from './rng';
import type { FactStats } from '../learner/types';
import { factPairKey, pickWeakestFact } from './factDrill';
import type {
  ArithmeticSpec,
  EquationOp,
  MathSnakeProblem,
  RngFunction,
  SnakeTask,
} from '../types/game';

/** Tasks in a round. */
export const SNAKE_TASKS = 7;

/** Levels below this keep sums to the bottom third of a pack and skip missing numbers. */
const FULL_RANGE_LEVEL = 3;
/** From these levels on: numbers to put together, rows to eat in order, three numbers, a sum equal to a sum, two steps. */
const PICK_LEVEL = 2;
const ROW_LEVEL = 4;
const THREE_LEVEL = 8;
const SAME_LEVEL = 13;
const CHAIN_LEVEL = 15;

/** Apples on the meadow for a sum. */
export const applesAt = (level: number): number =>
  level < 3 ? 3 : level < 6 ? 4 : level < 12 ? 5 : 6;
const rowLengthAt = (level: number): number => (level < 10 ? 4 : level < 17 ? 5 : 6);

const isEarly = (level: number): boolean => level < FULL_RANGE_LEVEL;

const MISSING_OPS: ReadonlySet<EquationOp> = new Set<EquationOp>([
  'add_missing',
  'sub_missing_minuend',
  'sub_missing_subtrahend',
  'mul_missing',
  'div_missing',
]);

const bottomThirdOf = ([lo, hi]: [number, number]): [number, number] => [
  lo,
  lo + Math.max(1, Math.floor((hi - lo) / 3)),
];

/** Default additive range when a spec doesn't override it. Scales with level. */
const defaultValueRange = (level: number): [number, number] => {
  const baseMax = level <= 2 ? 10 : level <= 4 ? 15 : level <= 6 ? 20 : level <= 10 ? 30 : 50;
  return [4, Math.min(100, baseMax)];
};

/** Default multiplication factor range when a spec doesn't override it. */
const defaultFactorRange = (level: number): [number, number] => {
  return [2, level <= 8 ? 5 : 10];
};

/** The range a spec's sums come from at this level. */
export const snakeValueRange = (spec: ArithmeticSpec, level: number): [number, number] => {
  const range = spec.valueRange ?? defaultValueRange(level);
  return isEarly(level) ? bottomThirdOf(range) : range;
};

/** The range a spec's factors come from at this level. */
export const snakeFactorRange = (spec: ArithmeticSpec, level: number): [number, number] => {
  const range = spec.factorRange ?? defaultFactorRange(level);
  return isEarly(level) ? bottomThirdOf(range) : range;
};

/** The specs a level may draw a sum from: unlocked, and no missing numbers while the child is new. */
export const snakeSpecPool = (
  specs: readonly ArithmeticSpec[],
  level: number,
): readonly ArithmeticSpec[] => {
  const unlocked = specs.filter((s) => (s.unlockLevel ?? 1) <= level);
  const filtered = unlocked.filter((s) => !isEarly(level) || !MISSING_OPS.has(s.op));
  return filtered.length > 0 ? filtered : unlocked;
};

// ---------------------------------------------------------------------------
// Sums
// ---------------------------------------------------------------------------

interface MaterializedEquation {
  equation: string;
  answer: number;
  maxValue: number;
  fact: string;
}

/** Fact keys: the weak-fact pick's `3x4` for ×, the fact drill's `3+4` and `9−4` otherwise. */
const addFact = (a: number, b: number): string => `${Math.min(a, b)}+${Math.max(a, b)}`;
const subFact = (a: number, b: number): string => `${a}−${b}`;

/** The closed sets, whose facts are drilled one by one. */
const isTimes = (op: EquationOp): boolean => op.startsWith('mul') || op.startsWith('div');

const materializeEquation = (
  spec: ArithmeticSpec,
  level: number,
  rng: RngFunction,
  factsKnown?: Readonly<Record<string, FactStats>>,
): MaterializedEquation => {
  const [minVal, maxVal] = snakeValueRange(spec, level);
  const [minFactor, maxFactor] = snakeFactorRange(spec, level);

  // For closed-set multiplication / division specs, use spaced repetition over
  // factsKnown when available; the pool is cut with the factor range, so a new
  // child's weak facts come from the same bottom third.
  const useSpacedRep = factsKnown && isTimes(spec.op);
  let spacedPair: [number, number] | null = null;
  if (useSpacedRep) {
    const pool: [number, number][] = [];
    for (let a = minFactor; a <= maxFactor; a += 1) {
      for (let b = a; b <= maxFactor; b += 1) {
        pool.push([a, b]);
      }
    }
    spacedPair = pickWeakestFact(pool, factsKnown, rng);
  }

  switch (spec.op) {
    case 'add_result': {
      const sum = randomInt(minVal, maxVal, rng);
      const a = randomInt(1, sum - 1, rng);
      const b = sum - a;
      return { equation: `${a} + ${b}`, answer: sum, maxValue: maxVal, fact: addFact(a, b) };
    }
    case 'add_missing': {
      const c = randomInt(minVal, maxVal, rng);
      const a = randomInt(1, c - 1, rng);
      const answer = c - a;
      if (rng() > 0.5) {
        return { equation: `${a} + ? = ${c}`, answer, maxValue: maxVal, fact: addFact(a, answer) };
      }
      const b = randomInt(1, c - 1, rng);
      return {
        equation: `? + ${b} = ${c}`,
        answer: c - b,
        maxValue: maxVal,
        fact: addFact(b, c - b),
      };
    }
    case 'sub_result': {
      const a = randomInt(minVal, maxVal, rng);
      const b = randomInt(1, Math.max(1, a - 1), rng);
      return { equation: `${a} - ${b}`, answer: a - b, maxValue: maxVal, fact: subFact(a, b) };
    }
    case 'sub_missing_minuend': {
      // Both b and c respect the pack's valueRange — no hard cap that would
      // prevent a "within 100" pack from producing 70 - 25 = 45.
      const b = randomInt(1, Math.max(1, maxVal - 1), rng);
      const c = randomInt(0, Math.max(0, maxVal - b), rng);
      const answer = b + c;
      return {
        equation: `? - ${b} = ${c}`,
        answer,
        maxValue: maxVal,
        fact: subFact(answer, b),
      };
    }
    case 'sub_missing_subtrahend': {
      const a = randomInt(Math.max(5, minVal), Math.max(5, maxVal), rng);
      const c = randomInt(0, Math.max(0, a - 1), rng);
      const answer = a - c;
      return {
        equation: `${a} - ? = ${c}`,
        answer,
        maxValue: maxVal,
        fact: subFact(a, answer),
      };
    }
    case 'mul_result': {
      const a = spacedPair?.[0] ?? randomInt(minFactor, maxFactor, rng);
      const b = spacedPair?.[1] ?? randomInt(minFactor, maxFactor, rng);
      return {
        equation: `${a} × ${b}`,
        answer: a * b,
        maxValue: maxVal,
        fact: factPairKey(a, b),
      };
    }
    case 'mul_missing': {
      const a = spacedPair?.[0] ?? randomInt(minFactor, maxFactor, rng);
      const b = spacedPair?.[1] ?? randomInt(minFactor, maxFactor, rng);
      return {
        equation: `${a} × ? = ${a * b}`,
        answer: b,
        maxValue: maxVal,
        fact: factPairKey(a, b),
      };
    }
    case 'div_result': {
      const quotient = spacedPair?.[0] ?? randomInt(minFactor, maxFactor, rng);
      const divisor = spacedPair?.[1] ?? randomInt(minFactor, maxFactor, rng);
      const dividend = quotient * divisor;
      return {
        equation: `${dividend} ÷ ${divisor}`,
        answer: quotient,
        maxValue: maxVal,
        fact: `${dividend}÷${divisor}`,
      };
    }
    case 'div_missing': {
      const quotient = spacedPair?.[0] ?? randomInt(minFactor, maxFactor, rng);
      const divisor = spacedPair?.[1] ?? randomInt(minFactor, maxFactor, rng);
      const dividend = quotient * divisor;
      return {
        equation: `${dividend} ÷ ? = ${quotient}`,
        answer: divisor,
        maxValue: maxVal,
        fact: `${dividend}÷${divisor}`,
      };
    }
  }
};

/**
 * Pick a spec from the pool that's unlocked at this level, then materialize
 * an equation from it. Falls back to add_result if the pool is empty at this
 * level (shouldn't happen if packs declare at least one spec with unlockLevel
 * ≤ 1, which every real pack does).
 */
const generateEquation = (
  specs: readonly ArithmeticSpec[],
  level: number,
  rng: RngFunction,
  factsKnown?: Readonly<Record<string, FactStats>>,
): MaterializedEquation => {
  const pool = snakeSpecPool(specs, level);
  const chosen = pool[randomInt(0, Math.max(0, pool.length - 1), rng)];
  if (chosen) return materializeEquation(chosen, level, rng, factsKnown);
  return materializeEquation({ op: 'add_result' }, level, rng);
};

/**
 * Distractors sit within ±2 of the answer at every level, since a wider spread
 * makes the right answer easier to spot. Only big answers widen it, to at most
 * a tenth of the answer.
 */
export const getDistractorSpread = (answer: number): number => Math.max(2, Math.floor(answer / 10));

const buildOptions = (answer: number, count: number, rng: RngFunction, maxValue: number) => {
  const optionsSet = new Set<number>([answer]);
  const spread = getDistractorSpread(answer);
  let guard = 0;
  while (optionsSet.size < count && guard < 40) {
    const delta = randomInt(-spread, spread, rng);
    if (delta === 0) {
      guard++;
      continue;
    }
    const candidate = answer + delta;
    if (candidate > 0 && candidate <= maxValue + 10) optionsSet.add(candidate);
    guard++;
  }
  // A small answer has too few positive neighbours, so fill with the next nearest ones.
  for (let distance = 1; optionsSet.size < count; distance++) {
    optionsSet.add(answer + distance);
    if (optionsSet.size < count && answer - distance > 0) optionsSet.add(answer - distance);
  }
  return shuffle(Array.from(optionsSet), rng);
};

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

type Sign = '+' | '−' | '×';
type AnswerTask = Extract<SnakeTask, { kind: 'answer' }>;
type PickTask = Extract<SnakeTask, { kind: 'pick' }>;
type RowTask = Extract<SnakeTask, { kind: 'row' }>;

const signOf = (specs: readonly ArithmeticSpec[]): Sign => {
  const op = specs[0]?.op ?? 'add_result';
  return op.startsWith('add') ? '+' : op.startsWith('sub') ? '−' : '×';
};

const isTarget = ({ op, count, target }: PickTask, values: readonly number[]): boolean => {
  if (values.length !== count) return false;
  const [first = 0, ...rest] = values;
  const total = rest.reduce(
    (sum, n) => (op === '+' ? sum + n : op === '−' ? sum - n : sum * n),
    first,
  );
  return total === target;
};

/** Whether what is eaten can still become the target with some of what is left. */
const canReach = (task: PickTask, eaten: readonly number[], left: readonly number[]): boolean =>
  eaten.length >= task.count
    ? isTarget(task, eaten)
    : left.some((n, i) =>
        canReach(
          task,
          [...eaten, n],
          left.filter((_, k) => k !== i),
        ),
      );

/** Whether `value` may be eaten next, after `eaten`, with `left` still on the meadow besides it. */
export function fitsNext(
  task: SnakeTask,
  eaten: readonly number[],
  value: number,
  left: readonly number[],
): boolean {
  if (task.kind === 'answer') return value === task.answer;
  if (task.kind === 'row') return value === task.order[eaten.length];
  return canReach(task, [...eaten, value], left);
}

/** How many apples the task takes. */
export const bitesOf = (task: SnakeTask): number =>
  task.kind === 'answer' ? 1 : task.kind === 'row' ? task.order.length : task.count;

/** Whether the task could still need `value`, so that a wrong bite of it is laid back. */
export function mayNeed(
  task: SnakeTask,
  eaten: readonly number[],
  value: number,
  left: readonly number[],
): boolean {
  if (task.kind === 'row') return task.order.slice(eaten.length).includes(value);
  if (task.kind === 'answer') return false;
  return left.some((n, i) => {
    const rest = left.filter((_, k) => k !== i);
    if (!canReach(task, [...eaten, n], [...rest, value])) return false;
    return fitsNext(task, [...eaten, n], value, rest) || mayNeed(task, [...eaten, n], value, rest);
  });
}

/** The task as it is written, with what is eaten so far in its place. */
export function askOf(task: SnakeTask, eaten: readonly number[]): string {
  if (task.kind === 'answer') {
    const [value] = eaten;
    const asks = task.equation.includes('?') ? task.equation : `${task.equation} = ?`;
    return value === undefined ? asks : asks.replace('?', String(value));
  }
  const at = (i: number) => String(eaten[i] ?? '?');
  if (task.kind === 'pick') {
    return `${Array.from({ length: task.count }, (_, i) => at(i)).join(` ${task.op} `)} = ${task.target}`;
  }
  const next = eaten.length < task.order.length ? ['?'] : [];
  return [...eaten, ...next].join(', ');
}

/** What a task is counted under in the round's summary. */
export const labelOf = (task: SnakeTask): string =>
  task.kind === 'answer'
    ? askOf(task, [])
    : task.kind === 'pick'
      ? askOf(task, [])
      : task.order.join(', ');

const answerTask = (
  specs: readonly ArithmeticSpec[],
  level: number,
  rng: RngFunction,
  factsKnown?: Readonly<Record<string, FactStats>>,
): AnswerTask => {
  const { equation, answer, maxValue, fact } = generateEquation(specs, level, rng, factsKnown);
  return {
    kind: 'answer',
    equation: equation.replace('-', '−'),
    answer,
    fact,
    values: buildOptions(answer, applesAt(level), rng, maxValue),
  };
};

/** The largest number the sums of these specs reach at a level, and the smallest and largest factor. */
const rangeOf = (specs: readonly ArithmeticSpec[], level: number) => {
  const spec = specs[0] ?? { op: 'add_result' };
  return { sums: snakeValueRange(spec, level), factors: snakeFactorRange(spec, level) };
};

/** 7 + 5 = ? + 4: both sides of the sign are the same much. */
const sameTask = (
  specs: readonly ArithmeticSpec[],
  level: number,
  rng: RngFunction,
): AnswerTask => {
  const sign = signOf(specs);
  const {
    sums: [low, high],
    factors: [least, most],
  } = rangeOf(specs, level);
  let equation: string;
  let answer: number;
  let fact: string;
  if (sign === '×') {
    const ways: [number, number, number, number][] = [];
    for (let a = least; a <= most; a++) {
      for (let b = least; b <= most; b++) {
        for (let c = 2; c <= 10; c++) {
          const other = (a * b) / c;
          if (c !== a && c !== b && Number.isInteger(other) && other >= 2 && other <= 10) {
            ways.push([a, b, c, other]);
          }
        }
      }
    }
    const [a, b, c, other] = ways[randomInt(0, ways.length - 1, rng)] ?? [3, 4, 2, 6];
    [equation, answer, fact] = [`${a} × ${b} = ? × ${c}`, other, factPairKey(a, b)];
  } else {
    const most = Math.max(high, 10);
    if (sign === '+') {
      const sum = randomInt(Math.max(low, 8), most, rng);
      const a = randomInt(2, sum - 2, rng);
      let c = randomInt(2, sum - 2, rng);
      if (c === a || c === sum - a) c = c > 2 ? c - 1 : c + 1;
      [equation, answer, fact] = [`${a} + ${sum - a} = ? + ${c}`, sum - c, addFact(a, sum - a)];
    } else {
      // The same difference twice, from numbers no larger than the others of its level.
      const left = randomInt(Math.floor(most / 4), most - 4, rng);
      const a = randomInt(2, most - left, rng);
      const c = a < most - left ? randomInt(a + 1, most - left, rng) : a - 1;
      [equation, answer, fact] = [`${left + a} − ${a} = ? − ${c}`, left + c, subFact(left + a, a)];
    }
  }
  return {
    kind: 'answer',
    equation,
    answer,
    fact,
    values: buildOptions(answer, applesAt(level), rng, 1000),
  };
};

/** 3 × 4 + 5, 9 + 4 + 6, 15 − 3 − 4: two steps in one. */
const chainTask = (
  specs: readonly ArithmeticSpec[],
  level: number,
  rng: RngFunction,
): AnswerTask => {
  const sign = signOf(specs);
  const { sums, factors } = rangeOf(specs, level);
  let equation: string;
  let answer: number;
  let fact: string;
  if (sign === '×') {
    const [a, b] = [randomInt(...factors, rng), randomInt(...factors, rng)];
    const c = randomInt(2, 9, rng);
    const adds = a * b <= c + 1 || rng() < 0.5;
    equation = `${a} × ${b} ${adds ? '+' : '−'} ${c}`;
    answer = a * b + (adds ? c : -c);
    fact = factPairKey(a, b);
  } else {
    const whole = randomInt(Math.max(sums[0], 9), Math.max(sums[1], 12), rng);
    const a = randomInt(2, whole - 4, rng);
    const b = randomInt(2, whole - a - 2, rng);
    const c = whole - a - b;
    [equation, answer] =
      sign === '+' ? [`${a} + ${b} + ${c}`, whole] : [`${whole} − ${a} − ${b}`, c];
    fact = sign === '+' ? addFact(a, b) : subFact(whole, a);
  }
  return {
    kind: 'answer',
    equation,
    answer,
    fact,
    values: buildOptions(answer, applesAt(level), rng, 1000),
  };
};

/** Numbers near the ones given, none of them there yet, until there are `count`. */
const withDecoys = (values: readonly number[], count: number, rng: RngFunction): number[] => {
  const all = [...values];
  for (let far = 1; all.length < count; far++) {
    for (const n of shuffle([...values], rng)) {
      const near = n + (rng() < 0.5 ? -far : far);
      if (all.length < count && near > 0 && !all.includes(near)) all.push(near);
    }
  }
  return shuffle(all, rng);
};

const pickTask = (
  specs: readonly ArithmeticSpec[],
  level: number,
  three: boolean,
  rng: RngFunction,
): PickTask => {
  const {
    sums: [low, high],
    factors: [least, most],
  } = rangeOf(specs, level);
  // Taking away three in a row has no one order, so a third number is always added.
  const op = three && signOf(specs) === '−' ? '+' : signOf(specs);
  let parts: number[];
  if (op === '×') {
    const top = three ? Math.min(most, 5) : most;
    parts = Array.from({ length: three ? 3 : 2 }, () => randomInt(least, top, rng));
  } else {
    const whole = randomInt(Math.max(low, three ? 9 : 5), Math.max(high, 6), rng);
    // Two whole tens or a small number while the sums are long and the child new to it.
    const a =
      whole > 20 && level < THREE_LEVEL ? randomInt(2, 9, rng) : randomInt(1, whole - 1, rng);
    if (three) {
      const b = randomInt(1, whole - 2, rng);
      const c = randomInt(1, Math.max(1, whole - b - 1), rng);
      parts = [b, c, Math.max(1, whole - b - c)];
    } else parts = op === '+' ? [a, whole - a] : [whole, a];
  }
  const target = parts.reduce((sum, n) => (op === '+' ? sum + n : op === '−' ? sum - n : sum * n));
  return {
    kind: 'pick',
    op,
    count: parts.length,
    target,
    values: withDecoys(parts, Math.max(applesAt(level), parts.length + 1), rng),
  };
};

const rowTask = (specs: readonly ArithmeticSpec[], level: number, rng: RngFunction): RowTask => {
  const sign = signOf(specs);
  const {
    sums: [low, high],
    factors,
  } = rangeOf(specs, level);
  const count = rowLengthAt(level);
  if (sign !== '×' && rng() < 0.5) {
    // Any numbers by size; with two digits, some that are each other turned round.
    const values = new Set<number>();
    if (high > 30) {
      const [tens, ones] = [randomInt(1, 9, rng), randomInt(1, 8, rng)];
      const other = ones >= tens ? ones + 1 : ones;
      values.add(10 * tens + other).add(10 * other + tens);
    }
    while (values.size < count) values.add(randomInt(1, high, rng));
    const order = [...values].sort((a, b) => (sign === '+' ? a - b : b - a));
    return { kind: 'row', order, step: null, values: shuffle(order, rng) };
  }
  let step: number;
  let first: number;
  if (sign === '×') {
    step = randomInt(...factors, rng);
    first = level < 10 ? step : step * randomInt(1, 10 - count + 1, rng);
  } else {
    const steps = [2, 3, 4, 5, 10, 6, 7, 8, 9].filter((by) => by * count <= high);
    step = steps[randomInt(0, Math.min(steps.length, level < 8 ? 5 : 9) - 1, rng)] ?? 2;
    first = randomInt(Math.min(low, step), Math.max(step, high - step * (count - 1)), rng);
  }
  const up = Array.from({ length: count }, (_, i) => first + i * step);
  const order = sign === '−' ? up.reverse() : up;
  return {
    kind: 'row',
    order,
    step: sign === '−' ? -step : step,
    values: withDecoys(order, count + 1, rng),
  };
};

/** What the round's tasks are at a level, in their order. */
export const kindsAt = (level: number): SnakeTask['kind'][] => {
  if (level < PICK_LEVEL) return Array.from({ length: SNAKE_TASKS }, () => 'answer');
  if (level < ROW_LEVEL) {
    return ['answer', 'answer', 'pick', 'answer', 'answer', 'pick', 'answer'];
  }
  return ['answer', 'pick', 'answer', 'row', 'answer', 'pick', 'row'];
};

export interface MathSnakeOptions {
  factsKnown?: Readonly<Record<string, FactStats>>;
  rested?: Rested;
}

export const createMathSnakeProblem = (
  specs: readonly ArithmeticSpec[],
  level: number,
  rng: RngFunction = Math.random,
  { factsKnown, rested = nothingMet() }: MathSnakeOptions = {},
): MathSnakeProblem => {
  const tasks: SnakeTask[] = [];
  /** Weak facts come by how often they went right (`pickWeakestFact`), so only this round's are kept away. */
  const thisRound = nothingMet();
  const drills = Object.keys(factsKnown ?? {}).length > 0 && specs.every(({ op }) => isTimes(op));
  let answers = 0;
  let picks = 0;
  for (const kind of kindsAt(level)) {
    const make = (): SnakeTask => {
      if (kind === 'row') return rowTask(specs, level, rng);
      if (kind === 'pick') return pickTask(specs, level, level >= THREE_LEVEL && picks > 0, rng);
      if (level >= CHAIN_LEVEL && answers === 2) return chainTask(specs, level, rng);
      if (level >= SAME_LEVEL && answers === 1) return sameTask(specs, level, rng);
      return answerTask(specs, level, rng, factsKnown);
    };
    const by = drills && kind === 'answer' ? thisRound : rested;
    const task = leastMet(make, (one) => [labelOf(one)], by);
    for (const memory of [thisRound, rested]) memory.note(labelOf(task));
    tasks.push(task);
    if (kind === 'answer') answers++;
    if (kind === 'pick') picks++;
  }
  return {
    type: 'math_snake',
    uid: uid(rng),
    level,
    seed: Math.floor(rng() * 2 ** 31),
    tasks,
  };
};
