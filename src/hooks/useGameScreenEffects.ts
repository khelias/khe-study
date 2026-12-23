import { useEffect, useRef } from 'react';
import { useGameStore } from '../stores/gameStore';
import { usePlaySessionStore } from '../stores/playSessionStore';
import type { Problem } from '../types/game';

interface AdaptiveDifficulty {
  recentAccuracy: boolean[];
  averageResponseTime: number[];
  consecutiveCorrect: number;
  consecutiveWrong: number;
  difficultyMultiplier: number;
  levelAdjustment: number;
}

interface UseGameScreenEffectsParams {
  setShowGameDescription: (v: boolean) => void;
  generateUniqueProblemForGame: (
    gameType: string,
    level: number,
    adaptiveDifficulty: AdaptiveDifficulty,
  ) => Problem | null;
}

/**
 * Owns the GameScreen's lifecycle effects: initial problem generation and first-time
 * auto-open of the game description.
 */
export const useGameScreenEffects = ({
  setShowGameDescription,
  generateUniqueProblemForGame,
}: UseGameScreenEffectsParams): void => {
  const hasAutoShownDescriptionRef = useRef(false);
  const getLevelForGame = useGameStore((state) => state.getLevelForGame);

  const gameType = usePlaySessionStore((state) => state.gameType);
  const problem = usePlaySessionStore((state) => state.problem);
  const adaptiveDifficulty = usePlaySessionStore((state) => state.adaptiveDifficulty);
  const autoShowGameDescription = usePlaySessionStore((state) => state.autoShowGameDescription);
  const setAutoShowGameDescription = usePlaySessionStore(
    (state) => state.setAutoShowGameDescription,
  );
  const setProblem = usePlaySessionStore((state) => state.setProblem);

  // Generate initial problem on mount
  useEffect(() => {
    if (gameType && !problem) {
      const currentLevel = getLevelForGame(gameType);
      const newProblem = generateUniqueProblemForGame(gameType, currentLevel, adaptiveDifficulty);
      setProblem(newProblem);
    }
  }, [
    gameType,
    problem,
    getLevelForGame,
    adaptiveDifficulty,
    generateUniqueProblemForGame,
    setProblem,
  ]);

  // Auto-show game description on first entry. Defer open to next frame so modal opens after first paint (fixes iOS).
  // Do not cancel rAF in cleanup: clearing the flag re-runs this effect and would cancel the scheduled open.
  useEffect(() => {
    if (!gameType || !problem || !autoShowGameDescription || hasAutoShownDescriptionRef.current)
      return;
    hasAutoShownDescriptionRef.current = true;
    setAutoShowGameDescription(false);
    requestAnimationFrame(() => {
      setShowGameDescription(true);
    });
  }, [
    gameType,
    problem,
    autoShowGameDescription,
    setAutoShowGameDescription,
    setShowGameDescription,
  ]);
};
