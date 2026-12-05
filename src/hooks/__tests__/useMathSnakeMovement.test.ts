import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { advanceSnake, useMathSnakeMovement } from '../useMathSnakeMovement';
import { useAnswerHandler } from '../useAnswerHandler';
import { useGameEngine } from '../useGameEngine';
import { useRoundFlow } from '../useRoundFlow';
import { playMoment } from '../../engine/audio';
import { createMathSnakeProblem } from '../../engine/mathSnake';
import { createRng } from '../../engine/rng';
import { createLearnerProfileFromLegacyProgress } from '../../learner';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import type { MathSnakeProblem } from '../../types/game';
import '../../games/registrations';

vi.mock('../../engine/audio', () => ({
  playSound: vi.fn(),
  playMoment: vi.fn(),
}));

const ADD = [{ op: 'add_result' as const }];

const session = () => usePlaySessionStore.getState();
const snakeProblem = (): MathSnakeProblem => {
  const problem = session().problem;
  if (problem?.type !== 'math_snake') throw new Error('Expected a snake problem');
  return problem;
};

/** A bare portrait board with the snake running up its lane; `apple` is one cell ahead of the head. */
const running = (apple?: { value: number }): MathSnakeProblem => {
  const base = createMathSnakeProblem(ADD, 1, createRng(5), { cols: 7, rows: 10 });
  const head = base.snake[0] ?? [3, 7];
  return {
    ...base,
    waiting: false,
    walls: [],
    apples: apple ? [{ cell: [head[0], head[1] - 1], value: apple.value }] : [],
  };
};

const harness = () =>
  renderHook(() => ({
    engine: useGameEngine(),
    answer: useAnswerHandler(),
    flow: useRoundFlow(),
    move: useMathSnakeMovement({ paused: false, onAnswer: () => undefined }),
  }));

const tick = (
  hook: ReturnType<typeof harness>,
  clock: { elapsed: number },
  overrides: { paused?: boolean; hidden?: boolean } = {},
) =>
  act(() => {
    advanceSnake(16, clock, {
      paused: overrides.paused ?? false,
      hidden: overrides.hidden ?? false,
      onAnswer: hook.result.current.answer.handleAnswer,
      failTask: hook.result.current.flow.failTask,
      rng: hook.result.current.engine.getRng(),
    });
  });

