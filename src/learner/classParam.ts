/** The class a parent's page puts into a game's address, so that the first round suits the child. */
import { STAGE, stageOf, type SchoolStage } from './schoolStage';
import type { LearnerProfile } from './types';

const CLASS_STAGE = {
  lasteaed: STAGE.kindergarten,
  '1': STAGE.grade1,
  '2': STAGE.grade2,
  '3': STAGE.grade3,
} as const satisfies Record<string, SchoolStage>;

export type ClassName = keyof typeof CLASS_STAGE;

export const CLASS_PARAM = 'klass';

export const classStage = (name: string | null): SchoolStage | undefined =>
  Object.entries(CLASS_STAGE).find(([one]) => one === name)?.[1];

const TAB_KEY = 'class_from_address';

/**
 * The stage an address gives this learner: one whose stage nobody has said, or who got it from an
 * address in this same tab, where a parent looks at one class after another.
 */
export function stageFromAddress(
  name: string | null,
  learner: LearnerProfile,
): SchoolStage | undefined {
  const stage = classStage(name);
  if (stage === undefined) return undefined;
  if (stageOf(learner) !== undefined && sessionStorage.getItem(TAB_KEY) !== learner.id)
    return undefined;
  sessionStorage.setItem(TAB_KEY, learner.id);
  return stage;
}
