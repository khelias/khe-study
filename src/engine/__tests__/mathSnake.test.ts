import { describe, it, expect } from 'vitest';
import { createRng } from '../rng';
import {
  chebyshev,
  createMathSnakeProblem,
  eliminateWrongApple,
  fitBoard,
  fitBoardSize,
  getDistractorSpread,
  getSnakeGrowth,
  getSnakeStepMs,
  isSnakeGameType,
  resolveMathSnakeAnswer,
  respawnMathSnake,
  SNAKE_MAX_LONG_SIDE,
  SNAKE_SHORT_SIDE,
  SNAKE_START_LENGTH,
  snakeFactorRange,
  snakeSpecPool,
  snakeValueRange,
  scaleSnakeStepMs,
  stepSnake,
  wrapCell,
  turn,
  type SnakeEvent,
} from '../mathSnake';
import type { FactStats } from '../../learner/types';
import type { ArithmeticSpec, MathSnakeProblem, SnakeCell } from '../../types/game';

// Covers every op so no level falls into the empty-pool fallback.
const ALL_OPS_SPECS: readonly ArithmeticSpec[] = [
  { op: 'add_result' },
  { op: 'add_missing' },
  { op: 'sub_result' },
  { op: 'sub_missing_minuend' },
  { op: 'sub_missing_subtrahend' },
  { op: 'mul_result' },
  { op: 'mul_missing' },
];

const ADD_SPECS: readonly ArithmeticSpec[] = [{ op: 'add_result' }];

const key = ([x, y]: SnakeCell): string => `${x},${y}`;

/** A portrait board with the snake on its start lane and the board otherwise bare. */
const bareBoard = (overrides: Partial<MathSnakeProblem> = {}): MathSnakeProblem => ({
  ...createMathSnakeProblem(ADD_SPECS, 1, createRng(1), { cols: 7, rows: 10 }),
  apples: [],
  walls: [],
  ...overrides,
});

const RIGHT_ANSWER = 9;
const task = { equation: '4 + 5', answer: RIGHT_ANSWER, options: [8, 9, 10], fact: '4+5' };

describe('growth by level', () => {
  it('never makes level N+1 easier than level N', () => {
    for (let level = 1; level < 40; level++) {
      const a = getSnakeGrowth(level);
      const b = getSnakeGrowth(level + 1);
      expect(b.apples).toBeGreaterThanOrEqual(a.apples);
      expect(b.walls).toBeGreaterThanOrEqual(a.walls);
      expect(b.stepMs).toBeLessThanOrEqual(a.stepMs);
      if (a.missingNumbers) expect(b.missingNumbers).toBe(true);
      if (!a.bottomThird) expect(b.bottomThird).toBe(false);
    }
  });

  it('starts gently: three apples, no walls, a slow step, small sums, no missing numbers', () => {
    expect(getSnakeGrowth(1)).toEqual({
      apples: 3,
      walls: 0,
      stepMs: 1400,
      bottomThird: true,
      missingNumbers: false,
    });
  });

  it('adds a wall at level 5 and a second at level 10, and floors the step time', () => {
    expect(getSnakeGrowth(4).walls).toBe(0);
    expect(getSnakeGrowth(5).walls).toBe(1);
    expect(getSnakeGrowth(10).walls).toBe(2);
    expect(getSnakeStepMs(0)).toBe(1400);
    expect(getSnakeStepMs(100)).toBe(900);
  });

  it('cuts sums and factors to the bottom third of a range while the child is new', () => {
    const spec: ArithmeticSpec = { op: 'add_result', valueRange: [4, 20], factorRange: [2, 5] };
    expect(snakeValueRange(spec, 1)).toEqual([4, 9]);
    expect(snakeValueRange(spec, 3)).toEqual([4, 20]);
    expect(snakeFactorRange(spec, 1)).toEqual([2, 3]);
    expect(snakeFactorRange(spec, 3)).toEqual([2, 5]);
  });

  it('keeps missing numbers and locked specs out of the early pool', () => {
    const pool1 = snakeSpecPool(ALL_OPS_SPECS, 1).map((s) => s.op);
    expect(pool1).toEqual(['add_result', 'sub_result', 'mul_result']);
    const pool3 = snakeSpecPool(ALL_OPS_SPECS, 3).map((s) => s.op);
    expect(pool3).toContain('add_missing');
    const locked: ArithmeticSpec[] = [{ op: 'add_result' }, { op: 'sub_result', unlockLevel: 6 }];
    expect(snakeSpecPool(locked, 5).map((s) => s.op)).toEqual(['add_result']);
    expect(snakeSpecPool(locked, 6).map((s) => s.op)).toEqual(['add_result', 'sub_result']);
  });

  it('falls back to the unlocked specs when the filter would leave none', () => {
    const only: ArithmeticSpec[] = [{ op: 'add_missing' }];
    expect(snakeSpecPool(only, 1)).toEqual(only);
  });

  it('keeps distractors within two of a small answer and a tenth of a big one', () => {
    expect(getDistractorSpread(5)).toBe(2);
    expect(getDistractorSpread(29)).toBe(2);
    expect(getDistractorSpread(100)).toBe(10);
  });

  it('knows the snake game types', () => {
    expect(isSnakeGameType('addition_snake')).toBe(true);
    expect(isSnakeGameType('multiplication_big_snake')).toBe(true);
    expect(isSnakeGameType('star_mapper')).toBe(false);
  });
});

