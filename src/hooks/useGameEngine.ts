import { useState, useCallback } from 'react';
import { gameRegistry } from '../games/registry';
import { createRng } from '../engine/rng';
import { dealProblem } from '../stores/dealing';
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
    validateAnswer,
    getRng,
  };
}
