/**
 * The end of a round, shared by every game (ADR 0005 points 1, 3 and 4):
 * a life lost to a failure, and a finished round's stars, level and end screen.
 */

import { useCallback } from 'react';
import { useGameStore } from '../stores/gameStore';
import { usePlaySessionStore } from '../stores/playSessionStore';
import { calculateStarReward } from '../engine/progression';
import { playMoment } from '../engine/audio';
import {
  isRoundPastLevel,
  isRoundPerfect,
  roundMovesLevel,
  type RoundState,
} from '../engine/round';
import { gameRegistry } from '../games/registry';
import { FULL_CAMPS_STARS } from '../meta/camps';
import { filledBy } from '../meta/path';
import { bestOf, shownRecord } from '../meta/records';
import type { AchievementUnlock } from '../types/achievement';

/** Time for the last answer's feedback before the end screen covers the game. */
export const ROUND_END_DELAY_MS = 900;
/** A raft that reached the far bank docks and waves its flag first (board 2A frame 4). */
export const RAFT_DOCK_DELAY_MS = 1500;
const LIFE_LOST_SOUND_DELAY_S = 0.3;

export interface UseRoundFlowResult {
  /** Rewards a round that ended and shows its end screen. */
  finishRound: (round: RoundState) => void;
  /**
   * A wrong answer or a game's own failure: a life, the round's end if it was
   * the last one, else the task starts over where the game registers how.
   */
  failTask: () => RoundState | null;
  /** A timed round ended, won or lost. */
  timeUp: (won: boolean) => void;
}

export function useRoundFlow(): UseRoundFlowResult {
  const finishRound = useCallback((round: RoundState) => {
    const session = usePlaySessionStore.getState();
    const game = useGameStore.getState();
    const { gameType } = session;
    if (!gameType || round.status === 'playing') return;

    const level = game.getLevelForGame(gameType);
    const reached = round.status === 'reached';
    const roundStars = reached ? calculateStarReward(gameType, level, isRoundPerfect(round)) : 0;

    // The round's answers unlocked some already; stars and the level may add more.
    const achievements: AchievementUnlock[] = [...session.roundAchievements];
    const addAchievements = (unlocks: AchievementUnlock[]) => {
      const seen = new Set(achievements.map((a) => a.id));
      achievements.push(...unlocks.filter((a) => !seen.has(a.id)));
    };
    // The path first: with every camp full a finished one adds to the round's stars.
    const { path } = game.activeLearnerProfile.meta;
    // From home or from the picker: what counts is that the game waits on the path, but for the free
    // place, which only a round begun for it fills.
    const slot = filledBy(path, gameType, session.pathSlot);
    const pathResult = reached && slot !== null ? game.completePathSlot(slot, gameType) : null;
    const starsEarned = roundStars + (pathResult?.brings === 'stars' ? FULL_CAMPS_STARS : 0);
    if (starsEarned > 0) {
      addAchievements(game.earnStars(starsEarned, `round_${gameType}_${level}`).newAchievements);
    }
    const record = roundMovesLevel(round)
      ? game.recordRoundResult(gameType, level, reached, isRoundPastLevel(round))
      : null;
    const standing = game.getLevelProgress(gameType);
    if (record) addAchievements(record.newAchievements);

    if (session.gameStartTime) {
      const played = Date.now() - session.gameStartTime + session.playedBeforeMs;
      const playTime = Math.floor(played / 1000);
      game.updateStats((stats) => ({
        ...stats,
        totalTimePlayed: stats.totalTimePlayed + playTime,
      }));
    }

    const { config, record: kind } = gameRegistry.get(gameType) ?? {};
    const { best } = usePlaySessionStore.getState();
    const learner = useGameStore.getState().activeLearnerProfile;
    const own = kind && best && shownRecord(kind, bestOf(learner, kind, gameType), best, reached);
    const usual = reached && config?.crossing ? RAFT_DOCK_DELAY_MS : ROUND_END_DELAY_MS;
    const wait = (reached ? config?.arrivalMs : config?.lostMs) ?? usual;
    setTimeout(() => {
      // Left for the menu or another round meanwhile: that round has its own end.
      if (usePlaySessionStore.getState().round !== round) return;
      usePlaySessionStore.getState().endRound({
        starsEarned,
        level,
        leveledUp: record?.leveledUp ?? false,
        highestLevel: standing.highestLevel,
        roundsReached: standing.roundsReached,
        achievements,
        path: pathResult && { brings: pathResult.brings },
        record: own ?? null,
      });
    }, wait);
  }, []);

  const failTask = useCallback(() => {
    const session = usePlaySessionStore.getState();
    // A failure reported after the round ended (BattleLearn's board stays live
    // until the end screen) must not finish it a second time.
    if (session.round?.status !== 'playing') return session.round;
    const livesBefore = session.round.lives;
    const round = session.loseRoundLife();
    if (round && round.lives < livesBefore) {
      // After the wrong answer's own tone, so the two do not blur.
      playMoment('lifeLost', useGameStore.getState().soundEnabled, LIFE_LOST_SOUND_DELAY_S);
    }
    if (round && round.status !== 'playing') finishRound(round);
    return round;
  }, [finishRound]);

  const timeUp = useCallback(
    (won: boolean) => {
      if (usePlaySessionStore.getState().round?.status !== 'playing') return;
      const round = usePlaySessionStore.getState().finishTimedRound(won);
      if (round) finishRound(round);
    },
    [finishRound],
  );

  return { finishRound, failTask, timeUp };
}
