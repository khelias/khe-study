/**
 * Rounds through the answer handler, one test per row of Phase 1.7's failure
 * table (khe-meta plan study-game-feel-and-progression, Run 3).
 */

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAnswerHandler } from '../useAnswerHandler';
import { playMoment } from '../../engine/audio';
import { useGameEngine } from '../useGameEngine';
import { RAFT_DOCK_DELAY_MS, ROUND_END_DELAY_MS, useRoundFlow } from '../useRoundFlow';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import { useGameStore } from '../../stores/gameStore';
import { calculateStarReward } from '../../engine/progression';
import { OAK_LOST_MS } from '../../engine/laying';
import { GATE_POINTS } from '../../engine/shapeDash';
import { createLearnerProfileFromLegacyProgress } from '../../learner';
import type { Problem } from '../../types/game';

import '../../games/registrations';
import { localDay } from '../../meta/path';
import { learnerMeta, setLearnerMeta } from '../../test/utils';

vi.mock('../../engine/audio', () => ({
  playSound: vi.fn(),
  playMoment: vi.fn(),
}));

function renderRound() {
  return renderHook(() => {
    const engine = useGameEngine();
    return { engine, answer: useAnswerHandler(engine), flow: useRoundFlow() };
  });
}

function startWith(gameType: string) {
  usePlaySessionStore.getState().resetSessionState();
  usePlaySessionStore.getState().startGame(gameType);
  const { result, rerender } = renderRound();
  const problem = result.current.engine.generateProblemForGame(gameType, 1);
  act(() => usePlaySessionStore.getState().setProblem(problem));
  rerender();
  return { result, rerender, problem: problem as Problem };
}

const round = () => usePlaySessionStore.getState().round;