describe('fitBoardSize', () => {
  it('lays out 7 by 10 on a roomy portrait stage and 10 by 7 on a landscape one', () => {
    expect(fitBoardSize(360, 500)).toEqual({ cols: 7, rows: 10, cell: 50 });
    expect(fitBoardSize(900, 400)).toMatchObject({ cols: 10, rows: 7 });
  });

  it('trades rows for cell size on a short stage', () => {
    expect(fitBoardSize(300, 400)).toEqual({ cols: 7, rows: 9, cell: 42 });
  });

  it('always fits the stage with 7 cells on the short side and 7 to 10 on the long', () => {
    for (let width = 280; width <= 1400; width += 37) {
      for (let height = 280; height <= 1000; height += 41) {
        const { cols, rows, cell } = fitBoardSize(width, height);
        const [short, long] =
          cols < rows || (cols === rows && height >= width) ? [cols, rows] : [rows, cols];
        expect(short).toBe(SNAKE_SHORT_SIDE);
        expect(long).toBeGreaterThanOrEqual(SNAKE_SHORT_SIDE);
        expect(long).toBeLessThanOrEqual(SNAKE_MAX_LONG_SIDE);
        expect(cols * cell).toBeLessThanOrEqual(width);
        expect(rows * cell).toBeLessThanOrEqual(height);
      }
    }
  });
});

