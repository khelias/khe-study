/**
 * What Numbrimadu asks: a round is one list of tasks, each a set of numbers on apples and the order
 * or the company in which they may be eaten. How the snake moves is `snakeMeadow.ts`.
 */
import { leastMet, nothingMet, type Rested } from './rested';
import { factsAt, pairsOf, productsOf, sumBandAt, tablesAt, type Pair } from './numberLadder';
import { getRandom, randomInt, shuffle, uid } from './rng';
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

/** Levels below this skip missing numbers. */
const MISSING_LEVEL = 3;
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

const MISSING_OPS: ReadonlySet<EquationOp> = new Set<EquationOp>([
  'add_missing',
  'sub_missing_minuend',
  'sub_missing_subtrahend',
  'mul_missing',
  'div_missing',
]);

type Facts = Readonly<Record<string, FactStats>>;

const isTimes = (op: EquationOp): boolean => op.startsWith('mul') || op.startsWith('div');
const ADD: ArithmeticSpec = { op: 'add_result' };

/** The sums a level takes from its pack. */
const sumsFor = ({ within = 20 }: ArithmeticSpec, level: number): readonly Pair[] =>
  pairsOf(sumBandAt(within, level));

/** A fact to ask: the weak and the new ones first, once there is anything to go by. */
const pickFact = (
  { upTo = 5 }: ArithmeticSpec,
  level: number,
  rng: RngFunction,
  factsKnown?: Facts,
  fits: (fact: Pair) => boolean = () => true,
): Pair => {
  const facts = factsAt(upTo, level, factsKnown).filter(fits);
  const [a, b] = pickWeakestFact(facts, factsKnown, rng) ?? getRandom(facts, rng) ?? [2, 2];
  return rng() < 0.5 ? [a, b] : [b, a];
};

/** The specs a level may draw a sum from: unlocked, and no missing numbers while the child is new. */
const specPool = (specs: readonly ArithmeticSpec[], level: number): readonly ArithmeticSpec[] => {
  const unlocked = specs.filter((s) => (s.unlockLevel ?? 1) <= level);
  const filtered = unlocked.filter((s) => level >= MISSING_LEVEL || !MISSING_OPS.has(s.op));
  return filtered.length > 0 ? filtered : unlocked;
};

// ---------------------------------------------------------------------------
// Sums
// ---------------------------------------------------------------------------

interface MaterializedEquation {
  equation: string;
  answer: number;
  fact: string;
}

/** Fact keys: the weak-fact pick's `3x4` for ×, the fact drill's `3+4` and `9−4` otherwise. */
const addFact = (a: number, b: number): string => `${Math.min(a, b)}+${Math.max(a, b)}`;
const subFact = (a: number, b: number): string => `${a}−${b}`;
const sumOf = ([a, b]: Pair): number => a + b;

