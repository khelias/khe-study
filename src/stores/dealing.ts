/**
 * Dealing the active learner's next problem: the generator gets what they have met in the game, and
 * what the problem asks at once is met from then on.
 */
import { getMechanicIdForGame } from '../games/data';
import { askedAtOnce, gameRegistry } from '../games/registry';
import { LEGACY_GAME_SKILL_IDS, stageOf } from '../learner';
import type { Problem, RngFunction } from '../types/game';
import { useGameStore } from './gameStore';

const noted = (gameType: string, problem: Problem): Problem => {
  const entry = gameRegistry.get(gameType);
  if (entry) useGameStore.getState().noteAsked(gameType, askedAtOnce(entry, problem));
  return problem;
};

/** Null for a game there is not, or one that fails to deal. */
export function dealProblem(gameType: string, level: number, rng: RngFunction): Problem | null {
  const entry = gameRegistry.get(gameType);
  if (!entry) {
    console.error(`Game not found in registry: ${gameType}`);
    return null;
  }
  const { activeLearnerProfile: learner, restedFor } = useGameStore.getState();
  // The binding's primary skill is the first entry in LEGACY_GAME_SKILL_IDS; closed-set
  // generators pick its weakest facts.
  const skillId = LEGACY_GAME_SKILL_IDS[gameType]?.[0];
  const factsKnown = skillId ? learner.skillMastery[skillId]?.factsKnown : undefined;
  try {
    return noted(
      gameType,
      entry.generator(level, rng, {
        rested: restedFor(gameType),
        contentPackId: entry.contentPackId,
        variant: learner.mechanicPreference?.[getMechanicIdForGame(gameType)]?.variant,
        stage: stageOf(learner),
        ball: learner.ball,
        skillChallenge: factsKnown ? { factsKnown } : undefined,
      }),
    );
  } catch (error) {
    console.error('Error generating problem:', error);
    return null;
  }
}

/** The endless game's problem with one more task of this level; `held` is null for the first. */
export function dealEndless(
  held: Problem | null,
  gameType: string,
  level: number,
  rng: RngFunction,
): Problem | null {
  const dealt = dealProblem(gameType, level, rng);
  return dealt && (gameRegistry.get(gameType)?.endless?.(held, dealt) ?? null);
}

/** The next question on the board `held`, for a game that keeps it; null when it stays as it is. */
export function dealNextOn(held: Problem, gameType: string, rng: RngFunction): Problem | null {
  const { activeLearnerProfile, getLevelForGame, restedFor } = useGameStore.getState();
  const entry = gameRegistry.get(gameType);
  const next = entry?.nextProblem?.(held, {
    level: getLevelForGame(gameType),
    rng,
    contentPackId: entry.contentPackId,
    rested: restedFor(gameType),
    stage: stageOf(activeLearnerProfile),
  });
  return next ? noted(gameType, next) : null;
}
