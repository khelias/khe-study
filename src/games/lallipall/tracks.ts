/**
 * What stands where on Lallipall's tracks, and which of them a level deals. `x` is ahead of the player
 * and `z` to the right, in metres; the water is at `WATER`.
 */
import { restedFirst, type Rested } from '../../engine/rested';
import type { RngFunction } from '../../types/game';

export type Place = 'bog' | 'ice' | 'beach';
export const PLACES: readonly Place[] = ['bog', 'ice', 'beach'];

export type Beast = 'frog' | 'hedgehog' | 'moose' | 'bear' | 'hare' | 'crane';

/** Crates in a row, from the bottom up. */
type Rows = readonly number[];
interface Spot {
  x: number;
  z: number;
}
/** A stump, a floe or a rock with crates on it; `top` is how high it stands. */
export interface Stand extends Spot {
  radius: number;
  top: number;
  rows: Rows;
}
/** A toadstool, a snow tube or a sunshade that throws him up. */
export interface Bouncer extends Spot {
  size: number;
}
export interface Wall extends Spot {
  half: number;
  top: number;
}
export interface Dweller extends Spot {
  beast: Beast;
}

export interface Track {
  id: string;
  place: Place;
  throws: number;
  /** Metres a second it pushes him to the right every second. */
  wind: number;
  stands: readonly Stand[];
  bouncers: readonly Bouncer[];
  walls: readonly Wall[];
  beasts: readonly Dweller[];
}

const THROWS = 3;
/** Where crates stand in several places, and where there is a castle of them. */
const MORE_THROWS = 4;
const MOST_THROWS = 5;
/** What blows over a track of the second time round that has no wind of its own. */
const LATER_WIND = 2;

/** A stand no throw reaches without a well-timed jump: an animal or a bouncer is the way up. */
export const HIGH = 4.8;

const PAIR: Rows = [2, 1];
const PYRAMID: Rows = [3, 2, 1];
const TWO: Rows = [1, 1];
const THREE: Rows = [1, 1, 1];
const CASTLE: Rows = [4, 4, 3, 2, 1];
const KEEP: Rows = [3, 3, 2, 1];

const stand = (x: number, z: number, radius: number, top: number, rows: Rows): Stand => ({
  x,
  z,
  radius,
  top,
  rows,
});
const bouncer = (x: number, z: number, size: number): Bouncer => ({ x, z, size });
const wall = (x: number, z: number, half: number, top: number): Wall => ({ x, z, half, top });
const beast = (kind: Beast, x: number, z: number): Dweller => ({ beast: kind, x, z });

type Laid = Partial<Omit<Track, 'id' | 'place' | 'stands'>> & Pick<Track, 'stands'>;