const materializeEquation = (
  spec: ArithmeticSpec,
  level: number,
  rng: RngFunction,
  factsKnown?: Facts,
): MaterializedEquation => {
  if (isTimes(spec.op)) {
    const [a, b] = pickFact(spec, level, rng, factsKnown);
    const product = a * b;
    switch (spec.op) {
      case 'mul_missing':
        return { equation: `${a} × ? = ${product}`, answer: b, fact: factPairKey(a, b) };
      case 'div_result':
        return { equation: `${product} ÷ ${b}`, answer: a, fact: `${product}÷${b}` };
      case 'div_missing':
        return { equation: `${product} ÷ ? = ${a}`, answer: b, fact: `${product}÷${b}` };
      default:
        return { equation: `${a} × ${b}`, answer: product, fact: factPairKey(a, b) };
    }
  }
  const [a, b] = getRandom(sumsFor(spec, level), rng) ?? [1, 1];
  const sum = a + b;
  switch (spec.op) {
    case 'add_missing':
      return {
        equation: rng() < 0.5 ? `${b} + ? = ${sum}` : `? + ${b} = ${sum}`,
        answer: a,
        fact: addFact(a, b),
      };
    case 'sub_result':
      return { equation: `${sum} - ${b}`, answer: a, fact: subFact(sum, b) };
    case 'sub_missing_minuend':
      return { equation: `? - ${b} = ${a}`, answer: sum, fact: subFact(sum, b) };
    case 'sub_missing_subtrahend':
      return { equation: `${sum} - ? = ${a}`, answer: b, fact: subFact(sum, b) };
    default:
      return { equation: `${a} + ${b}`, answer: sum, fact: addFact(a, b) };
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
  factsKnown?: Facts,
): MaterializedEquation => {
  const pool = specPool(specs, level);
  const chosen = pool[randomInt(0, Math.max(0, pool.length - 1), rng)];
  if (chosen) return materializeEquation(chosen, level, rng, factsKnown);
  return materializeEquation(ADD, level, rng);
};

/**
 * Distractors sit within ±2 of the answer at every level, since a wider spread
 * makes the right answer easier to spot. Only big answers widen it, to at most
 * a tenth of the answer.
 */
export const getDistractorSpread = (answer: number): number => Math.max(2, Math.floor(answer / 10));

const buildOptions = (answer: number, count: number, rng: RngFunction) => {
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
    if (candidate > 0) optionsSet.add(candidate);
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
  factsKnown?: Facts,
): AnswerTask => {
  const { equation, answer, fact } = generateEquation(specs, level, rng, factsKnown);
  return answerOf({ equation: equation.replace('-', '−'), answer, fact }, level, rng);
};

/** Another pair that comes to the same: `not` turned round does not count. */
const alike = (
  pairs: readonly Pair[],
  not: Pair,
  same: (pair: Pair) => boolean,
  rng: RngFunction,
): Pair | null =>
  getRandom(
    pairs.filter(([a, b]) => same([a, b]) && b !== not[0] && b !== not[1]),
    rng,
  );

const answerOf = (
  { equation, answer, fact }: Omit<AnswerTask, 'kind' | 'values'>,
  level: number,
  rng: RngFunction,
): AnswerTask => ({
  kind: 'answer',
  equation,
  answer,
  fact,
  values: buildOptions(answer, applesAt(level), rng),
});

/** The other ways to a product; one like 5 × 7 has none. */
const otherProducts = ([a, b]: Pair): Pair[] =>
  productsOf(a * b).filter(([c]) => c !== a && c !== b);

/** 7 + 5 = ? + 4: both sides of the sign are the same much. */
const sameTask = (
  specs: readonly ArithmeticSpec[],
  level: number,
  rng: RngFunction,
  factsKnown?: Facts,
): AnswerTask => {
  const sign = signOf(specs);
  const spec = specs[0] ?? ADD;
  if (sign === '×') {
    const fact = pickFact(spec, level, rng, factsKnown, (one) => otherProducts(one).length > 0);
    const [a, b] = fact;
    const [left, c] = getRandom(otherProducts(fact), rng)!;
    const equation = `${a} × ${b} = ? × ${c}`;
    return answerOf({ equation, answer: left, fact: factPairKey(a, b) }, level, rng);
  }
  const sums = sumsFor(spec, level);
  for (;;) {
    const pair = getRandom(sums, rng) ?? [7, 5];
    const [a, b] = pair;
    const other = alike(
      sums,
      pair,
      (one) => (sign === '+' ? sumOf(one) === sumOf(pair) : one[0] === a),
      rng,
    );
    if (!other) continue;
    const [left, c] = other;
    return answerOf(
      sign === '+'
        ? { equation: `${a} + ${b} = ? + ${c}`, answer: left, fact: addFact(a, b) }
        : { equation: `${a + b} − ${b} = ? − ${c}`, answer: a + c, fact: subFact(a + b, b) },
      level,
      rng,
    );
  }
};

/** Two numbers of at least 2 that make `n`. */
const split = (n: number, rng: RngFunction): Pair => {
  const a = randomInt(2, n - 2, rng);
  return [a, n - a];
};
/** A pair whose first number still makes two. */
const splitPair = (spec: ArithmeticSpec, level: number, rng: RngFunction): Pair =>
  getRandom(
    sumsFor(spec, level).filter(([a]) => a >= 4),
    rng,
  ) ?? [4, 5];

/** 3 × 4 + 5, 9 + 4 + 6, 15 − 3 − 4: two steps in one. */
const chainTask = (
  specs: readonly ArithmeticSpec[],
  level: number,
  rng: RngFunction,
  factsKnown?: Facts,
): AnswerTask => {
  const sign = signOf(specs);
  const spec = specs[0] ?? ADD;
  let equation: string;
  let answer: number;
  let fact: string;
  if (sign === '×') {
    const [a, b] = pickFact(spec, level, rng, factsKnown);
    const c = randomInt(2, 9, rng);
    const adds = a * b <= c + 1 || rng() < 0.5;
    equation = `${a} × ${b} ${adds ? '+' : '−'} ${c}`;
    answer = a * b + (adds ? c : -c);
    fact = factPairKey(a, b);
  } else {
    const [two, last] = splitPair(spec, level, rng);
    const [a, b] = split(two, rng);
    const whole = two + last;
    [equation, answer] =
      sign === '+' ? [`${a} + ${b} + ${last}`, whole] : [`${whole} − ${a} − ${b}`, last];
    fact = sign === '+' ? addFact(a, b) : subFact(whole, a);
  }
  return answerOf({ equation, answer, fact }, level, rng);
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

/** Whether a number of the tables is a product itself. */
const isMade = (n: number): boolean => [4, 6, 8, 9, 10].includes(n);
const inThree = ([a, b]: Pair, rng: RngFunction): number[] => {
  const [whole, other] = isMade(a) ? [a, b] : [b, a];
  const part = getRandom(
    [2, 3, 4, 5].filter((n) => whole % n === 0 && whole / n > 1),
    rng,
  )!;
  return [other, part, whole / part];
};

const pickTask = (
  specs: readonly ArithmeticSpec[],
  level: number,
  three: boolean,
  rng: RngFunction,
  factsKnown?: Facts,
): PickTask => {
  const spec = specs[0] ?? ADD;
  // Taking away three in a row has no one order, so a third number is always added.
  const op = three && signOf(specs) === '−' ? '+' : signOf(specs);
  let parts: number[];
  if (op === '×') {
    // Three make a fact too, with one of its numbers in two: 3 × 8 as 3 × 2 × 4.
    const fact = pickFact(spec, level, rng, factsKnown, (one) => !three || one.some(isMade));
    parts = three ? inThree(fact, rng) : [...fact];
  } else if (three) {
    const [two, last] = splitPair(spec, level, rng);
    parts = [...split(two, rng), last];
  } else {
    const [a, b] = getRandom(sumsFor(spec, level), rng) ?? [3, 2];
    parts = op === '+' ? [a, b] : [a + b, b];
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
  const spec = specs[0] ?? ADD;
  const high = Math.max(10, ...sumsFor(spec, level).map(sumOf));
  // Counting from one is easy once sums go past ten.
  const low = high > 30 ? 11 : high > 10 ? 5 : 1;
  const count = rowLengthAt(level);
  if (sign !== '×' && rng() < 0.5) {
    // Any numbers by size; with two digits, some that are each other turned round.
    const values = new Set<number>();
    if (high > 30) {
      const [tens, ones] = [randomInt(1, 9, rng), randomInt(1, 8, rng)];
      const other = ones >= tens ? ones + 1 : ones;
      values.add(10 * tens + other).add(10 * other + tens);
    }
    while (values.size < count) values.add(randomInt(low, high, rng));
    const order = [...values].sort((a, b) => (sign === '+' ? a - b : b - a));
    return { kind: 'row', order, step: null, values: shuffle(order, rng) };
  }
  let step: number;
  let first: number;
  if (sign === '×') {
    const newest = tablesAt(spec.upTo ?? 5, level).pop();
    step = getRandom(newest ?? [], rng) ?? 2;
    first = level < 10 ? step : step * randomInt(1, 10 - count + 1, rng);
  } else {
    const steps = [2, 3, 4, 5, 10, 6, 7, 8, 9].filter((by) => by * count <= high);
    step = steps[randomInt(0, Math.min(steps.length, level < 8 ? 5 : 9) - 1, rng)] ?? 2;
    first = randomInt(Math.min(4, step), Math.max(step, high - step * (count - 1)), rng);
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
  factsKnown?: Facts;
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
      if (kind === 'pick')
        return pickTask(specs, level, level >= THREE_LEVEL && picks > 0, rng, factsKnown);
      if (level >= CHAIN_LEVEL && answers === 2) return chainTask(specs, level, rng, factsKnown);
      if (level >= SAME_LEVEL && answers === 1) return sameTask(specs, level, rng, factsKnown);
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
