/** A draft: tracks on which friends stand and pass on what they can do. */
import type { Friend } from '../../engine/lallipall';
import type { Dweller, Track } from './tracks';

export const friend = (gives: Friend, x: number, z: number): Dweller => ({
  beast: 'hare',
  x,
  z,
  gives,
});

/** Who stands on each stone. */
export type Placed = readonly (Friend | null)[];
export const withFriends = (track: Track, placed: Placed): Track => ({
  ...track,
  beasts: [
    ...track.beasts,
    ...(track.spots ?? []).flatMap(({ x, z }, i) => (placed[i] ? [friend(placed[i], x, z)] : [])),
  ],
});
