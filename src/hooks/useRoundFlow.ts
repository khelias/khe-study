/**
 * The end of a round, shared by every game (ADR 0005 points 1, 3 and 4):
 * a life lost to a failure, and a finished round's stars, level and end screen.
 */

import { useCallback } from 'react';
import { useGameStore } from '../stores/gameStore';
import { toldLevel, usePlaySessionStore } from '../stores/playSessionStore';
import { calculateStarReward } from '../engine/progression';
import { playMoment } from '../engine/audio';
import { tellPlayed } from '../engine/played';
import {
  isRoundPastLevel,
  isRoundPerfect,
  roundMovesLevel,
  type RoundState,
} from '../engine/round';
import { gameHasLevels } from '../games/data';
import { gameRegistry } from '../games/registry';
import { FULL_CAMPS_STARS } from '../meta/camps';
import { filledBy, type SlotResult } from '../meta/path';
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

/**
 * Fills the game's place on the path. From home or from the picker: what counts is that the game waits
 * on the path, but for the free place, which only a round begun for it fills.
 */
export function fillPath(gameType: string, pathSlot: number | null) {
  const game = useGameStore.getState();
  const slot = filledBy(game.activeLearnerProfile.meta.path, gameType, pathSlot);
  return slot === null ? null : game.completePathSlot(slot, gameType);
}

/** With every camp full a finished path brings stars. */
const starsOf = (path: Pick<SlotResult, 'brings'> | null): number =>
  path?.brings === 'stars' ? FULL_CAMPS_STARS : 0;

/** An endless game has had as many right answers as a usual round, and brings what one does. */
export function countAsRound(): void {
  const { gameType, pathSlot, notePath, noteRoundAchievements } = usePlaySessionStore.getState();
  if (!gameType) return;
  // All of it at once: the child may leave before the lives are gone.
  const { bringFood, earnStars } = useGameStore.getState();
  const result = fillPath(gameType, pathSlot);
  if (result) notePath({ brings: result.brings });
  const stars = starsOf(result);
  if (stars > 0) noteRoundAchievements(earnStars(stars, `endless_${gameType}`).newAchievements);
  bringFood();
}

export function useRoundFlow(): UseRoundFlowResult {
  const finishRound = useCallback((round: RoundState) => {
    const session = usePlaySessionStore.getState();
    const game = useGameStore.getState();
    const { gameType } = session;
    if (!gameType || round.status === 'playing') return;

    // An endless game moves no level, and has brought all it does on the way (`countAsRound`).
    const endless = session.climb !== null;
    const { goesOn = false } = round.spec;
    // Without levels, what an older build left stored brings no more stars.
    const level = goesOn ? 1 : game.getLevelForGame(gameType);
    const reached = round.status === 'reached';
    // A game whose rounds go on tells of its own from its view.
    if (!goesOn) {
      const since = session.gameStartTime ?? Date.now();
      tellPlayed(
        gameType,
        toldLevel(gameType, endless),
        Date.now() - since,
        reached ? 'reached' : 'lost',
      );
    }
    // The child's own way has no round better than another.
    const isPerfect = !goesOn && isRoundPerfect(round);
    const roundStars = reached ? calculateStarReward(gameType, level, isPerfect) : 0;

    // The round's answers unlocked some already; stars and the level may add more.
    const achievements: AchievementUnlock[] = [...session.roundAchievements];
    const addAchievements = (unlocks: AchievementUnlock[]) => {
      const seen = new Set(achievements.map((a) => a.id));
      achievements.push(...unlocks.filter((a) => !seen.has(a.id)));
    };
    // The path first: with every camp full a finished one adds to the round's stars.
    const pathResult = endless
      ? session.pathResult
      : reached
        ? fillPath(gameType, session.pathSlot)
        : null;
    const starsEarned = roundStars + starsOf(pathResult);
    if (starsEarned > 0 && !endless) {
      addAchievements(game.earnStars(starsEarned, `round_${gameType}_${level}`).newAchievements);
    }
    const record =
      !endless && gameHasLevels(gameType) && roundMovesLevel(round)
        ? game.recordRoundResult(gameType, level, reached, isRoundPastLevel(round))
        : null;
    if (reached) game.bringFood();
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
    const own =
      !endless && kind && best && shownRecord(kind, bestOf(learner, kind, gameType), best, reached);
    const result = {
      starsEarned,
      level,
      leveledUp: record?.leveledUp ?? false,
      highestLevel: standing.highestLevel,
      roundsReached: standing.roundsReached,
      achievements,
      path: pathResult && { brings: pathResult.brings },
      record: own || null,
    };
    if (goesOn) {
      // They wait for the next end screen, which may be some rounds away.
      session.noteRoundAchievements(achievements.slice(session.roundAchievements.length));
      session.renewRound(pathResult ? result : null);
      game.recordGameStart(gameType);
      return;
    }
    const usual = reached && config?.crossing ? RAFT_DOCK_DELAY_MS : ROUND_END_DELAY_MS;
    const wait = (reached ? config?.arrivalMs : config?.lostMs) ?? usual;
    setTimeout(() => {
      // Left for the menu or another round meanwhile: that round has its own end.
      if (usePlaySessionStore.getState().round !== round) return;
      usePlaySessionStore.getState().endRound(result);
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
