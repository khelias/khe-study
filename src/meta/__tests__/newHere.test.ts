import { describe, expect, it } from 'vitest';
import { createActiveLearnerProfile } from '../../stores/gameStoreHelpers';
import type { LearnerProfile } from '../../learner';
import { isNewHere } from '../newHere';

const learner = (over: (one: LearnerProfile) => Partial<LearnerProfile> = () => ({})) => {
  const one = createActiveLearnerProfile();
  return { ...one, ...over(one) };
};
const played = (gamesByType: Record<string, number>) =>
  learner(({ meta }) => ({ meta: { ...meta, stats: { ...meta.stats, gamesByType } } }));

describe('isNewHere', () => {
  it('holds until something is known of the child', () => {
    expect(isNewHere(learner())).toBe(true);
    expect(isNewHere(played({ lallipall: 3, pattern: 0 }))).toBe(true);
    expect(isNewHere(played({ pattern: 1 }))).toBe(false);
    expect(isNewHere(learner(() => ({ schoolStage: 0 })))).toBe(false);
    expect(isNewHere(learner(() => ({ ageHint: 6 })))).toBe(false);
    expect(isNewHere(learner(({ ladder }) => ({ ladder: { ...ladder, won: { 0: 1 } } })))).toBe(
      false,
    );
    expect(isNewHere(learner(({ camps }) => ({ camps: { ...camps, sets: 1 } })))).toBe(false);
  });
});
