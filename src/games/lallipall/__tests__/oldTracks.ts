/**
 * The tracks of Lallipall as they were before the map: the physics is played on them, since between them
 * they have everything a track can have. `scripts/lallipall-solutions.mjs` finds the throws that clear them.
 */
import type { Flyer, Friend } from '../../../engine/lallipall';
import {
  beast,
  HIGH,
  KEEP,
  PAIR,
  PLACES,
  PYRAMID,
  stand,
  TWO,
  wall,
  whole,
  type Bouncer,
  type Place,
  type Spot,
  type Track,
} from '../tracks';

const bouncer = (x: number, z: number, size: number): Bouncer => ({ x, z, size });
/** What blows over a track of the second time round that has no wind of its own. */
const LATER_WIND = 2;
const bringerOf = (friend: Friend): string => `friend-${friend}`;
const CHOOSING = [1, 2, 3, 4, 5, 6].map((n) => `choose-${n}`);

const LAID: Readonly<Record<Place, readonly Parameters<typeof whole>[2][]>> = {
  bog: [
    { stands: [stand(8.5, 0, 1.12, -0.1, PAIR)] },
    { stands: [stand(14, 1.4, 1.12, HIGH, PAIR)], beasts: [beast('frog', 6.4, 0)] },
    {
      stands: [stand(10, -2.5, 1.12, -0.1, PAIR), stand(10, 2.5, 1.12, -0.1, PAIR)],
      beasts: [beast('hedgehog', 5.6, 0)],
    },
    { stands: [stand(12.5, 0, 1.4, HIGH, PYRAMID)], bouncers: [bouncer(6.2, 0, 1.5)] },
    {
      gold: 2,
      stands: [stand(9, -3, 1.12, -0.1, PAIR), stand(14, 2.4, 1.12, HIGH, PAIR)],
      beasts: [beast('frog', 6.6, 1.2)],
    },
    {
      stands: [stand(12.8, 0, 1.4, 1.2, PYRAMID)],
      walls: [wall(9.6, 0, 4.2, 2.8)],
      beasts: [beast('moose', 5.8, 0)],
    },
    {
      stands: [
        stand(9.4, -2.7, 1, -0.1, TWO),
        stand(11.2, 0, 1.12, -0.1, PAIR),
        stand(9.4, 2.7, 1, -0.1, TWO),
      ],
      beasts: [beast('hedgehog', 5.4, 0)],
    },
    {
      gold: 2,
      stands: [stand(14.6, 2.1, 1.9, 0.7, KEEP), stand(14, -4, 1.12, HIGH, PAIR)],
      bouncers: [bouncer(7.2, 1, 1.2)],
      beasts: [beast('frog', 6.6, -2)],
    },
  ],
  ice: [
    { stands: [stand(9.5, 0, 1.12, 0, PAIR)] },
    {
      stands: [stand(10, 0, 0.85, 0.1, TWO), stand(13, 0, 0.85, 0.1, TWO)],
      beasts: [beast('hare', 6.2, 0)],
    },
    {
      stands: [stand(12.8, 0, 1.12, 1, PAIR)],
      walls: [wall(9.6, 0, 3.1, 2.4)],
      beasts: [beast('moose', 5.8, 0)],
    },
    {
      stands: [stand(12, 0, 1.4, 0.2, PYRAMID)],
      walls: [wall(8, -3.8, 2.1, 0.7), wall(8, 3.8, 2.1, 0.7)],
    },
    { stands: [stand(12.8, 0, 1.4, HIGH, PYRAMID)], bouncers: [bouncer(6.4, 0, 1.55)] },
    {
      gold: 2,
      stands: [
        stand(10.6, -2.5, 0.85, 0.1, TWO),
        stand(13.8, -3.3, 0.85, 0.1, TWO),
        stand(9.6, 2.8, 1.12, 0, PAIR),
      ],
      beasts: [beast('hare', 6.4, -1.5)],
    },
    {
      gold: 2,
      stands: [
        stand(12.4, -2.9, 1.12, 1, PAIR),
        stand(10, 2.6, 0.85, 0.1, TWO),
        stand(13, 3.4, 0.85, 0.1, TWO),
      ],
      walls: [wall(9.4, -3, 1.7, 2.4)],
      beasts: [beast('moose', 5.8, -1.5), beast('hare', 6.4, 1.6)],
    },
    {
      gold: 2,
      stands: [
        stand(12.4, -3.2, 1.4, 0.6, PYRAMID),
        stand(10.4, 2.6, 0.85, 0.1, TWO),
        stand(13.4, 3.4, 0.85, 0.1, TWO),
      ],
      beasts: [beast('moose', 5.8, -1.5), beast('hare', 6.4, 1.6)],
    },
  ],
  beach: [
    { stands: [stand(9, 0, 1.12, -0.1, PAIR)] },
    { stands: [stand(12.2, -2.6, 1.12, 0.2, PAIR)], beasts: [beast('crane', 6.6, 0.4)] },
    {
      gold: 2,
      wind: -3,
      stands: [stand(8.8, -2.2, 1.12, -0.1, PAIR), stand(10.6, 2.2, 1.12, 0.2, PAIR)],
    },
    { stands: [stand(12.8, 0, 1.4, HIGH, PYRAMID)], bouncers: [bouncer(6.2, 0, 1.5)] },
    {
      gold: 2,
      wind: 3.5,
      stands: [stand(12, -2.8, 1.12, 0.2, PAIR), stand(12, 2.8, 1.12, 0.2, PAIR)],
      beasts: [beast('crane', 6.6, 0)],
    },
    {
      stands: [stand(10.4, 0, 1.12, 0.7, PAIR)],
      walls: [wall(7.4, 0, 3, 1.5)],
      beasts: [beast('bear', 14.6, 0)],
    },
    {
      gold: 2,
      stands: [stand(12.3, -3.1, 1.12, HIGH, PAIR), stand(12.3, 3.1, 1.12, HIGH, PAIR)],
      bouncers: [bouncer(6, -1.5, 1.2), bouncer(6, 1.5, 1.2)],
    },
    {
      gold: 2,
      stands: [stand(13, -2.2, 1.4, 0.6, PYRAMID), stand(12.4, 3.4, 1.12, HIGH, PAIR)],
      bouncers: [bouncer(6.2, 1.7, 1.2)],
      beasts: [beast('crane', 7, -1.2)],
    },
  ],
};

