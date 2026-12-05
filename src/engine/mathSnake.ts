import { randomInt, shuffle, uid } from './rng';
import type { FactStats } from '../learner/types';
import { factPairKey, pickWeakestFact } from './factDrill';
import type {
  ArithmeticSpec,
  Direction,
  EquationOp,
  MathSnakeProblem,
  MathSnakeTask,
  RngFunction,
  SnakeApple,
  SnakeCell,
} from '../types/game';

/**
 * Snake game-type predicate. All snake-family registrations (addition_snake,
 * multiplication_snake, …) share this engine + MathSnakeView. Any routing
 * logic keyed on game type must match ALL of them; `math_snake` is the
 * problem type, not a binding id.
 */
export const isSnakeGameType = (gameType: string): boolean => {
  return gameType.endsWith('_snake');
};

export const directionVectors: Record<Direction, [number, number]> = {
  UP: [0, -1],
  DOWN: [0, 1],
  LEFT: [-1, 0],
  RIGHT: [1, 0],
};

const oppositeDirection: Record<Direction, Direction> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

// ---------------------------------------------------------------------------
// Growth by level
// ---------------------------------------------------------------------------

/** The board is this many cells across its short axis, and 7 to 10 along the long one. */
export const SNAKE_SHORT_SIDE = 7;
export const SNAKE_MAX_LONG_SIDE = 10;
export const SNAKE_START_LENGTH = 3;
/** The smallest cell a board is laid out with before it trades rows for size. */
const SNAKE_COMFORT_CELL_PX = 44;

/** Step time at level 1, the cut per level and the floor. */
const STEP_MS_START = 1400;
const STEP_MS_PER_LEVEL = 25;
const STEP_MS_FLOOR = 900;

/** The child's own pick of how fast the snake crawls, as a share of the level's step time. */
export type SnakeSpeed = 'slow' | 'normal' | 'fast';
export const SNAKE_SPEEDS: readonly SnakeSpeed[] = ['slow', 'normal', 'fast'];
const SNAKE_SPEED_FACTOR: Record<SnakeSpeed, number> = { slow: 1.5, normal: 1, fast: 0.55 };

export const scaleSnakeStepMs = (stepMs: number, speed: SnakeSpeed): number =>
  Math.round(stepMs * SNAKE_SPEED_FACTOR[speed]);

/** Levels below this keep sums to the bottom third of a pack and skip missing numbers. */
const FULL_RANGE_LEVEL = 3;
const FIRST_WALL_LEVEL = 5;
const SECOND_WALL_LEVEL = 10;

export interface SnakeGrowth {
  /** Apples, so answers, on the board. */
  apples: number;
  walls: number;
  stepMs: number;
  /** Sums come from the bottom third of the pack's range. */
  bottomThird: boolean;
  missingNumbers: boolean;
}

export const getSnakeStepMs = (level: number): number =>
  Math.max(STEP_MS_FLOOR, STEP_MS_START - STEP_MS_PER_LEVEL * (Math.max(1, level) - 1));

export const getSnakeGrowth = (level: number): SnakeGrowth => {
  const early = level < FULL_RANGE_LEVEL;
  return {
    apples: early ? 3 : 4,
    walls: level >= SECOND_WALL_LEVEL ? 2 : level >= FIRST_WALL_LEVEL ? 1 : 0,
    stepMs: getSnakeStepMs(level),
    bottomThird: early,
    missingNumbers: !early,
  };
};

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
  return getSnakeGrowth(level).bottomThird ? bottomThirdOf(range) : range;
};

/** The range a spec's factors come from at this level. */
export const snakeFactorRange = (spec: ArithmeticSpec, level: number): [number, number] => {
  const range = spec.factorRange ?? defaultFactorRange(level);
  return getSnakeGrowth(level).bottomThird ? bottomThirdOf(range) : range;
};