describe('a new board', () => {
  it('puts the snake on the start lane, waiting, heading along the long axis', () => {
    const portrait = createMathSnakeProblem(ADD_SPECS, 1, createRng(4), { cols: 7, rows: 10 });
    expect(portrait.snake).toHaveLength(SNAKE_START_LENGTH);
    expect(portrait.direction).toBe('UP');
    expect(portrait.snake[0]).toEqual([3, 7]);
    expect(portrait.waiting).toBe(true);
    expect(portrait.started).toBe(false);

    const landscape = createMathSnakeProblem(ADD_SPECS, 1, createRng(4), { cols: 10, rows: 7 });
    expect(landscape.direction).toBe('RIGHT');
    expect(landscape.snake[0]).toEqual([2, 3]);
  });

  it('keeps every rule of placement over 500 seeds and levels 1 to 20', () => {
    const boards: Array<[number, number]> = [
      [7, 10],
      [10, 7],
      [7, 7],
      [7, 8],
    ];
    for (let seed = 1; seed <= 500; seed++) {
      const level = ((seed - 1) % 20) + 1;
      const [cols, rows] = boards[seed % boards.length] ?? [7, 10];
      const problem = createMathSnakeProblem(ALL_OPS_SPECS, level, createRng(seed), {
        cols,
        rows,
      });
      const growth = getSnakeGrowth(level);
      const head = problem.snake[0] ?? [0, 0];
      const [hx, hy] = head;
      const ahead: Record<string, SnakeCell[]> = {
        UP: [
          [hx, hy - 1],
          [hx, hy - 2],
        ],
        DOWN: [
          [hx, hy + 1],
          [hx, hy + 2],
        ],
        LEFT: [
          [hx - 1, hy],
          [hx - 2, hy],
        ],
        RIGHT: [
          [hx + 1, hy],
          [hx + 2, hy],
        ],
      };
      const keepFree = new Set([...problem.snake, ...(ahead[problem.direction] ?? [])].map(key));

      expect(problem.walls).toHaveLength(growth.walls);
      for (const wall of problem.walls) {
        expect(wall[0]).toBeGreaterThanOrEqual(1);
        expect(wall[0]).toBeLessThanOrEqual(cols - 2);
        expect(wall[1]).toBeGreaterThanOrEqual(1);
        expect(wall[1]).toBeLessThanOrEqual(rows - 2);
        expect(keepFree.has(key(wall))).toBe(false);
      }
      for (const a of problem.walls) {
        for (const b of problem.walls)
          if (a !== b) expect(chebyshev(a, b)).toBeGreaterThanOrEqual(2);
      }

      const wallSet = new Set(problem.walls.map(key));
      expect(problem.apples).toHaveLength(growth.apples);
      const cells = new Set(problem.apples.map((a) => key(a.cell)));
      expect(cells.size).toBe(growth.apples);
      for (const apple of problem.apples) {
        const [x, y] = apple.cell;
        expect(x >= 0 && x < cols && y >= 0 && y < rows).toBe(true);
        expect(keepFree.has(key(apple.cell))).toBe(false);
        expect(wallSet.has(key(apple.cell))).toBe(false);
      }

      const values = problem.apples.map((a) => a.value);
      expect(new Set(values).size).toBe(values.length);
      expect(values).toContain(problem.math.answer);
      for (const value of values) expect(value).toBeGreaterThan(0);
    }
  });

  it('makes the first task fail-proof: one right apple straight ahead, reached without a turn', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const level = seed % 2 === 0 ? 1 : 12;
      const [cols, rows] = seed % 3 === 0 ? [10, 7] : [7, 10];
      const problem = createMathSnakeProblem(ADD_SPECS, level, createRng(seed), {
        cols,
        rows,
        firstTask: true,
      });
      expect(problem.apples).toHaveLength(1);
      expect(problem.apples[0]?.value).toBe(problem.math.answer);

      let current = problem;
      let event: SnakeEvent = 'moved';
      for (let steps = 0; event === 'moved' && steps < 20; steps++) {
        const next = stepSnake(current);
        event = next.event;
        current = next.problem;
      }
      expect(event).toBe('ateRight');
    }
  });

  it('draws a missed multiplication fact again, far more often than a fresh one', () => {
    const stats = (correct: number): FactStats => ({
      attempts: 4,
      correct,
      avgResponseMs: 3000,
      lastSeen: 0,
    });
    const factsKnown: Record<string, FactStats> = {};
    for (let a = 2; a <= 5; a++) {
      for (let b = a; b <= 5; b++) factsKnown[`${a}x${b}`] = stats(4);
    }
    factsKnown['3x4'] = stats(0);

    let weak = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const problem = createMathSnakeProblem([{ op: 'mul_result' }], 8, createRng(seed), {
        factsKnown,
      });
      if (problem.math.fact === '3x4') weak++;
    }
    // 1 pair in 10 uniformly would be about 20; the weak-fact pick takes it ~70 % of the time.
    expect(weak).toBeGreaterThan(100);
  });
});

describe('turn', () => {
  it('queues one turn, ignores a reverse, the same way and a second turn', () => {
    const problem = bareBoard();
    expect(problem.direction).toBe('UP');
    expect(turn(problem, 'DOWN')).toBe(problem);
    expect(turn(problem, 'UP')).toBe(problem);

    const queued = turn(problem, 'LEFT');
    expect(queued.queuedDirection).toBe('LEFT');
    expect(turn(queued, 'RIGHT')).toBe(queued);
  });
});

describe('wrapCell and the speed pick', () => {
  it('puts a cell past an edge on the other side', () => {
    expect(wrapCell([-1, 4], 7, 10)).toEqual([6, 4]);
    expect(wrapCell([7, 10], 7, 10)).toEqual([0, 0]);
    expect(wrapCell([3, 4], 7, 10)).toEqual([3, 4]);
  });

  it('slows and quickens the step of the level', () => {
    expect(scaleSnakeStepMs(1400, 'normal')).toBe(1400);
    expect(scaleSnakeStepMs(1400, 'slow')).toBeGreaterThan(1400);
    expect(scaleSnakeStepMs(1400, 'fast')).toBeLessThan(1000);
  });
});

