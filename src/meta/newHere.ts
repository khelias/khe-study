import { FIRST_GAME } from '../games/firstGame';
import { stageOf, type LearnerProfile } from '../learner';

/**
 * Whether a child is here for the first time: nobody has said its class, it has cleared no track and
 * opened no other game, nor finished a set. The first throw comes before the question about its class (ADR 0009 point 3).
 */
export const isNewHere = (
  learner: Pick<LearnerProfile, 'schoolStage' | 'ageHint' | 'ladder' | 'meta' | 'camps'>,
): boolean =>
  stageOf(learner) === undefined &&
  Object.keys(learner.ladder.won).length === 0 &&
  learner.camps.sets === 0 &&
  Object.entries(learner.meta.stats.gamesByType).every(
    ([gameId, times]) => gameId === FIRST_GAME || times === 0,
  );
