import { useCallback, useEffect, useRef } from 'react';
import { useGameStore } from '../stores/gameStore';
import { usePlaySessionStore } from '../stores/playSessionStore';
import { useGameEngine } from './useGameEngine';
import { useRoundFlow } from './useRoundFlow';
import { playMoment } from '../engine/audio';
import { isSnakeGameType, respawnMathSnake, stepSnake, turn } from '../engine/mathSnake';
import { pickedStepMs } from '../stores/snakeSpeedStore';
import type { RoundState } from '../engine/round';
import type { AnswerOptions } from './useAnswerHandler';
import type { Direction, RngFunction } from '../types/game';

/** A frame longer than this counts as this long, so a stalled tab does not jump the snake. */
const MAX_FRAME_MS = 100;
/** The verdict note comes after the bite, which is two short notes long. */
const EAT_VERDICT_DELAY_S = 0.12;

interface SnakeClock {
  /** Time banked toward the next step. */
  elapsed: number;
}

interface SnakeTickContext {
  /** A dialog of the game screen is open. */
  paused: boolean;
  /** The tab is not visible. */
  hidden: boolean;
  onAnswer: (isCorrect: boolean, options?: AnswerOptions) => void;
  failTask: () => RoundState | null;
  rng: RngFunction;
}

/** Every eat bites; the right or wrong note follows it. */
const eatSound = (verdict: 'right' | 'wrong'): void => {
  const sound = useGameStore.getState().soundEnabled;
  playMoment('munch', sound);
  playMoment(verdict, sound, EAT_VERDICT_DELAY_S);
};

/**
 * One frame of the snake's own movement. The snake steps every `stepMs` (scaled by the child's speed pick) while
 * the round plays; it holds still while it waits, a dialog is open or the tab
 * is hidden, and waits for the child again after any pause. An eat goes to the
 * answer path with the board as the step left it, a crash costs a life and the
 * snake starts again short.
 */
export const advanceSnake = (dtMs: number, clock: SnakeClock, ctx: SnakeTickContext): void => {
  const session = usePlaySessionStore.getState();
  const problem = session.problem;
  if (!problem || problem.type !== 'math_snake' || session.round?.status !== 'playing') {
    clock.elapsed = 0;
    return;
  }
  if (ctx.paused || ctx.hidden) {
    clock.elapsed = 0;
    if (!problem.waiting) session.setProblem({ ...problem, waiting: true });
    return;
  }
  if (problem.waiting) {
    clock.elapsed = 0;
    return;
  }

  clock.elapsed += Math.min(dtMs, MAX_FRAME_MS);
  if (clock.elapsed < pickedStepMs(problem.stepMs)) return;
  clock.elapsed = 0;

  const { problem: stepped, event } = stepSnake(problem);
  switch (event) {
    case 'moved':
      session.setProblem(stepped);
      return;
    case 'ateRight':
      eatSound('right');
      ctx.onAnswer(true, { problem: stepped });
      return;
    case 'ateWrong':
      eatSound('wrong');
      ctx.onAnswer(false, { problem: stepped });
      return;
    case 'ateRevealed':
      eatSound('right');
      ctx.onAnswer(true, { revealed: true, problem: stepped });
      return;
    case 'crashed': {
      const length = problem.snake.length;
      session.trackSnakeLength(length);
      useGameStore.getState().updateStats((s) => ({
        ...s,
        maxSnakeLength: Math.max(s.maxSnakeLength || 0, length),
      }));
      const round = ctx.failTask();
      if (round?.status === 'playing') session.setProblem(respawnMathSnake(stepped, ctx.rng));
      return;
    }
  }
};

/**
 * The snake's movement: its tick, and the input that turns it and ends its
 * waiting (a swipe, the pad, a key or a tap). Returns undefined for non-snake
 * games so the caller can pass the result straight into GameRenderer's `onMove`.
 */
export const useMathSnakeMovement = ({
  paused,
  onAnswer,
}: {
  paused: boolean;
  onAnswer: (isCorrect: boolean, options?: AnswerOptions) => void;
}): ((direction: Direction) => void) | undefined => {
  const { getRng } = useGameEngine();
  const { failTask } = useRoundFlow();
  const gameType = usePlaySessionStore((state) => state.gameType);
  const isSnake = gameType !== null && isSnakeGameType(gameType);

  const clock = useRef<SnakeClock>({ elapsed: 0 });
  const live = useRef({ paused, onAnswer, failTask, getRng });
  useEffect(() => {
    live.current = { paused, onAnswer, failTask, getRng };
  });

  useEffect(() => {
    if (!isSnake) return undefined;
    let frame = 0;
    let last: number | null = null;
    const loop = (now: number): void => {
      frame = requestAnimationFrame(loop);
      const dt = last === null ? 0 : now - last;
      last = now;
      const { paused: isPaused, onAnswer: answer, failTask: fail, getRng: rng } = live.current;
      advanceSnake(dt, clock.current, {
        paused: isPaused,
        hidden: document.hidden,
        onAnswer: answer,
        failTask: fail,
        rng: rng(),
      });
    };
    // rAF stops in a hidden tab, so the pause is marked when the tab leaves.
    const onVisibility = (): void => {
      const { problem } = usePlaySessionStore.getState();
      if (document.hidden && problem?.type === 'math_snake' && !problem.waiting) {
        usePlaySessionStore.getState().setProblem({ ...problem, waiting: true });
      }
    };
    frame = requestAnimationFrame(loop);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isSnake]);

  const onMove = useCallback((direction: Direction): void => {
    const session = usePlaySessionStore.getState();
    const problem = session.problem;
    if (!problem || problem.type !== 'math_snake') return;
    if (session.round?.status !== 'playing' || live.current.paused) return;

    const turned = turn(problem, direction);
    if (!problem.waiting) {
      if (turned !== problem) session.setProblem(turned);
      return;
    }
    // The first input after a wait starts the snake at once, and the sum's answer time with it.
    session.setProblem({ ...turned, waiting: false });
    session.restartProblemTimer();
    clock.current.elapsed = pickedStepMs(problem.stepMs);
  }, []);

  return isSnake ? onMove : undefined;
};