describe('the snake tick', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(playMoment).mockClear();
    const learner = createLearnerProfileFromLegacyProgress({
      displayName: 'Test',
      legacyProfileId: '__active__',
      levelsByProfile: { __active__: {} },
      locale: 'et',
      now: 0,
    });
    useGameStore.setState({
      learners: [learner],
      activeLearnerId: learner.id,
      activeLearnerProfile: learner,
      soundEnabled: true,
    });
    session().resetSessionState();
    session().startGame('addition_snake');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('steps once the step time has banked, and not before', () => {
    const hook = harness();
    const problem = running();
    act(() => session().setProblem(problem));
    const clock = { elapsed: 0 };

    tick(hook, clock);
    expect(snakeProblem().snake[0]).toEqual(problem.snake[0]);

    clock.elapsed = problem.stepMs;
    tick(hook, clock);
    expect(snakeProblem().snake[0]).toEqual([3, 6]);
    expect(clock.elapsed).toBe(0);
  });

  it('does not step while the snake waits, and a long frame counts as a short one', () => {
    const hook = harness();
    const problem = { ...running(), waiting: true };
    act(() => session().setProblem(problem));
    const clock = { elapsed: problem.stepMs };

    tick(hook, clock);
    expect(snakeProblem().snake[0]).toEqual(problem.snake[0]);

    act(() => session().setProblem({ ...problem, waiting: false }));
    clock.elapsed = 0;
    act(() => {
      advanceSnake(5000, clock, {
        paused: false,
        hidden: false,
        onAnswer: () => undefined,
        failTask: () => null,
        rng: createRng(1),
      });
    });
    expect(clock.elapsed).toBe(100);
    expect(snakeProblem().snake[0]).toEqual(problem.snake[0]);
  });

  it.each([
    ['a dialog is open', { paused: true }],
    ['the tab is hidden', { hidden: true }],
  ])('holds still and waits for the child when %s', (_label, overrides) => {
    const hook = harness();
    const problem = running();
    act(() => session().setProblem(problem));
    const clock = { elapsed: problem.stepMs };

    tick(hook, clock, overrides);

    expect(snakeProblem().snake[0]).toEqual(problem.snake[0]);
    expect(snakeProblem().waiting).toBe(true);
    expect(clock.elapsed).toBe(0);

    // Back on screen it stays put until a move starts it.
    clock.elapsed = problem.stepMs;
    tick(hook, clock);
    expect(snakeProblem().snake[0]).toEqual(problem.snake[0]);
  });

  it('a move after a wait starts the snake at once and restarts the answer timer', () => {
    const hook = harness();
    const problem = { ...running(), waiting: true };
    act(() => session().setProblem(problem));
    vi.setSystemTime(Date.now() + 9000);
    const before = session().problemStartedAt;

    act(() => hook.result.current.move?.('LEFT'));

    expect(snakeProblem().waiting).toBe(false);
    expect(snakeProblem().queuedDirection).toBe('LEFT');
    expect(session().problemStartedAt).toBeGreaterThan(before ?? 0);
  });

  it('a right eat grows the snake, lays the next sum, and bites then says right', () => {
    const hook = harness();
    const problem = running();
    const withApple = { ...problem, apples: [] as MathSnakeProblem['apples'] };
    act(() => session().setProblem(withApple));
    const answer = snakeProblem().math.answer;
    const head = withApple.snake[0] ?? [3, 7];
    act(() =>
      session().setProblem({
        ...snakeProblem(),
        apples: [{ cell: [head[0], head[1] - 1], value: answer }],
      }),
    );
    const before = snakeProblem();

    tick(hook, { elapsed: before.stepMs });

    const after = snakeProblem();
    expect(after.snake).toHaveLength(before.snake.length + 2);
    expect(after.taskId).not.toBe(before.taskId);
    expect(session().round?.progress).toBe(1);
    expect(vi.mocked(playMoment).mock.calls.map((c) => c[0])).toEqual(['munch', 'right']);
  });

  it('a wrong eat costs a life, keeps the sum and marks the right apple', () => {
    const hook = harness();
    act(() => session().setProblem(running()));
    const base = snakeProblem();
    const head = base.snake[0] ?? [3, 7];
    act(() =>
      session().setProblem({
        ...base,
        apples: [
          { cell: [head[0], head[1] - 1], value: base.math.answer + 1 },
          { cell: [0, 0], value: base.math.answer },
        ],
      }),
    );

    const lives = session().round?.lives ?? 0;

    tick(hook, { elapsed: base.stepMs });

    const after = snakeProblem();
    expect(session().round?.lives).toBe(lives - 1);
    expect(after.taskId).toBe(base.taskId);
    expect(after.apples).toHaveLength(1);
    expect(after.apples[0]).toMatchObject({ value: base.math.answer, marked: true });
    expect(vi.mocked(playMoment).mock.calls.map((c) => c[0])).toEqual([
      'munch',
      'wrong',
      'lifeLost',
    ]);
  });

  it('a crash costs a life, counts the length and leaves the snake short and waiting', () => {
    const hook = harness();
    const problem = running();
    const atWall: MathSnakeProblem = {
      ...problem,
      walls: [[3, 2]],
      snake: [
        [3, 3],
        [3, 4],
        [3, 5],
        [3, 6],
      ],
    };
    act(() => session().setProblem(atWall));
    const lives = session().round?.lives ?? 0;

    tick(hook, { elapsed: atWall.stepMs });

    expect(session().round?.lives).toBe(lives - 1);
    expect(snakeProblem().snake).toHaveLength(3);
    expect(snakeProblem().waiting).toBe(true);
    expect(session().snakeSessionStats.maxSnakeLength).toBe(4);
  });

  it('a round of six right eats ends on a snake of fifteen and unlocks all three length badges', () => {
    const hook = harness();
    act(() => session().setProblem(running()));

    for (let eaten = 0; eaten < 6; eaten++) {
      const board = snakeProblem();
      const head = board.snake[0] ?? [3, 7];
      const [dx, dy] =
        board.direction === 'UP' ? [0, -1] : board.direction === 'DOWN' ? [0, 1] : [1, 0];
      act(() =>
        session().setProblem({
          ...board,
          walls: [],
          apples: [{ cell: [head[0] + dx, head[1] + dy], value: board.math.answer }],
        }),
      );
      tick(hook, { elapsed: board.stepMs });
    }

    expect(session().round?.progress).toBe(6);
    expect(session().round?.status).not.toBe('playing');
    expect(session().snakeSessionStats.maxSnakeLength).toBe(15);
    expect(useGameStore.getState().activeLearnerProfile.meta.stats.maxSnakeLength).toBe(15);
  });
});