const LAID: Readonly<Record<Place, readonly Laid[]>> = {
  bog: [
    { stands: [stand(8.5, 0, 1.12, -0.1, PAIR)] },
    { stands: [stand(11.5, 1.6, 1.12, 0.5, PAIR)], beasts: [beast('frog', 6.4, -1.4)] },
    {
      throws: MORE_THROWS,
      stands: [stand(8.5, -2.3, 1.12, -0.1, PAIR), stand(10, 2.3, 1.12, 0.2, PAIR)],
    },
    { stands: [stand(12.5, 0, 1.4, HIGH, PYRAMID)], bouncers: [bouncer(6.2, 0, 1.5)] },
    {
      throws: MORE_THROWS,
      stands: [stand(12, -2.4, 1.1, 0.3, THREE), stand(12, 2.4, 1.1, 0.3, THREE)],
      beasts: [beast('hedgehog', 6.8, 0)],
    },
    {
      stands: [stand(12.8, 0, 1.4, 1.2, PYRAMID)],
      walls: [wall(9.6, 0, 4.2, 2.8)],
      beasts: [beast('moose', 5.8, -2.3)],
    },
    {
      throws: MORE_THROWS,
      stands: [
        stand(8.5, -2.7, 1, -0.1, TWO),
        stand(10.8, 0, 1.12, 1.4, PAIR),
        stand(8.5, 2.7, 1, -0.1, TWO),
      ],
      beasts: [beast('bear', 14.8, 0)],
    },
    {
      throws: MOST_THROWS,
      stands: [stand(13, 0, 1.9, 0.7, CASTLE)],
      bouncers: [bouncer(7.4, 0, 1.15)],
      beasts: [beast('frog', 7.4, -3.1), beast('hedgehog', 7.4, 3.1)],
    },
  ],
  ice: [
    { stands: [stand(9.5, 0, 1.12, 0, PAIR)] },
    {
      throws: MORE_THROWS,
      stands: [stand(9, -2.4, 0.85, 0.1, TWO), stand(9, 2.4, 0.85, 0.1, TWO)],
    },
    { stands: [stand(12.5, 0, 1.12, HIGH, PAIR)], beasts: [beast('hare', 6.6, 0)] },
    {
      stands: [stand(12, 0, 1.4, 0.2, PYRAMID)],
      walls: [wall(8, -3.8, 2.1, 0.7), wall(8, 3.8, 2.1, 0.7)],
    },
    { stands: [stand(12.8, 0, 1.4, HIGH, PYRAMID)], bouncers: [bouncer(6.4, 0, 1.55)] },
    {
      throws: MORE_THROWS,
      stands: [stand(12, -2.8, 1.2, 0.8, THREE), stand(12, 2.8, 1.2, 0.8, THREE)],
      beasts: [beast('moose', 6.8, 0)],
    },
    {
      throws: MORE_THROWS,
      stands: [stand(8.6, -3, 0.85, 0.1, TWO), stand(12, 1.2, 1.12, 0.4, PAIR)],
      beasts: [beast('hare', 6.6, 0.6)],
    },
    {
      throws: MOST_THROWS,
      stands: [stand(13, 0, 1.8, 0.4, CASTLE)],
      beasts: [beast('moose', 7, -3), beast('hare', 7, 3)],
    },
  ],
  beach: [
    { wind: 2.2, stands: [stand(9, 0, 1.12, -0.1, PAIR)] },
    { stands: [stand(12.4, 1.8, 1.12, 0.8, PAIR)], beasts: [beast('crane', 6.6, -1.2)] },
    {
      throws: MORE_THROWS,
      wind: -3.2,
      stands: [stand(8.8, -2.2, 1.12, -0.1, PAIR), stand(10.6, 2.2, 1.12, 0.2, PAIR)],
    },
    { stands: [stand(12.8, 0, 1.4, HIGH, PYRAMID)], bouncers: [bouncer(6.2, 0, 1.5)] },
    {
      throws: MORE_THROWS,
      wind: 3,
      stands: [stand(12, -2.6, 1.1, 0.3, THREE), stand(9.6, 2.8, 1.1, -0.1, TWO)],
      beasts: [beast('hedgehog', 7, -0.4)],
    },
    {
      throws: MORE_THROWS,
      stands: [stand(9.4, -2.4, 1.12, -0.1, PAIR), stand(9.4, 2.4, 1.12, -0.1, PAIR)],
      beasts: [beast('bear', 13.6, 0)],
    },
    {
      throws: MORE_THROWS,
      wind: -2,
      stands: [stand(12.6, -1.7, 1.12, HIGH, PAIR), stand(12.6, 1.7, 1.12, HIGH, PAIR)],
      walls: [wall(9.2, 0, 4.2, 1.2)],
      bouncers: [bouncer(5.6, 0, 1.4)],
    },
    {
      throws: MOST_THROWS,
      wind: 2.5,
      stands: [stand(13, 0, 1.9, 0.6, CASTLE)],
      beasts: [beast('crane', 7, -2.7), beast('hedgehog', 7, 2.7), beast('bear', 17, 0)],
    },
  ],
};

const whole = (place: Place, id: string, laid: Laid): Track => ({
  id,
  place,
  throws: THROWS,
  wind: 0,
  bouncers: [],
  walls: [],
  beasts: [],
  ...laid,
});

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
const BY_PLACE = Object.fromEntries(PLACES.map((place) => [place, ofPlace(place)])) as Record<
  Place,
  Track[]
>;
export const TRACKS: readonly Track[] = PLACES.flatMap((place) => BY_PLACE[place]);
const BY_ID = new Map(TRACKS.map((track) => [track.id, track]));

export const trackOf = (id: string): Track => {
  const track = BY_ID.get(id);
  if (!track) throw new Error(`No track ${id}`);
  return track;
};

/** A round: one track in each place. Past the last level come those the learner has not played for longest. */
export function dealTracks(level: number, rested: Rested, rng: RngFunction): string[] {
  return PLACES.map((place) => {
    const tracks = BY_PLACE[place];
    return (tracks[level - 1] ?? restedFirst(tracks, ({ id }) => id, rested, rng)[0]!).id;
  });
}

/** How many crates a track has. */
export const cratesOn = ({ stands }: Track): number =>
  stands.flatMap(({ rows }) => rows).reduce((sum, row) => sum + row, 0);

/** Where two play against each other, a field for each place. */
export const DUELS: Readonly<Record<Place, Track>> = {
  bog: whole('bog', 'bog-duel', {
    stands: [
      stand(8.6, -3, 1.12, 0, PAIR),
      stand(8.6, 3, 1.12, 0, PAIR),
      stand(13, 0, 2, 0.8, KEEP),
    ],
    beasts: [beast('frog', 7.2, 0), beast('bear', 17, 0)],
  }),
  ice: whole('ice', 'ice-duel', {
    stands: [stand(9, -3, 1.12, 0, PAIR), stand(9, 3, 1.12, 0, PAIR), stand(13, 0, 1.8, 0.4, KEEP)],
    beasts: [beast('hare', 7, 0)],
  }),
  beach: whole('beach', 'beach-duel', {
    wind: 2,
    stands: [
      stand(8.8, -3, 1.12, 0, PAIR),
      stand(8.8, 3, 1.12, 0, PAIR),
      stand(13, 0, 2, 0.8, KEEP),
    ],
    beasts: [beast('crane', 7.2, 0), beast('bear', 17, 0)],
  }),
};
