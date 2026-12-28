import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useGameStore } from '../gameStore';
import { keptOf, usePlaySessionStore } from '../playSessionStore';
import { createRng } from '../../engine/rng';
import { generateBattleLearn } from '../../games/battlelearn/generator';
import '../../games/registrations';
import type { BattleLearnProblem, Problem } from '../../types/game';

import { setLearner } from '../../test/utils';

describe('playSessionStore', () => {
  beforeEach(() => {
    // Reset store to initial state
    usePlaySessionStore.getState().resetSessionState();
  });

  describe('Game Initialization', () => {
    it('should start game correctly', () => {
      const { startGame } = usePlaySessionStore.getState();
      startGame('word_builder');

      const state = usePlaySessionStore.getState();
      expect(state.gameType).toBe('word_builder');
      expect(state.gameState).toBe('playing');
      expect(state.currentStreak).toBe(0);
      expect(state.gameStartTime).toBeTruthy();
    });
  });

  describe('Game State Management', () => {
    it('should return to menu', () => {
      const { startGame, returnToMenu } = usePlaySessionStore.getState();

      startGame('word_builder');
      returnToMenu();

      const state = usePlaySessionStore.getState();
      expect(state.gameState).toBe('menu');
      expect(state.gameType).toBeNull();
      expect(state.problem).toBeNull();
    });

    it('ends a round with its result', () => {
      const { startGame, endRound } = usePlaySessionStore.getState();
      startGame('word_builder');
      const result = {
        reached: true,
        starsEarned: 2,
        level: 1,
        leveledUp: false,
        highestLevel: 1,
        roundsReached: 1,
        counted: true,
        achievements: [],
        path: null,
        record: null,
        answered: 6,
        correct: 6,
      };

      endRound(result);

      expect(usePlaySessionStore.getState().gameState).toBe('round_over');
      expect(usePlaySessionStore.getState().roundResult).toEqual(result);
    });
  });

  describe('Rounds', () => {
    it("starts round one with the entry's goal and three lives", () => {
      usePlaySessionStore.getState().startGame('word_builder');
      expect(usePlaySessionStore.getState().round).toMatchObject({
        spec: { kind: 'tasks', size: 6 },
        progress: 0,
        lives: 3,
        status: 'playing',
      });
    });

    it('a lost round ends at its third life and the next round starts full', () => {
      const store = usePlaySessionStore.getState();
      store.startGame('letter_match');
      store.recordRoundAnswer(true);
      store.addScore(10);
      store.loseRoundLife();
      store.loseRoundLife();
      expect(store.loseRoundLife()?.status).toBe('lost');

      usePlaySessionStore.getState().startNextRound();

      const next = usePlaySessionStore.getState();
      expect(next.gameState).toBe('playing');
      expect(next.problem).toBeNull();
      expect(next.score).toBe(0);
      expect(next.roundResult).toBeNull();
      expect(next.round).toMatchObject({ progress: 0, lives: 3, status: 'playing' });
    });

    it("keeps a path round's slot through a restart and drops it when told", () => {
      const store = usePlaySessionStore.getState();
      store.startGame('letter_match', { pathSlot: 1 });
      store.startNextRound();
      expect(usePlaySessionStore.getState().pathSlot).toBe(1);
      usePlaySessionStore.getState().startNextRound(null);
      expect(usePlaySessionStore.getState().pathSlot).toBeNull();
    });

    it('the fact drill plays a timed round won or lost as the race says', () => {
      const store = usePlaySessionStore.getState();
      store.startGame('multiplication_fact_drill_1_5');
      for (let i = 0; i < 10; i++) store.recordRoundAnswer(true);
      expect(usePlaySessionStore.getState().round?.status).toBe('playing');
      expect(store.finishTimedRound(true)?.status).toBe('reached');
    });

    it('returning to the menu drops the round', () => {
      usePlaySessionStore.getState().startGame('word_builder');
      usePlaySessionStore.getState().returnToMenu();
      expect(usePlaySessionStore.getState().round).toBeNull();
    });
  });

  describe('A round left before its end', () => {
    const session = () => usePlaySessionStore.getState();
    const word = (uid: string) =>
      ({ type: 'word_builder', uid, shuffled: [] }) as unknown as Problem;
    const day = (uid: string) => ({ type: 'time_match', uid }) as unknown as Problem;
    const comeBack = (gameType: string) => {
      session().returnToMenu();
      return session().startGame(gameType);
    };

    it('goes on with its task, goal, lives, score and streak', () => {
      session().startGame('word_builder');
      session().setProblem(word('first'));
      session().recordRoundAnswer(true);
      session().submitAnswer(true);
      session().addScore(10);
      session().setProblem(word('second'));
      session().loseRoundLife();

      expect(comeBack('word_builder')).toBe(true);
      expect(session().round).toMatchObject({ progress: 1, lives: 2, status: 'playing' });
      expect(session().problem?.uid).toBe('second');
      expect(session()).toMatchObject({ score: 10, currentStreak: 1, gameState: 'playing' });
    });

    it('keeps the record as it was when the round began, and what the round has made of it', () => {
      const learner = useGameStore.getState().activeLearnerProfile;
      setLearner({ records: { echo: 5 } });
      session().startGame('pattern');
      session().setProblem({ type: 'pattern', uid: 'song' } as unknown as Problem);
      session().recordRoundAnswer(true);
      session().keep('round', 'song', {});
      session().noteRecord(7);
      session().noteRecord(6);
      expect(useGameStore.getState().activeLearnerProfile.records).toEqual({ echo: 7 });
      expect(comeBack('pattern')).toBe(true);
      expect(session().best).toEqual({ before: 5, made: 7 });
      session().startNextRound();
      expect(session().best).toEqual({ before: 7, made: null });

      session().startGame('word_builder');
      session().noteRecord(9);
      expect(session().best).toBeNull();
      setLearner({ records: learner.records });
    });

    it('is another round in the draft than in the game', () => {
      session().startGame('word_builder');
      session().setProblem(word('live'));
      session().recordRoundAnswer(true);
      session().returnToMenu();
      window.history.replaceState(null, '', '/games/word-builder?proov');
      expect(session().startGame('word_builder')).toBe(false);
      expect(session().round?.progress).toBe(0);
      session().returnToMenu();
      window.history.replaceState(null, '', '/');
      expect(session().startGame('word_builder')).toBe(true);
      expect(session().round?.progress).toBe(1);
    });

    it('lays a new task when the one on the stage was done', () => {
      session().startGame('word_builder');
      session().setProblem(word('first'));
      session().recordRoundAnswer(true);

      expect(comeBack('word_builder')).toBe(true);
      expect(session().round?.progress).toBe(1);
      expect(session().problem).toBeNull();
    });

    it('counts the time played, not the time away', () => {
      vi.useFakeTimers();
      session().startGame('word_builder');
      session().setProblem(word('first'));
      session().loseRoundLife();
      vi.advanceTimersByTime(20_000);
      session().returnToMenu();
      vi.advanceTimersByTime(600_000);
      session().startGame('word_builder');
      expect(session()).toMatchObject({ gameStartTime: Date.now(), playedBeforeMs: 20_000 });
      vi.useRealTimers();
    });

    it('takes the slot of the path it is opened from', () => {
      session().startGame('word_builder');
      session().setProblem(word('first'));
      session().loseRoundLife();
      session().returnToMenu();
      session().startGame('word_builder', { pathSlot: 2 });
      expect(session()).toMatchObject({ pathSlot: 2, round: { lives: 2 } });
    });

    it('starts anew when nothing was answered, when it ended, and after it went on once', () => {
      session().startGame('word_builder');
      session().setProblem(word('first'));
      expect(comeBack('word_builder')).toBe(false);

      session().setProblem(word('first'));
      for (let i = 0; i < 3; i++) session().loseRoundLife();
      expect(comeBack('word_builder')).toBe(false);

      session().setProblem(word('first'));
      session().loseRoundLife();
      expect(comeBack('word_builder')).toBe(true);
      session().startNextRound();
      session().setProblem(word('second'));
      expect(comeBack('word_builder')).toBe(false);
    });

    it('starts anew for another level or learner', () => {
      session().startGame('word_builder');
      session().setProblem(word('first'));
      session().loseRoundLife();
      session().returnToMenu();
      const { getLevelForGame } = useGameStore.getState();
      useGameStore.setState({ getLevelForGame: () => 2 });
      expect(session().startGame('word_builder')).toBe(false);
      useGameStore.setState({ getLevelForGame });
    });

    it('waits for its learner while another one plays the same game', () => {
      session().startGame('word_builder');
      session().setProblem(word('first'));
      session().loseRoundLife();
      session().returnToMenu();
      const { activeLearnerId } = useGameStore.getState();
      useGameStore.setState({ activeLearnerId: 'sibling' });
      expect(session().startGame('word_builder')).toBe(false);
      session().setProblem(word('second'));
      expect(comeBack('word_builder')).toBe(false);
      session().returnToMenu();
      useGameStore.setState({ activeLearnerId });
      expect(session().startGame('word_builder')).toBe(true);
      expect(session()).toMatchObject({ problem: { uid: 'first' }, round: { lives: 2 } });
    });

    it('waits while a new round at its level is opened and left without an answer', () => {
      session().startGame('word_builder');
      session().setProblem(word('first'));
      session().loseRoundLife();
      session().returnToMenu();
      const { getLevelForGame } = useGameStore.getState();
      useGameStore.setState({ getLevelForGame: () => 2 });
      session().startGame('word_builder');
      useGameStore.setState({ getLevelForGame });
      session().startNextRound();
      session().setProblem(word('second'));
      expect(comeBack('word_builder')).toBe(true);
      expect(session().problem?.uid).toBe('first');
    });

    it('is over when it was lost, though the child left before its end screen', () => {
      session().startGame('word_builder');
      session().setProblem(word('first'));
      session().loseRoundLife();
      expect(comeBack('word_builder')).toBe(true);
      session().loseRoundLife();
      session().loseRoundLife();
      expect(comeBack('word_builder')).toBe(false);
    });

    it('is over when its end raised the level', () => {
      session().startGame('word_builder');
      session().setProblem(word('first'));
      session().loseRoundLife();
      expect(comeBack('word_builder')).toBe(true);
      const { getLevelForGame } = useGameStore.getState();
      useGameStore.setState({ getLevelForGame: () => 2 });
      session().startNextRound();
      session().returnToMenu();
      useGameStore.setState({ getLevelForGame });
      expect(session().startGame('word_builder')).toBe(false);
    });

    it('asks a new question on a board whose question was answered', () => {
      session().startGame('battlelearn');
      const board = generateBattleLearn(1, createRng(3));
      session().setProblem(board);
      session().recordRoundAnswer(true);
      expect(comeBack('battlelearn')).toBe(true);
      const back = session().problem as BattleLearnProblem;
      expect(back.ships).toEqual(board.ships);
      expect(back.question).not.toBe(board.question);
    });

    it('keeps a question asked in the same words as the answered one', () => {
      session().startGame('battlelearn');
      const board = generateBattleLearn(1, createRng(3));
      const count = (shipsToCount: number): BattleLearnProblem => ({
        ...board,
        question: { ...board.question, prompt: 'count_ships', shipsToCount },
      });
      session().setProblem(count(2));
      session().recordRoundAnswer(true);
      session().setProblem(count(4));
      expect(comeBack('battlelearn')).toBe(true);
      expect(session().problem).toMatchObject({ question: { shipsToCount: 4 } });
    });

    it('never goes on with a timed round', () => {
      session().startGame('multiplication_fact_drill_1_5');
      session().setProblem(word('sum'));
      session().recordRoundAnswer(true);
      expect(comeBack('multiplication_fact_drill_1_5')).toBe(false);
    });

    it('goes on with a round that is one problem only where its view was', () => {
      session().startGame('time_match');
      session().setProblem(day('day'));
      session().recordRoundAnswer(true);
      expect(comeBack('time_match')).toBe(false);

      session().setProblem(day('day'));
      session().recordRoundAnswer(true);
      session().keep('round', 'day', { turn: 1 });
      expect(comeBack('time_match')).toBe(true);
      expect(session().problem?.uid).toBe('day');
      expect(keptOf('round', 'day')).toEqual({ turn: 1 });
      expect(keptOf('round', 'another')).toBeNull();
    });

    it('goes on with a round of one long board before its only answer, once it is begun', () => {
      const board = { type: 'memory_math', uid: 'board' } as unknown as Problem;
      session().startGame('memory_math');
      session().setProblem(board);
      expect(comeBack('memory_math')).toBe(false);

      session().setProblem(board);
      session().keep('round', 'board', { found: 1 });
      expect(comeBack('memory_math')).toBe(true);
      expect(keptOf('round', 'board')).toEqual({ found: 1 });
    });

    it('lays another round once the game is switched to its other variant', () => {
      session().startGame('picture_pairs');
      session().setProblem({ type: 'picture_pairs', uid: 'words' } as unknown as Problem);
      session().keep('round', 'words', { found: 1 });
      useGameStore.getState().setMechanicVariant('picture_pairs', 'emoji_only');
      expect(comeBack('picture_pairs')).toBe(false);
      useGameStore.getState().setMechanicVariant('picture_pairs', null);
    });
  });

  describe('Notifications', () => {
    it('should add and remove notifications', () => {
      const { addNotification, removeNotification } = usePlaySessionStore.getState();

      addNotification({ type: 'info', message: 'Hello' });
      const stateWithNotification = usePlaySessionStore.getState();
      expect(stateWithNotification.notifications.length).toBe(1);
      const [notification] = stateWithNotification.notifications;
      expect(notification?.type).toBe('info');
      expect(typeof notification?.createdAt).toBe('number');

      if (notification) {
        removeNotification(notification.id);
      }
      expect(usePlaySessionStore.getState().notifications.length).toBe(0);
    });

    it('should clear notifications', () => {
      const { addNotification, clearNotifications } = usePlaySessionStore.getState();

      addNotification({ type: 'info', message: 'One' });
      addNotification({ type: 'hint', message: 'Two' });
      expect(usePlaySessionStore.getState().notifications.length).toBe(2);

      clearNotifications();
      expect(usePlaySessionStore.getState().notifications.length).toBe(0);
    });
  });

  describe('Answer Submission', () => {
    it('should update streak on correct answer', () => {
      const { submitAnswer } = usePlaySessionStore.getState();

      submitAnswer(true);
      submitAnswer(true);

      expect(usePlaySessionStore.getState().currentStreak).toBe(2);
    });

    it('should reset streak on wrong answer', () => {
      const { submitAnswer } = usePlaySessionStore.getState();

      submitAnswer(true);
      submitAnswer(true);
      submitAnswer(false);

      expect(usePlaySessionStore.getState().currentStreak).toBe(0);
    });
  });

  describe('Score Management', () => {
    it('should set score', () => {
      const { setScore } = usePlaySessionStore.getState();

      setScore(50);
      expect(usePlaySessionStore.getState().score).toBe(50);
    });

    it('should add score', () => {
      const { addScore } = usePlaySessionStore.getState();

      addScore(10);
      addScore(20);

      expect(usePlaySessionStore.getState().score).toBe(30);
    });
  });

  describe('what goes wrong on a task', () => {
    const misses = () => usePlaySessionStore.getState().misses;

    it('is counted, a miss that costs no life too, until a right answer or another task', () => {
      const { startGame, setProblem, recordRoundAnswer, noteMiss } = usePlaySessionStore.getState();
      startGame('battlelearn');
      const board = generateBattleLearn(1, createRng(3));
      setProblem(board);
      recordRoundAnswer(false);
      noteMiss();
      expect(misses()).toBe(2);
      setProblem({ ...board, cones: 2 });
      expect(misses()).toBe(2);
      recordRoundAnswer(true);
      expect(misses()).toBe(0);
      noteMiss();
      setProblem({ ...board, uid: 'next' });
      expect(misses()).toBe(0);
    });
  });

  it('keeps a round whose free hint is taken when the child leaves it, so none is given twice', () => {
    const { startGame, setProblem, payForHint, returnToMenu } = usePlaySessionStore.getState();
    startGame('word_builder');
    setProblem({ type: 'word_builder', uid: 'one', shuffled: [] } as unknown as Problem);
    payForHint(1);
    returnToMenu();
    expect(startGame('word_builder')).toBe(true);
    expect(usePlaySessionStore.getState().round?.hinted).toBe(true);
  });

  it('gives the first hint of a round free, and leaves it free after one it could not sell', () => {
    const { startGame, payForHint } = usePlaySessionStore.getState();
    const stars = () => useGameStore.getState().activeLearnerProfile.meta.stars;
    startGame('word_builder');
    const before = stars();
    expect(payForHint(before + 1)).toBe(true);
    expect(stars()).toBe(before);
    expect(payForHint(before + 1)).toBe(false);
    expect(stars()).toBe(before);
    expect(usePlaySessionStore.getState().round?.hinted).toBe(true);
  });

  describe('Problem timing', () => {
    const START = new Date('2026-01-01T10:00:00Z').getTime();

    beforeEach(() => {
      vi.useFakeTimers({ now: START });
      usePlaySessionStore.getState().startGame('battlelearn');
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('keeps the start time while the same problem is updated', () => {
      const { setProblem } = usePlaySessionStore.getState();
      const board = generateBattleLearn(1, createRng(3));

      setProblem(board);
      vi.setSystemTime(START + 1000);
      setProblem({ ...board, cones: 2 });

      expect(usePlaySessionStore.getState().problemStartedAt).toBe(START);
    });

    it('restarts the timer for each question on the same board', () => {
      const { setProblem } = usePlaySessionStore.getState();
      const board = generateBattleLearn(1, createRng(3));
      const next = { ...board, question: { ...board.question, id: 'next', prompt: 'next' } };

      setProblem(board);
      vi.setSystemTime(START + 20_000);
      setProblem(next);
      vi.setSystemTime(START + 21_000);
      setProblem({ ...next, cones: 2 });

      expect(usePlaySessionStore.getState().problemStartedAt).toBe(START + 20_000);
    });
  });
});
