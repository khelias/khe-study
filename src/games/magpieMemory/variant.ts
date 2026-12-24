import { STAGE, type SchoolStage } from '../../learner/schoolStage';

/** Pictures only or pictures with words: what was chosen, else words for whoever may read them. */
export const picturePairsVariant = (variant?: string, stage?: SchoolStage): string =>
  variant ?? (stage === STAGE.kindergarten ? 'emoji_only' : 'emoji_word');