/** The specs a level may draw a sum from: unlocked, and no missing numbers while the child is new. */
export const snakeSpecPool = (
  specs: readonly ArithmeticSpec[],
  level: number,
): readonly ArithmeticSpec[] => {
  const { missingNumbers } = getSnakeGrowth(level);
  const unlocked = specs.filter((s) => (s.unlockLevel ?? 1) <= level);
  const filtered = unlocked.filter((s) => missingNumbers || !MISSING_OPS.has(s.op));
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
  const useSpacedRep =
    factsKnown &&
    (spec.op === 'mul_result' ||
      spec.op === 'mul_missing' ||
      spec.op === 'div_result' ||
      spec.op === 'div_missing');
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

const createTask = (
  specs: readonly ArithmeticSpec[],
  level: number,
  rng: RngFunction,
  factsKnown: Readonly<Record<string, FactStats>> | undefined,
  optionCount: number,
): MathSnakeTask => {
  const { equation, answer, maxValue, fact } = generateEquation(specs, level, rng, factsKnown);
  const options = optionCount <= 1 ? [answer] : buildOptions(answer, optionCount, rng, maxValue);
  return { equation, answer, options, fact };
};

// ---------------------------------------------------------------------------
// The board
// ---------------------------------------------------------------------------

const cellKey = ([x, y]: SnakeCell): string => `${x},${y}`;
export const sameCell = (a: SnakeCell, b: SnakeCell): boolean => a[0] === b[0] && a[1] === b[1];

const isPortrait = (cols: number, rows: number): boolean => rows >= cols;

/**
 * The start (and respawn) lane: the snake's tail at the middle of the far short
 * side, heading along the long axis (the bottom, facing up, in portrait).
 */
const startLane = (cols: number, rows: number): { snake: SnakeCell[]; direction: Direction } => {
  if (isPortrait(cols, rows)) {
    const x = Math.floor(cols / 2);
    return {
      snake: [
        [x, rows - SNAKE_START_LENGTH],
        [x, rows - SNAKE_START_LENGTH + 1],
        [x, rows - 1],
      ],
      direction: 'UP',
    };
  }
  const y = Math.floor(rows / 2);
  return {
    snake: [
      [SNAKE_START_LENGTH - 1, y],
      [SNAKE_START_LENGTH - 2, y],
      [0, y],
    ],
    direction: 'RIGHT',
  };
};

/** The cells straight ahead of the head, nearest first. */
const cellsAhead = (head: SnakeCell, direction: Direction, count: number): SnakeCell[] => {
  const [dx, dy] = directionVectors[direction];
  return Array.from({ length: count }, (_, i): SnakeCell => [
    head[0] + dx * (i + 1),
    head[1] + dy * (i + 1),
  ]);
};

/** How many cells lie straight ahead of `head` before the edge. */
const roomAhead = (head: SnakeCell, direction: Direction, cols: number, rows: number): number => {
  switch (direction) {
    case 'UP':
      return head[1];
    case 'DOWN':
      return rows - 1 - head[1];
    case 'LEFT':
      return head[0];
    case 'RIGHT':
      return cols - 1 - head[0];
  }
};

/** The board's edges are open: a cell past one is the cell on the other side. */
export const wrapCell = ([x, y]: SnakeCell, cols: number, rows: number): SnakeCell => [
  ((x % cols) + cols) % cols,
  ((y % rows) + rows) % rows,
];

export const chebyshev = (a: SnakeCell, b: SnakeCell): number =>
  Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

const manhattan = (a: SnakeCell, b: SnakeCell): number =>
  Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

const allCells = (cols: number, rows: number): SnakeCell[] => {
  const cells: SnakeCell[] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push([x, y]);
  return cells;
};

/** Walls stand inside the board, off the start lane and the four cells in front of it, apart from each other. */
const placeWalls = (
  count: number,
  cols: number,
  rows: number,
  snake: SnakeCell[],
  direction: Direction,
  rng: RngFunction,
): SnakeCell[] => {
  if (count <= 0) return [];
  const head = snake[0] ?? [0, 0];
  const keepFree = new Set([...snake, ...cellsAhead(head, direction, 4)].map(cellKey));
  const candidates = shuffle(
    allCells(cols, rows).filter(
      ([x, y]) =>
        x >= 1 && x <= cols - 2 && y >= 1 && y <= rows - 2 && !keepFree.has(cellKey([x, y])),
    ),
    rng,
  );
  const walls: SnakeCell[] = [];
  for (const cell of candidates) {
    if (walls.length >= count) break;
    if (walls.every((w) => chebyshev(w, cell) >= 2)) walls.push(cell);
  }
  return walls;
};

interface AppleSeed {
  value: number;
  marked?: boolean;
}

/**
 * Where a task's apples lie. Never on the snake or a wall, not within two cells
 * ahead of the head, away from the head and at least one cell apart; a crowded
 * board relaxes the last two before it gives up a cell. The first task is the
 * exception: one apple, the right one, straight ahead of the head with two free
 * cells beyond it, so a child who only goes the way shown eats right.
 */
const layoutApples = (
  seeds: readonly AppleSeed[],
  cols: number,
  rows: number,
  snake: SnakeCell[],
  direction: Direction,
  walls: SnakeCell[],
  rng: RngFunction,
  firstTask: boolean,
): SnakeApple[] => {
  const head = snake[0] ?? [0, 0];
  if (firstTask) {
    const wallSet = new Set(walls.map(cellKey));
    const room = roomAhead(head, direction, cols, rows);
    const maxDistance = Math.max(2, Math.min(4, room - 2));
    let distance = maxDistance;
    while (
      distance > 2 &&
      cellsAhead(head, direction, distance + 2).some((c) => wallSet.has(cellKey(c)))
    ) {
      distance--;
    }
    const cell = cellsAhead(head, direction, distance)[distance - 1] ?? head;
    const first = seeds[0] ?? { value: 0 };
    return [{ cell, ...first }];
  }

  const blocked = new Set([...snake, ...walls, ...cellsAhead(head, direction, 2)].map(cellKey));
  const free = allCells(cols, rows).filter((c) => !blocked.has(cellKey(c)));
  const attempts: Array<{ fromHead: number; apart: number }> = [
    { fromHead: 3, apart: 2 },
    { fromHead: 2, apart: 2 },
    { fromHead: 0, apart: 1 },
    { fromHead: 0, apart: 0 },
  ];
  for (const { fromHead, apart } of attempts) {
    const picked: SnakeCell[] = [];
    for (const cell of shuffle(free, rng)) {
      if (picked.length >= seeds.length) break;
      if (manhattan(cell, head) < fromHead) continue;
      if (picked.every((p) => chebyshev(p, cell) >= apart)) picked.push(cell);
    }
    if (picked.length === seeds.length) {
      return seeds.map((seed, i) => ({ cell: picked[i] ?? head, ...seed }));
    }
  }
  return seeds.map((seed, i) => ({ cell: free[i] ?? head, ...seed }));
};

const seedsOf = (task: MathSnakeTask, firstTask: boolean): AppleSeed[] =>
  firstTask ? [{ value: task.answer }] : task.options.map((value) => ({ value }));

/** The board size that fits a stage `width` by `height` px: 7 cells across the short axis, 7 to 10 along the long one. */
export const fitBoardSize = (
  width: number,
  height: number,
): { cols: number; rows: number; cell: number } => {
  const portrait = height >= width;
  const short = portrait ? width : height;
  const long = portrait ? height : width;
  let cell = Math.floor(Math.min(short / SNAKE_SHORT_SIDE, long / SNAKE_MAX_LONG_SIDE));
  let along = SNAKE_MAX_LONG_SIDE;
  if (cell < SNAKE_COMFORT_CELL_PX) {
    cell = Math.floor(Math.min(short / SNAKE_SHORT_SIDE, long / SNAKE_SHORT_SIDE));
    along = Math.min(
      SNAKE_MAX_LONG_SIDE,
      Math.max(SNAKE_SHORT_SIDE, cell > 0 ? Math.floor(long / cell) : SNAKE_SHORT_SIDE),
    );
  }
  return portrait
    ? { cols: SNAKE_SHORT_SIDE, rows: along, cell }
    : { cols: along, rows: SNAKE_SHORT_SIDE, cell };
};

// ---------------------------------------------------------------------------
// Creating, fitting and respawning
// ---------------------------------------------------------------------------

export interface MathSnakeOptions {
  /** The learner's very first task: one apple, straight ahead. */
  firstTask?: boolean;
  factsKnown?: Readonly<Record<string, FactStats>>;
  cols?: number;
  rows?: number;
}

export const createMathSnakeProblem = (
  specs: readonly ArithmeticSpec[],
  level: number,
  rng: RngFunction = Math.random,
  options: MathSnakeOptions = {},
): MathSnakeProblem => {
  const cols = options.cols ?? SNAKE_SHORT_SIDE;
  const rows = options.rows ?? SNAKE_MAX_LONG_SIDE;
  const firstTask = options.firstTask ?? false;
  const growth = getSnakeGrowth(level);
  const { snake, direction } = startLane(cols, rows);
  const walls = placeWalls(growth.walls, cols, rows, snake, direction, rng);
  const math = createTask(specs, level, rng, options.factsKnown, firstTask ? 1 : growth.apples);
  return {
    type: 'math_snake',
    cols,
    rows,
    snake,
    direction,
    queuedDirection: null,
    apples: layoutApples(
      seedsOf(math, firstTask),
      cols,
      rows,
      snake,
      direction,
      walls,
      rng,
      firstTask,
    ),
    walls,
    waiting: true,
    started: false,
    taskId: uid(rng),
    firstTask,
    stepMs: growth.stepMs,
    math,
    specs,
    uid: uid(rng),
  };
};

/**
 * Lay the board out again for a stage of another shape. Allowed only while the
 * snake waits before the round's first step; after that the board is fixed for
 * the round, and a rotation only rescales it.
 */
export const fitBoard = (
  problem: MathSnakeProblem,
  cols: number,
  rows: number,
  rng: RngFunction = Math.random,
): MathSnakeProblem => {
  if (!problem.waiting || problem.started) return problem;
  if (problem.cols === cols && problem.rows === rows) return problem;
  const { snake, direction } = startLane(cols, rows);
  const walls = placeWalls(problem.walls.length, cols, rows, snake, direction, rng);
  return {
    ...problem,
    cols,
    rows,
    snake,
    direction,
    queuedDirection: null,
    walls,
    apples: layoutApples(
      problem.apples.map(({ value, marked }) => ({ value, marked })),
      cols,
      rows,
      snake,
      direction,
      walls,
      rng,
      problem.firstTask,
    ),
  };
};

/**
 * After a crash that costs a round life: the snake starts again short on the
 * start lane of the same board and waits; the sum stays, its apples lie anew.
 */
export const respawnMathSnake = (
  problem: MathSnakeProblem,
  rng: RngFunction = Math.random,
): MathSnakeProblem => {
  const { snake, direction } = startLane(problem.cols, problem.rows);
  return {
    ...problem,
    snake,
    direction,
    queuedDirection: null,
    waiting: true,
    apples: layoutApples(
      problem.apples.map(({ value, marked }) => ({ value, marked })),
      problem.cols,
      problem.rows,
      snake,
      direction,
      problem.walls,
      rng,
      problem.firstTask,
    ),
  };
};

// ---------------------------------------------------------------------------
// One step
// ---------------------------------------------------------------------------

/** Queue one turn for the next step; a second one before it, and a reverse or no turn at all, are ignored. */
export const turn = (problem: MathSnakeProblem, direction: Direction): MathSnakeProblem => {
  if (problem.queuedDirection) return problem;
  if (direction === problem.direction || direction === oppositeDirection[problem.direction]) {
    return problem;
  }
  return { ...problem, queuedDirection: direction };
};

export type SnakeEvent = 'moved' | 'ateRight' | 'ateWrong' | 'ateRevealed' | 'crashed';

/**
 * One step: the queued turn, then the head forward and the tail after it. The
 * edge leads to the other side; walls and the snake itself crash it. On an
 * apple the head only lands there and the event says which kind; growing and
 * the next sum are the answer path's.
 */
export const stepSnake = (
  problem: MathSnakeProblem,
): { problem: MathSnakeProblem; event: SnakeEvent } => {
  const direction =
    problem.queuedDirection && problem.queuedDirection !== oppositeDirection[problem.direction]
      ? problem.queuedDirection
      : problem.direction;
  const [dx, dy] = directionVectors[direction];
  const head = problem.snake[0] ?? [0, 0];
  const nextHead = wrapCell([head[0] + dx, head[1] + dy], problem.cols, problem.rows);

  // The tail moves away on the same step, so its cell is free to enter.
  const body = new Set(problem.snake.slice(0, -1).map(cellKey));
  const crashed = problem.walls.some((w) => sameCell(w, nextHead)) || body.has(cellKey(nextHead));
  if (crashed) {
    return { problem: { ...problem, direction, queuedDirection: null }, event: 'crashed' };
  }

  const stepped: MathSnakeProblem = {
    ...problem,
    snake: [nextHead, ...problem.snake.slice(0, -1)],
    direction,
    queuedDirection: null,
    started: true,
  };
  const apple = problem.apples.find((a) => sameCell(a.cell, nextHead));
  if (!apple) return { problem: stepped, event: 'moved' };
  if (apple.value !== problem.math.answer) return { problem: stepped, event: 'ateWrong' };
  return { problem: stepped, event: apple.marked ? 'ateRevealed' : 'ateRight' };
};

/** The paid hint: one wrong apple off the board, or null when none is left. */
export const eliminateWrongApple = (
  problem: MathSnakeProblem,
  rng: RngFunction = Math.random,
): MathSnakeProblem | null => {
  const wrong = problem.apples.filter((a) => a.value !== problem.math.answer);
  const pick = wrong[Math.floor(rng() * wrong.length)];
  return pick ? { ...problem, apples: problem.apples.filter((a) => a !== pick) } : null;
};

// ---------------------------------------------------------------------------
// The answer
// ---------------------------------------------------------------------------

/**
 * What an eat does to the board. Right: the snake grows by two and the next sum
 * lies on the board. Wrong: the eaten apple goes, the sum stays and the right
 * apple is marked.
 */
export const resolveMathSnakeAnswer = (
  problem: MathSnakeProblem,
  isCorrect: boolean,
  level: number,
  rng: RngFunction = Math.random,
  factsKnown?: Readonly<Record<string, FactStats>>,
): MathSnakeProblem => {
  const head = problem.snake[0] ?? [0, 0];

  if (!isCorrect) {
    return {
      ...problem,
      apples: problem.apples
        .filter((a) => !sameCell(a.cell, head))
        .map((a) => (a.value === problem.math.answer ? { ...a, marked: true } : a)),
    };
  }

  const tail = problem.snake[problem.snake.length - 1] ?? head;
  const snake = [...problem.snake, tail, tail];
  const math = createTask(problem.specs, level, rng, factsKnown, getSnakeGrowth(level).apples);
  return {
    ...problem,
    snake,
    math,
    taskId: uid(rng),
    firstTask: false,
    apples: layoutApples(
      seedsOf(math, false),
      problem.cols,
      problem.rows,
      snake,
      problem.direction,
      problem.walls,
      rng,
      false,
    ),
  };
};