describe('rounds through the answer handler', () => {
  beforeEach(() => {
    vi.useFakeTimers();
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
      soundEnabled: false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('a round begun from the picker fills the place where its game waits on the path', () => {
    const slots = ['pattern', 'letter_match', 'robo_path'].map((gameId) => ({
      gameId,
      done: false,
    }));
    setLearnerMeta({ path: { day: localDay(Date.now()), slots } });
    const { result, rerender } = startWith('letter_match');
    for (let i = round()!.spec.size; i > 0; i--) {
      act(() => result.current.answer.handleAnswer(true));
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      rerender();
    }
    expect(learnerMeta().path?.slots.map((slot) => slot.done)).toEqual([false, true, false]);
  });

  describe('a game whose rounds go on', () => {
    const session = () => usePlaySessionStore.getState();
    const onPath = (...gameIds: string[]) =>
      setLearnerMeta({
        path: {
          day: localDay(Date.now()),
          slots: gameIds.map((gameId) => ({ gameId, done: false })),
        },
      });
    const clear = (result: ReturnType<typeof startWith>['result'], tracks: number) => {
      for (let i = 0; i < tracks; i++) act(() => result.current.answer.handleAnswer(true));
      act(() => {
        vi.advanceTimersByTime(3000);
      });
    };

    it('goes on after a round, on the same problem and level, with its stars and food', () => {
      const { result, problem } = startWith('lallipall');
      const played = learnerMeta().stats.gamesPlayed;
      clear(result, 3);
      expect(session()).toMatchObject({ gameState: 'playing', heldEnd: null, roundResult: null });
      expect(session().problem?.uid).toBe(problem.uid);
      expect(round()).toMatchObject({ progress: 0, status: 'playing' });
      expect(session()).toMatchObject({ currentStreak: 0, score: 0 });
      const level = useGameStore.getState().getLevelProgress('lallipall');
      expect(level).toMatchObject({ level: 1, roundsReached: 0 });
      expect(learnerMeta().stars).toBe(calculateStarReward('lallipall', 1));
      expect(learnerMeta().stats.gamesPlayed).toBe(played + 1);
      clear(result, 3);
      expect(learnerMeta().stars).toBe(2 * calculateStarReward('lallipall', 1));
      expect(session().showHeldEnd()).toBe(false);
      expect(useGameStore.getState().activeLearnerProfile.food.length).toBeGreaterThan(0);
    });

    it('brings no more stars for a level that an older build left stored', () => {
      const own = useGameStore.getState().activeLearnerProfile;
      const kept = { mechanicId: 'lallipall', difficulty: 10, highestLevel: 10, lastUpdatedAt: 0 };
      const learner = { ...own, mechanicPreference: { lallipall: kept } };
      useGameStore.setState({ learners: [learner], activeLearnerProfile: learner });
      expect(useGameStore.getState().getLevelForGame('lallipall')).toBe(10);
      const { result } = startWith('lallipall');
      clear(result, 3);
      expect(learnerMeta().stars).toBe(calculateStarReward('lallipall', 1));
    });

    it('tells on the next end screen what was unlocked in a round without one', () => {
      const { stats } = learnerMeta();
      setLearnerMeta({ stats: { ...stats, collectedStars: 49 } });
      const { result } = startWith('lallipall');
      clear(result, 3);
      onPath('pattern', 'lallipall', 'robo_path');
      clear(result, 3);
      act(() => void session().showHeldEnd());
      const told = session().roundResult?.achievements.map(({ id }) => id);
      expect(told?.filter((id) => id === 'star_collector_50')).toHaveLength(1);
    });

    it('holds the end of the round that fills a place on the path, until it is asked for', () => {
      onPath('pattern', 'lallipall', 'robo_path');
      const { result } = startWith('lallipall');
      clear(result, 3);
      expect(learnerMeta().path?.slots.map((slot) => slot.done)).toEqual([false, true, false]);
      expect(session().gameState).toBe('playing');
      // More is played before the child is ready for it.
      clear(result, 4);
      act(() => void session().showHeldEnd());
      expect(session()).toMatchObject({ gameState: 'round_over', heldEnd: null });
      expect(session().round?.status).toBe('reached');
      expect(session().roundResult?.path).toEqual({ brings: null });
    });

    it('tells at one end what two rounds brought, when both filled a place on the path', () => {
      setLearnerMeta({
        path: {
          day: localDay(Date.now()),
          slots: [
            { gameId: 'lallipall', done: false },
            { gameId: 'pattern', done: true },
            { gameId: 'lallipall', done: false },
          ],
        },
      });
      const { result } = startWith('lallipall');
      clear(result, 3);
      expect(session().heldEnd?.result.path).toEqual({ brings: null });
      clear(result, 3);
      act(() => void session().showHeldEnd());
      expect(learnerMeta().path?.slots.every(({ done }) => done)).toBe(true);
      expect(session().roundResult?.path?.brings).not.toBeNull();
      expect(session().roundResult?.starsEarned).toBeGreaterThanOrEqual(
        2 * calculateStarReward('lallipall', 1),
      );
    });

    it('goes on with a round left halfway, and drops an end nobody asked for', () => {
      onPath('pattern', 'lallipall', 'robo_path');
      const { result, problem } = startWith('lallipall');
      clear(result, 2);
      act(() => {
        session().returnToMenu();
        session().startGame('lallipall');
        session().setProblem(problem);
      });
      expect(round()?.progress).toBe(2);
      clear(result, 1);
      expect(session().heldEnd).not.toBeNull();
      act(() => session().returnToMenu());
      expect(session().heldEnd).toBeNull();
      // The half round is done with: the next visit begins a round of its own.
      act(() => void session().startGame('lallipall'));
      expect(round()?.progress).toBe(0);
    });
  });

  it('quiz: a wrong answer costs a life and the same task stays', () => {
    const { result, problem } = startWith('letter_match');

    act(() => result.current.answer.handleAnswer(false));
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(round()).toMatchObject({ lives: 2, progress: 0, status: 'playing' });
    expect(usePlaySessionStore.getState().problem?.uid).toBe(problem.uid);
  });

  it('a lost life plays its own tone after the wrong answer', () => {
    const { result } = startWith('letter_match');
    vi.mocked(playMoment).mockClear();

    act(() => result.current.answer.handleAnswer(false));

    expect(playMoment).toHaveBeenCalledWith('lifeLost', expect.any(Boolean), 0.3);
  });

  it('quiz: right answers count toward the goal and the last one ends the round with stars', () => {
    const { result, rerender } = startWith('letter_match');

    for (let i = 0; i < 8; i++) {
      act(() => result.current.answer.handleAnswer(true));
      act(() => {
        vi.advanceTimersByTime(700);
      });
      rerender();
    }
    expect(round()?.status).toBe('reached');
    act(() => {
      vi.advanceTimersByTime(ROUND_END_DELAY_MS);
    });

    const session = usePlaySessionStore.getState();
    const stars = calculateStarReward('letter_match', 1, true);
    expect(session.gameState).toBe('round_over');
    expect(session.round?.status).toBe('reached');
    // Not one mistake: the next level at once.
    expect(session.roundResult).toMatchObject({ starsEarned: stars, leveledUp: true });
    expect(learnerMeta().stars).toBe(stars);
    expect(useGameStore.getState().getLevelProgress('letter_match').level).toBe(2);
  });

  it('raft: a reached round lets the raft dock before the end screen', () => {
    const { result, rerender } = startWith('balance_scale');

    for (let i = 0; i < 7; i++) {
      act(() => result.current.answer.handleAnswer(true));
      act(() => {
        vi.advanceTimersByTime(700);
      });
      rerender();
    }
    act(() => result.current.answer.handleAnswer(true));
    expect(round()?.status).toBe('reached');
    act(() => {
      vi.advanceTimersByTime(ROUND_END_DELAY_MS);
    });
    expect(usePlaySessionStore.getState().gameState).not.toBe('round_over');
    act(() => {
      vi.advanceTimersByTime(RAFT_DOCK_DELAY_MS - ROUND_END_DELAY_MS);
    });
    expect(usePlaySessionStore.getState().gameState).toBe('round_over');
  });

  it('quiz: the third wrong answer loses the round without stars or level progress', () => {
    const { result } = startWith('balance_scale');

    for (let i = 0; i < 3; i++) act(() => result.current.answer.handleAnswer(false));
    expect(round()?.status).toBe('lost');
    // The round takes no more answers while its end comes up.
    act(() => result.current.answer.handleAnswer(true));
    expect(round()?.progress).toBe(0);
    act(() => {
      vi.advanceTimersByTime(ROUND_END_DELAY_MS);
    });

    expect(usePlaySessionStore.getState().roundResult).toMatchObject({
      starsEarned: 0,
      roundsReached: 0,
    });
    expect(learnerMeta().stars).toBe(0);
  });

  it('the oak: a lost round leaves time to see the right word', () => {
    const { result } = startWith('word_builder');
    for (let i = 0; i < 3; i++) act(() => result.current.answer.handleAnswer(false));
    const isOver = () => usePlaySessionStore.getState().gameState === 'round_over';
    act(() => {
      vi.advanceTimersByTime(OAK_LOST_MS - 1);
    });
    expect(isOver()).toBe(false);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(isOver()).toBe(true);
  });

  it('Kujundite jooks: one run lasts the round, a wrong shape costs a life, the fifth gate ends it', () => {
    const { result, rerender, problem } = startWith('shape_dash');
    const pass = (revealed = false) => {
      act(() => result.current.answer.handleAnswer(true, { revealed }));
      act(() => {
        vi.advanceTimersByTime(700);
      });
      rerender();
    };

    act(() => result.current.answer.handleAnswer(false));
    expect(round()).toMatchObject({ lives: 2, progress: 0, status: 'playing' });
    pass(true);
    for (let gate = 2; gate <= 4; gate++) {
      pass();
      expect(round()).toMatchObject({ lives: 2, progress: gate, status: 'playing' });
      expect(usePlaySessionStore.getState().problem?.uid).toBe(problem.uid);
    }
    pass();

    expect(round()?.status).toBe('reached');
    expect(usePlaySessionStore.getState().score).toBe(5 * GATE_POINTS);
    expect(learnerMeta().highScores.shape_dash).toBe(5 * GATE_POINTS);
    // The squirrel is on its way home and at the nest before the end screen.
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(usePlaySessionStore.getState().gameState).not.toBe('round_over');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(usePlaySessionStore.getState().gameState).toBe('round_over');
  });

  it('Robo Path: a failed attempt costs a life on the same task', () => {
    const { result, problem } = startWith('robo_path');
    act(() => result.current.answer.handleAnswer(false));
    expect(round()?.lives).toBe(2);
    expect(usePlaySessionStore.getState().problem?.uid).toBe(problem.uid);
  });

  it('BattleLearn: a wrong question costs a life and the question stays', () => {
    const { result, problem } = startWith('battlelearn');

    act(() => result.current.answer.handleAnswer(false));
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(round()).toMatchObject({ lives: 2, progress: 0, status: 'playing' });
    expect(usePlaySessionStore.getState().problem?.uid).toBe(problem.uid);
  });

  it('a failure reported after the round ended does not end it again', () => {
    const { result } = startWith('battlelearn');

    for (let i = 0; i < 3; i++) {
      act(() => {
        result.current.flow.failTask();
      });
    }
    expect(round()?.status).toBe('lost');
    const playedAtEnd = learnerMeta().stats.totalTimePlayed;
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    act(() => {
      result.current.flow.failTask();
    });
    act(() => {
      vi.advanceTimersByTime(ROUND_END_DELAY_MS);
    });

    // Finishing again would add the play time a second time.
    expect(learnerMeta().stats.totalTimePlayed).toBe(playedAtEnd);
    expect(usePlaySessionStore.getState().gameState).toBe('round_over');
  });

  it('BattleLearn: ships sunk with the free cones alone win the round, but no level', () => {
    useGameStore.getState().recordMechanicLevelUp('battlelearn', 3);
    const { result } = startWith('battlelearn');
    const before = useGameStore.getState().getLevelProgress('battlelearn');
    act(() => {
      void result.current.answer.handleAnswer(true, { confirmsGameWin: true });
    });
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(round()?.status).toBe('reached');
    expect(usePlaySessionStore.getState().roundResult).toMatchObject({
      leveledUp: false,
      highestLevel: before.highestLevel,
      roundsReached: before.roundsReached,
    });
    expect(useGameStore.getState().getLevelProgress('battlelearn')).toEqual(before);
  });

  it('BattleLearn: a lost life keeps the board', () => {
    const { result, problem } = startWith('battlelearn');

    act(() => {
      result.current.flow.failTask();
    });

    expect(round()).toMatchObject({ lives: 2, status: 'playing' });
    expect(usePlaySessionStore.getState().problem?.uid).toBe(problem.uid);
  });

  it('memory games: a cleared board reaches the goal; they report no mismatch to cost a life', () => {
    const { result } = startWith('picture_pairs');

    act(() => result.current.answer.handleAnswer(true));

    expect(round()).toMatchObject({ lives: 3, status: 'reached' });
  });

  it('Shape Shift: figures count toward the goal', () => {
    const { result, rerender } = startWith('shape_shift');

    act(() => result.current.answer.handleAnswer(true));
    act(() => {
      vi.advanceTimersByTime(700);
    });
    rerender();

    expect(round()).toMatchObject({ lives: 3, progress: 1, status: 'playing' });
  });

  it('fact drill: a wrong answer costs no life; the race may be lost', () => {
    const { result } = startWith('multiplication_fact_drill_1_5');

    act(() => result.current.answer.handleAnswer(false));
    expect(round()).toMatchObject({ lives: 0, status: 'playing' });

    act(() => result.current.flow.timeUp(false));
    act(() => {
      vi.advanceTimersByTime(ROUND_END_DELAY_MS);
    });

    expect(round()?.status).toBe('lost');
    expect(usePlaySessionStore.getState().gameState).toBe('round_over');
  });

  it('fact drill: a reached timed round gives stars and leaves the level alone', () => {
    const { result } = startWith('multiplication_fact_drill_1_5');
    act(() => {
      for (let i = 0; i < 10; i++) usePlaySessionStore.getState().recordRoundAnswer(true);
    });

    act(() => result.current.flow.timeUp(true));
    act(() => {
      vi.advanceTimersByTime(ROUND_END_DELAY_MS);
    });

    expect(round()?.status).toBe('reached');
    expect(learnerMeta().stars).toBeGreaterThan(0);
    expect(
      useGameStore.getState().getLevelProgress('multiplication_fact_drill_1_5').roundsReached,
    ).toBe(0);
  });

  it("the end screen lists achievements the round's answers unlocked", () => {
    const { result, rerender } = startWith('letter_match');

    for (let i = 0; i < 8; i++) {
      act(() => result.current.answer.handleAnswer(true));
      act(() => {
        vi.advanceTimersByTime(700);
      });
      rerender();
    }
    act(() => {
      vi.advanceTimersByTime(ROUND_END_DELAY_MS);
    });

    // The fifth right answer in a row unlocks perfect_5.
    const ids = usePlaySessionStore.getState().roundResult?.achievements.map((a) => a.id);
    expect(ids).toContain('perfect_5');
  });

  it('leaving for the menu before the end screen drops it', () => {
    const { result } = startWith('balance_scale');

    for (let i = 0; i < 3; i++) act(() => result.current.answer.handleAnswer(false));
    act(() => usePlaySessionStore.getState().returnToMenu());
    act(() => {
      vi.advanceTimersByTime(ROUND_END_DELAY_MS);
    });

    expect(usePlaySessionStore.getState().gameState).toBe('menu');
  });
});
