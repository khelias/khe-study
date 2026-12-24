import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAnswerHandler } from '../useAnswerHandler';
import { useGameEngine } from '../useGameEngine';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import { gameRegistry } from '../../games/registry';
import { useGameStore } from '../../stores/gameStore';
import { generateBattleLearn } from '../../games/battlelearn/generator';
import { createRng } from '../../engine/rng';
import { LEGACY_GAME_SKILL_IDS } from '../../learner';

import '../../games/registrations';
import { learnerMeta } from '../../test/utils';

vi.mock('../../engine/audio', () => ({
  playSound: vi.fn(),
  playMoment: vi.fn(),
}));

const START = new Date('2026-01-01T10:00:00Z').getTime();

function renderAnswerHandler() {
  return renderHook(() => {
    const engine = useGameEngine();
    return { engine, answer: useAnswerHandler(engine) };
  });
}

describe('useAnswerHandler session response time', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
    usePlaySessionStore.getState().resetSessionState();
    usePlaySessionStore.getState().startGame('word_builder');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('measures the response time from when the problem was shown', () => {
    const { result, rerender } = renderAnswerHandler();
    const problem = result.current.engine.generateProblemForGame('word_builder', 1);
    expect(problem).not.toBeNull();
    act(() => usePlaySessionStore.getState().setProblem(problem));
    rerender();

    vi.setSystemTime(START + 2500);
    act(() => result.current.answer.handleAnswer(true));

    const skillId = LEGACY_GAME_SKILL_IDS['word_builder']?.[0] ?? '';
    const { skillMastery } = useGameStore.getState().activeLearnerProfile;
    expect(skillMastery[skillId]?.rollingStats.avgResponseMs).toBe(2500);
  });
});

describe('useAnswerHandler next problem', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
    usePlaySessionStore.getState().resetSessionState();
    usePlaySessionStore.getState().startGame('letter_match');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('is a task of its own, not the first one over again', () => {
    const { result } = renderAnswerHandler();
    const first = result.current.engine.generateProblemForGame('letter_match', 1)!;
    act(() => usePlaySessionStore.getState().setProblem(first));
    act(() => result.current.answer.handleAnswer(true));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    const next = usePlaySessionStore.getState().problem!;
    expect(next).not.toBe(first);
    expect(next.uid).not.toBe(first.uid);
  });
});

describe('useAnswerHandler game-win confirmation', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
    usePlaySessionStore.getState().resetSessionState();
    usePlaySessionStore.getState().startGame('battlelearn');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reaches the round's goal without recording an answer", () => {
    const skillId = LEGACY_GAME_SKILL_IDS['battlelearn']?.[0] ?? '';
    const attempts = () =>
      useGameStore.getState().activeLearnerProfile.skillMastery[skillId]?.rollingStats.attempts ??
      0;
    const won = { ...generateBattleLearn(1, createRng(4)), gameWon: true };
    act(() => usePlaySessionStore.getState().setProblem(won));
    const { result } = renderAnswerHandler();
    const correctBefore = learnerMeta().stats.correctAnswers;
    const attemptsBefore = attempts();

    act(() => result.current.answer.handleAnswer(true, { confirmsGameWin: true }));

    const session = usePlaySessionStore.getState();
    expect(session.round?.status).toBe('reached');
    expect(learnerMeta().stats.correctAnswers).toBe(correctBefore);
    expect(attempts()).toBe(attemptsBefore);
    expect(session.currentStreak).toBe(0);
  });

  it('a right answer before the fleet is sunk does not reach the goal', () => {
    act(() => usePlaySessionStore.getState().setProblem(generateBattleLearn(1, createRng(4))));
    const { result } = renderAnswerHandler();

    act(() => result.current.answer.handleAnswer(true));

    expect(usePlaySessionStore.getState().round).toMatchObject({ progress: 0, status: 'playing' });
  });
});