const mirrored = <T extends Spot>(things: readonly T[]): T[] =>
  things.map((thing) => ({ ...thing, z: 0 - thing.z }));
/** The same track from the other side, and with wind. */
const later = (track: Track): Track => ({
  ...track,
  id: `${track.id}-later`,
  wind: track.wind ? -track.wind : LATER_WIND,
  stands: mirrored(track.stands),
  bouncers: mirrored(track.bouncers),
  walls: mirrored(track.walls),
  beasts: mirrored(track.beasts),
});

const first = (place: Place): Track[] =>
  LAID[place].map((laid, i) => whole(place, `${place}-${i + 1}`, laid));
/** The tracks of a place in the order of the levels. */
const ofPlace = (place: Place): Track[] => [...first(place), ...first(place).map(later)];
export const TRACKS: readonly Track[] = PLACES.flatMap(ofPlace);

interface FriendTrack extends Track {
  /** The friend it brought, the only one who flew on it. */
  brings?: Friend;
  /** The clever one to throw here. */
  best?: Flyer;
}
const ONE = [1];
const pole = (x: number, z: number, top: number) => stand(x, z, 0.62, top, ONE);

export const FRIEND_TRACKS: readonly FriendTrack[] = [
  {
    ...whole('beach', bringerOf('nunnu'), {
      // The topmost crate looks over the wall, so that one sees what is behind it.
      stands: [stand(11.8, 0, 1.4, 1.9, PYRAMID)],
      walls: [wall(8, 0, 4.4, 4.6)],
    }),
    brings: 'nunnu',
  },
  {
    ...whole('ice', bringerOf('ossu'), {
      stands: [
        stand(11, -3.6, 1.12, 0, PAIR),
        stand(11, 0, 1.12, 0, PAIR),
        stand(11, 3.6, 1.12, 0, PAIR),
      ],
    }),
    brings: 'ossu',
  },
  {
    ...whole('bog', bringerOf('liisu'), {
      stands: [
        pole(8.5, 0, 1.6),
        pole(11.2, 1.7, 1.5),
        pole(14, 2, 1.4),
        pole(16.8, 0, 1.3),
        pole(19.4, -2, 1.2),
      ],
    }),
    brings: 'liisu',
  },
  {
    // The crates of the first stand are what the others are knocked down with.
    ...whole('bog', bringerOf('krastu'), {
      stands: [
        stand(8, 0, 1.12, -0.1, PAIR),
        pole(14.4, -3.6, 1),
        pole(14.8, 0, 1.4),
        pole(14.4, 3.6, 1),
      ],
    }),
    brings: 'krastu',
  },
  {
    ...whole('beach', bringerOf('muki'), {
      stands: [stand(11.5, 0, 0.5, 5.4, [1, 1, 1])],
    }),
    brings: 'muki',
  },
  {
    ...whole('ice', CHOOSING[0]!, {
      stands: [stand(15.2, 0, 1.4, 1.8, PYRAMID)],
      walls: [wall(6.6, 0, 3.6, 4.4), wall(9.2, 0, 3.6, 4.4), wall(11.8, 0, 3.6, 4.4)],
    }),
    best: 'nunnu',
  },
  {
    ...whole('beach', CHOOSING[1]!, {
      gold: 2,
      stands: [stand(11, -3.2, 1.12, 1.6, PAIR), stand(11, 3.2, 1.12, 1.6, PAIR)],
      walls: [wall(7.4, -3.2, 2.2, 3), wall(7.4, 3.2, 2.2, 3)],
    }),
    best: 'nunnu',
  },
  {
    ...whole('bog', CHOOSING[2]!, {
      stands: [stand(8, -1.2, 1.12, -0.1, PAIR), stand(13.4, 1.6, 1.12, HIGH, PAIR)],
    }),
    best: 'muki',
  },
  {
    ...whole('ice', CHOOSING[3]!, {
      stands: [stand(13.5, -3.7, 1, 0, TWO), stand(13, 0, 1, 0, TWO), stand(13.5, 3.7, 1, 0, TWO)],
    }),
    best: 'ossu',
  },
  {
    ...whole('beach', CHOOSING[4]!, {
      gold: 2,
      stands: [pole(9, 2.6, 1.6), pole(12.4, 0, 1.5), pole(15.6, -2.8, 1.4), pole(19, 0, 1.2)],
      walls: [wall(10.8, -3, 2.2, 5), wall(14, 3, 2.2, 5)],
    }),
    best: 'liisu',
  },
  {
    ...whole('bog', CHOOSING[5]!, {
      gold: 2,
      stands: [
        stand(11, -4.4, 1.12, -0.1, PAIR),
        stand(12.6, 0, 1.12, HIGH, PAIR),
        stand(10.4, 4.2, 0.85, -0.1, TWO),
      ],
      walls: [wall(8, -4.4, 2, 4)],
      beasts: [beast('frog', 6.4, 1.8)],
      bouncers: [bouncer(6, 5.4, 1)],
    }),
    best: 'muki',
  },
];

const BY_ID = new Map([...TRACKS, ...FRIEND_TRACKS].map((track) => [track.id, track]));
export const trackOf = (id: string): Track => {
  const track = BY_ID.get(id);
  if (!track) throw new Error(`No track ${id}`);
  return track;
};
