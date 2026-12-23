/** The squirrels' nest of Kujundite jooks: it keeps the nuts of every round, and they bring company. */

/** How many nuts in the nest bring each new squirrel. */
export const FRIENDS_AT = [60, 200, 400, 700, 1100] as const;

/** The squirrels that have moved in beside the first. */
export const friendsAt = (nuts: number): number =>
  FRIENDS_AT.filter((needed) => needed <= nuts).length;

/** How many nuts the nest needs for the next one; undefined when all have come. */
export const nextFriendAt = (nuts: number): number | undefined =>
  FRIENDS_AT.find((needed) => needed > nuts);