describe('stepSnake', () => {
  it('moves the head forward and the tail after it', () => {
    const problem = bareBoard();
    const { problem: next, event } = stepSnake(problem);
    expect(event).toBe('moved');
    expect(next.snake).toHaveLength(problem.snake.length);
    expect(next.snake[0]).toEqual([3, 6]);
    expect(next.snake[next.snake.length - 1]).toEqual(problem.snake[1]);
    expect(next.started).toBe(true);
  });

  it('goes on to the other side at an edge, and eats an apple there', () => {
    const at: SnakeCell = [3, 9];
    const edge = bareBoard({
      math: task,
      apples: [{ cell: at, value: RIGHT_ANSWER }],
      snake: [
        [3, 0],
        [3, 1],
        [3, 2],
      ],
    });
    const { problem: next, event } = stepSnake(edge);
    expect(event).toBe('ateRight');
    expect(next.snake[0]).toEqual(at);
    expect(next.snake).toHaveLength(3);

    const side = stepSnake(
      bareBoard({
        direction: 'LEFT',
        snake: [
          [0, 4],
          [1, 4],
          [2, 4],
        ],
      }),
    );
    expect(side.event).toBe('moved');
    expect(side.problem.snake[0]).toEqual([6, 4]);
  });

  it('crashes on a wall just past the edge', () => {
    const edge = bareBoard({
      walls: [[3, 9]],
      snake: [
        [3, 0],
        [3, 1],
        [3, 2],
      ],
    });
    expect(stepSnake(edge).event).toBe('crashed');
  });

  it('takes the queued turn on the step, and a turn into itself is dropped', () => {
    const { problem: next } = stepSnake(turn(bareBoard(), 'LEFT'));
    expect(next.direction).toBe('LEFT');
    expect(next.queuedDirection).toBeNull();
    expect(next.snake[0]).toEqual([2, 7]);
  });

  it('reports the right apple, a wrong one and a revealed one', () => {
    const at: SnakeCell = [3, 6];
    const right = stepSnake(bareBoard({ math: task, apples: [{ cell: at, value: RIGHT_ANSWER }] }));
    expect(right.event).toBe('ateRight');
    expect(right.problem.snake[0]).toEqual(at);

    const wrong = stepSnake(bareBoard({ math: task, apples: [{ cell: at, value: 8 }] }));
    expect(wrong.event).toBe('ateWrong');

    const revealed = stepSnake(
      bareBoard({ math: task, apples: [{ cell: at, value: RIGHT_ANSWER, marked: true }] }),
    );
    expect(revealed.event).toBe('ateRevealed');
  });

  it('crashes on a wall and on its own body, and does not move', () => {
    const wall = stepSnake(bareBoard({ walls: [[3, 6]] }));
    expect(wall.event).toBe('crashed');
    expect(wall.problem.snake).toEqual(bareBoard().snake);

    const body = stepSnake(
      bareBoard({
        direction: 'RIGHT',
        snake: [
          [2, 2],
          [2, 3],
          [3, 3],
          [3, 2],
          [3, 1],
        ],
      }),
    );
    expect(body.event).toBe('crashed');
  });

  it('lets the head enter the cell the tail leaves on the same step', () => {
    const { event } = stepSnake(
      bareBoard({
        direction: 'DOWN',
        snake: [
          [2, 2],
          [3, 2],
          [3, 3],
          [2, 3],
        ],
      }),
    );
    expect(event).toBe('moved');
  });
});