describe('useAnswerHandler shown answer', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
    usePlaySessionStore.getState().resetSessionState();
    usePlaySessionStore.getState().startGame('letter_match');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts the shown right answer toward the goal but not as a known fact', () => {
    const skillId = LEGACY_GAME_SKILL_IDS['letter_match']?.[0] ?? '';
    const attempts = () =>
      useGameStore.getState().activeLearnerProfile.skillMastery[skillId]?.rollingStats.attempts ??
      0;
    const { result, rerender } = renderAnswerHandler();
    const problem = result.current.engine.generateProblemForGame('letter_match', 1);
    act(() => usePlaySessionStore.getState().setProblem(problem));
    rerender();

    act(() => result.current.answer.handleAnswer(false));
    const attemptsAfterWrong = attempts();
    const correctBefore = learnerMeta().stats.correctAnswers;
    act(() => result.current.answer.handleAnswer(true, { revealed: true }));

    const session = usePlaySessionStore.getState();
    expect(session.round?.progress).toBe(1);
    expect(attempts()).toBe(attemptsAfterWrong);
    expect(learnerMeta().stats.correctAnswers).toBe(correctBefore);
    expect(session.currentStreak).toBe(0);
  });

  it('records a snake answer under its fact and counts the eaten right apple as no attempt', () => {
    const skillId = LEGACY_GAME_SKILL_IDS['multiplication_snake']?.[0] ?? '';
    const mastery = () => useGameStore.getState().activeLearnerProfile.skillMastery[skillId];
    usePlaySessionStore.getState().startGame('multiplication_snake');
    const { result, rerender } = renderAnswerHandler();
    const problem = result.current.engine.generateProblemForGame('multiplication_snake', 1);
    if (problem?.type !== 'math_snake') throw new Error('Expected a snake problem');
    act(() => usePlaySessionStore.getState().setProblem(problem));
    rerender();

    const fact = '3x4';
    act(() => result.current.answer.handleAnswer(false, { asked: { label: '3 × 4 = ?', fact } }));
    expect(usePlaySessionStore.getState().snakeSessionStats.factHistory).toHaveProperty([
      '3 × 4 = ?',
    ]);
    expect(mastery()?.factsKnown?.[fact]).toBeDefined();
    const attempts = mastery()?.rollingStats.attempts ?? 0;

    act(() => result.current.answer.handleAnswer(true, { revealed: true }));

    expect(mastery()?.rollingStats.attempts).toBe(attempts);
    expect(usePlaySessionStore.getState().currentStreak).toBe(0);
  });
});

describe('what an answer leaves in the memory', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
    useGameStore.getState().resetGame();
    usePlaySessionStore.getState().resetSessionState();
  });
  afterEach(() => vi.useRealTimers());

  const begin = (gameType: string) => {
    usePlaySessionStore.getState().startGame(gameType);
    const { result, rerender } = renderAnswerHandler();
    const problem = result.current.engine.generateProblemForGame(gameType, 3)!;
    act(() => usePlaySessionStore.getState().setProblem(problem));
    rerender();
    vi.advanceTimersByTime(1000);
    const seen = () => useGameStore.getState().activeLearnerProfile.seen[gameType] ?? {};
    return { result, items: gameRegistry.get(gameType)!.itemsOf!(problem), seen };
  };

  it('is the task it was about, in a round that lies in one problem', () => {
    const { result, items, seen } = begin('shape_dash');
    expect(seen()).toEqual({});
    act(() => result.current.answer.handleAnswer(false, { item: items[1] }));
    expect(Object.keys(seen())).toEqual([items[1]!.toLowerCase()]);
    act(() => result.current.answer.handleAnswer(true, { item: items[1], revealed: true }));
    expect(seen()[items[1]!.toLowerCase()]?.missed).toBeDefined();
    act(() => result.current.answer.handleAnswer(true, { item: items[2] }));
    expect(seen()[items[2]!.toLowerCase()]).toEqual({ at: START + 1000 });
  });

  it('is the one task of a problem, which a right answer after a wrong one leaves missed', () => {
    const { result, items, seen } = begin('word_builder');
    const word = items[0]!.toLowerCase();
    expect(seen()[word]).toEqual({ at: START });
    act(() => result.current.answer.handleAnswer(false));
    act(() => result.current.answer.handleAnswer(true));
    expect(seen()[word]).toEqual({ at: START, missed: START + 1000 });
  });

  it('is every pair of a board of the magpie, and none of them missed', () => {
    const { result, seen } = begin('memory_math');
    act(() => result.current.answer.handleAnswer(false, { met: ['1 + 1', '1 + 2'] }));
    expect(seen()).toEqual({ '1 + 1': { at: START + 1000 }, '1 + 2': { at: START + 1000 } });
  });
});
