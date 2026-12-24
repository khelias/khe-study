import { itemKey, restedBy, type Rested } from '../engine/rested';

/** A learner who has met these, the newest first, and nothing else. */
export const metBefore = (...items: readonly string[]): Rested => {
  const keys = items.map(itemKey);
  return restedBy((key) => (keys.includes(key) ? keys.length - keys.indexOf(key) : 0));
};