describe('fitBoard', () => {
  it('lays the board out again while the snake waits before the first step', () => {
    const problem = createMathSnakeProblem(ADD_SPECS, 6, createRng(11), { cols: 7, rows: 10 });
    const fitted = fitBoard(problem, 10, 7, createRng(12));
    expect(fitted.cols).toBe(10);
    expect(fitted.rows).toBe(7);
    expect(fitted.direction).toBe('RIGHT');
    expect(fitted.apples.map((a) => a.value).sort()).toEqual(
      problem.apples.map((a) => a.value).sort(),
    );
    expect(fitted.walls).toHaveLength(problem.walls.length);
  });

  it('refuses after the first step, once the snake runs, and for the same size', () => {
    const problem = createMathSnakeProblem(ADD_SPECS, 1, createRng(11), { cols: 7, rows: 10 });
    expect(fitBoard(problem, 7, 10)).toBe(problem);
    const stepped = stepSnake({ ...problem, waiting: false }).problem;
    expect(fitBoard({ ...stepped, waiting: true }, 10, 7)).toEqual({ ...stepped, waiting: true });
    expect(fitBoard({ ...problem, waiting: false }, 10, 7).cols).toBe(7);
  });
});

describe('respawnMathSnake', () => {
  it('puts a short snake back on the lane, waiting, with the same sum and walls', () => {
    const problem = createMathSnakeProblem(ADD_SPECS, 6, createRng(21), { cols: 7, rows: 10 });
    const long = {
      ...problem,
      started: true,
      waiting: false,
      snake: [...problem.snake, [3, 3] as SnakeCell],
    };
    const again = respawnMathSnake(long, createRng(22));
    expect(again.snake).toHaveLength(SNAKE_START_LENGTH);
    expect(again.waiting).toBe(true);
    expect(again.math).toBe(problem.math);
    expect(again.walls).toEqual(problem.walls);
    expect(again.apples).toHaveLength(problem.apples.length);
  });
});

describe('resolveMathSnakeAnswer', () => {
  const eaten = (value: number): MathSnakeProblem =>
    stepSnake(
      bareBoard({
        math: task,
        apples: [
          { cell: [3, 6], value },
          { cell: [1, 2], value: value === RIGHT_ANSWER ? 8 : RIGHT_ANSWER },
        ],
      }),
    ).problem;

  it('grows the snake by two and lays the next sum on the board after a right eat', () => {
    const problem = eaten(RIGHT_ANSWER);
    const next = resolveMathSnakeAnswer(problem, true, 3, createRng(31));
    expect(next.snake).toHaveLength(problem.snake.length + 2);
    expect(next.taskId).not.toBe(problem.taskId);
    expect(next.apples).toHaveLength(getSnakeGrowth(3).apples);
    expect(next.apples.map((a) => a.value)).toContain(next.math.answer);
    expect(next.firstTask).toBe(false);
  });

  it('keeps the sum after a wrong eat, drops the eaten apple and marks the right one', () => {
    const problem = eaten(8);
    const next = resolveMathSnakeAnswer(problem, false, 3, createRng(32));
    expect(next.math).toBe(problem.math);
    expect(next.taskId).toBe(problem.taskId);
    expect(next.snake).toHaveLength(problem.snake.length);
    expect(next.apples).toHaveLength(1);
    expect(next.apples[0]).toMatchObject({ value: RIGHT_ANSWER, marked: true });
  });

  it('lets the marked apple be eaten on the way on', () => {
    const wrong = resolveMathSnakeAnswer(eaten(8), false, 3, createRng(33));
    const marked = wrong.apples[0];
    if (!marked) throw new Error('Expected the marked apple');
    const head = wrong.snake[0] ?? [0, 0];
    const placed: MathSnakeProblem = {
      ...wrong,
      apples: [{ ...marked, cell: [head[0], head[1] - 1] }],
    };
    expect(stepSnake(placed).event).toBe('ateRevealed');
  });
});

describe('eliminateWrongApple', () => {
  it('takes one wrong apple off and keeps the right one', () => {
    const problem = createMathSnakeProblem(ADD_SPECS, 3, createRng(7));
    const after = eliminateWrongApple(problem, createRng(1));
    expect(after?.apples).toHaveLength(problem.apples.length - 1);
    expect(after?.apples.some((a) => a.value === problem.math.answer)).toBe(true);
  });

  it('returns null when only the right apple is left', () => {
    const problem = createMathSnakeProblem(ADD_SPECS, 3, createRng(7));
    const alone = {
      ...problem,
      apples: problem.apples.filter((a) => a.value === problem.math.answer),
    };
    expect(eliminateWrongApple(alone)).toBeNull();
  });
});
