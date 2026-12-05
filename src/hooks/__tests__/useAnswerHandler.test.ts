import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAnswerHandler } from '../useAnswerHandler';
import { useGameEngine } from '../useGameEngine';
import { usePlaySessionStore } from '../../stores/playSessionStore';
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
  return renderHook(() => ({ engine: useGameEngine(), answer: useAnswerHandler() }));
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

  it('measures the adaptive-difficulty response time from when the problem was shown', () => {
    const { result, rerender } = renderAnswerHandler();
    const { adaptiveDifficulty } = usePlaySessionStore.getState();
    const problem = result.current.engine.generateUniqueProblemForGame(
      'word_builder',
      1,
      adaptiveDifficulty,
    );
    expect(problem).not.toBeNull();
    act(() => usePlaySessionStore.getState().setProblem(problem));
    rerender();

    vi.setSystemTime(START + 2500);
    act(() => result.current.answer.handleAnswer(true));

    expect(usePlaySessionStore.getState().adaptiveDifficulty.averageResponseTime).toEqual([2500]);
  });

  it('records no response time when the problem start is unknown', () => {
    const { result, rerender } = renderAnswerHandler();
    const { adaptiveDifficulty } = usePlaySessionStore.getState();
    const problem = result.current.engine.generateUniqueProblemForGame(
      'word_builder',
      1,
      adaptiveDifficulty,
    );
    act(() => usePlaySessionStore.setState({ problem, problemStartedAt: null }));
    rerender();

    vi.setSystemTime(START + 2500);
    act(() => result.current.answer.handleAnswer(true));

    const state = usePlaySessionStore.getState().adaptiveDifficulty;
    expect(state.recentAccuracy).toEqual([true]);
    expect(state.averageResponseTime).toEqual([]);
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
    expect(session.adaptiveDifficulty.recentAccuracy).toEqual([]);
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
    const { adaptiveDifficulty } = usePlaySessionStore.getState();
    const problem = result.current.engine.generateUniqueProblemForGame(
      'letter_match',
      1,
      adaptiveDifficulty,
    );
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
    const { adaptiveDifficulty } = usePlaySessionStore.getState();
    const problem = result.current.engine.generateUniqueProblemForGame(
      'multiplication_snake',
      1,
      adaptiveDifficulty,
    );
    if (problem?.type !== 'math_snake') throw new Error('Expected a snake problem');
    act(() => usePlaySessionStore.getState().setProblem(problem));
    rerender();

    act(() => result.current.answer.handleAnswer(false));
    const fact = problem.math.fact;
    expect(mastery()?.factsKnown?.[fact]).toBeDefined();
    const attempts = mastery()?.rollingStats.attempts ?? 0;

    act(() => result.current.answer.handleAnswer(true, { revealed: true }));

    expect(mastery()?.rollingStats.attempts).toBe(attempts);
    expect(usePlaySessionStore.getState().currentStreak).toBe(0);
  });
});
