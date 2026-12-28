import { useState, useCallback } from 'react';
import { gameRegistry } from '../games/registry';
import { createRng } from '../engine/rng';
import { climbLevel } from '../engine/climb';
import { dealEndless, dealProblem } from '../stores/dealing';
import { usePlaySessionStore } from '../stores/playSessionStore';
import type { Problem } from '../types/game';

// Import registrations to ensure games are registered
import '../games/registrations';

export function useGameEngine() {
  const [rng] = useState(() => {
    if (typeof window === 'undefined') {
      return createRng(Date.now());
    }
    const params = new URLSearchParams(window.location.search);
    const seedParam = params.get('seed');
    const parsed = seedParam ? parseInt(seedParam, 10) : null;
    return createRng(Number.isFinite(parsed) && parsed !== null ? parsed : Date.now());
  });

  const getRng = useCallback(() => rng, [rng]);

  const generateProblemForGame = useCallback(
    (gameType: string, level: number): Problem | null => dealProblem(gameType, level, rng),
    [rng],
  );

  /** The endless game's next task, as hard as the answers so far make it. */
  const dealEndlessTask = useCallback(
    (held: Problem | null, gameType: string): Problem | null => {
      const { climb } = usePlaySessionStore.getState();
      return climb && dealEndless(held, gameType, climbLevel(climb), rng);
    },
    [rng],
  );

  const validateAnswer = useCallback((problem: Problem, userAnswer: unknown): boolean => {
    if (!problem) return false;

    // Get validator from registry
    const gameEntry = gameRegistry.get(problem.type);
    if (!gameEntry) {
      console.warn(`Game not found in registry for validation: ${problem.type}`);
      return false;
    }

    // Use the registered validator
    return gameEntry.validator(problem, userAnswer);
  }, []);

  return {
    generateProblemForGame,
    dealEndlessTask,
    validateAnswer,
    getRng,
  };
}
