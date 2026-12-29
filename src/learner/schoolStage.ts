/**
 * Where the learner goes to school, which says what a game may ask: the national curriculum sets the
 * order. Asked once, and on the parent's page.
 */
import type { LearnerProfile } from './types';

export const STAGE = { kindergarten: 0, reader: 1, grade1: 2, grade2: 3, grade3: 4 } as const;
/** In the order of growing up, so that two compare; the last one stands for everyone older too. */
export type SchoolStage = (typeof STAGE)[keyof typeof STAGE];

/** The stage as answered, or the one that children of the age given before it was asked are at. */
export function stageOf({
  schoolStage,
  ageHint,
}: Pick<LearnerProfile, 'schoolStage' | 'ageHint'>): SchoolStage | undefined {
  if (schoolStage !== undefined || ageHint === undefined) return schoolStage;
  if (ageHint < 7) return STAGE.kindergarten;
  return ageHint < 8 ? STAGE.grade1 : ageHint < 9 ? STAGE.grade2 : STAGE.grade3;
}

/** From grade 2 on, where a game may have more in it than for the younger ones. */
export const isGrown = (learner: Parameters<typeof stageOf>[0]): boolean =>
  (stageOf(learner) ?? STAGE.kindergarten) >= STAGE.grade2;
