/**
 * What stands where on Lallipall's tracks, and which of them a level deals. `x` is ahead of the player
 * and `z` to the right, in metres; the water is at `WATER`.
 */
import type { Flyer, Friend } from '../../engine/lallipall';
import { restedFirst, type Rested } from '../../engine/rested';
import type { RngFunction } from '../../types/game';

export type Place = 'bog' | 'ice' | 'beach';
export const PLACES: readonly Place[] = ['bog', 'ice', 'beach'];

export type Beast = 'frog' | 'hedgehog' | 'moose' | 'bear' | 'hare' | 'crane';

/** Crates in a row, from the bottom up. */
type Rows = readonly number[];
export interface Spot {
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
  /** A friend stands here instead, and he goes on with what that one can do. */
  gives?: Friend;
}

export interface Track {
  id: string;
  place: Place;
  throws: number;
  /** Cleared with no more throws than this, it is golden. */
  gold: number;
  /** Metres a second it pushes him to the right every second. */
  wind: number;
  stands: readonly Stand[];
  bouncers: readonly Bouncer[];
  walls: readonly Wall[];
  beasts: readonly Dweller[];
  /** Stones for the child to stand friends on. */
  spots?: readonly Spot[];
  /** The dots show only how a throw begins; the last throw leaves its trail. */
  short?: boolean;
  /** The friend it brings, the only one who flies on it. */
  brings?: Friend;
  /** The clever one to throw here, where the child is to find out who it is. */
  best?: Flyer;
}

const THROWS = 3;
/** Where crates stand in several places, and where there is a castle of them. */
const MORE_THROWS = 4;
const MOST_THROWS = 5;
/** What blows over a track of the second time round that has no wind of its own. */
const LATER_WIND = 2;

/** A stand no throw reaches without a well-timed jump: an animal or a bouncer is the way up. */
export const HIGH = 4.8;

export const PAIR: Rows = [2, 1];
export const PYRAMID: Rows = [3, 2, 1];
export const TWO: Rows = [1, 1];
const KEEP: Rows = [3, 3, 2, 1];

export const stand = (x: number, z: number, radius: number, top: number, rows: Rows): Stand => ({
  x,
  z,
  radius,
  top,
  rows,
});
export const bouncer = (x: number, z: number, size: number): Bouncer => ({ x, z, size });
export const wall = (x: number, z: number, half: number, top: number): Wall => ({
  x,
  z,
  half,
  top,
});
export const beast = (kind: Beast, x: number, z: number): Dweller => ({ beast: kind, x, z });

type Laid = Partial<Omit<Track, 'id' | 'place' | 'stands'>> & Pick<Track, 'stands'>;

const LAID: Readonly<Record<Place, readonly Laid[]>> = {
  bog: [
    { stands: [stand(8.5, 0, 1.12, -0.1, PAIR)] },
    { stands: [stand(14, 1.4, 1.12, HIGH, PAIR)], beasts: [beast('frog', 6.4, 0)] },
    {
      throws: MORE_THROWS,
      stands: [stand(10, -2.5, 1.12, -0.1, PAIR), stand(10, 2.5, 1.12, -0.1, PAIR)],
      beasts: [beast('hedgehog', 5.6, 0)],
    },
    { stands: [stand(12.5, 0, 1.4, HIGH, PYRAMID)], bouncers: [bouncer(6.2, 0, 1.5)] },
    {
      gold: 2,
      throws: MOST_THROWS,
      stands: [stand(9, -3, 1.12, -0.1, PAIR), stand(14, 2.4, 1.12, HIGH, PAIR)],
      beasts: [beast('frog', 6.6, 1.2)],
    },
    {
      stands: [stand(12.8, 0, 1.4, 1.2, PYRAMID)],
      walls: [wall(9.6, 0, 4.2, 2.8)],
      beasts: [beast('moose', 5.8, 0)],
    },
    {
      throws: MORE_THROWS,
      stands: [
        stand(9.4, -2.7, 1, -0.1, TWO),
        stand(11.2, 0, 1.12, -0.1, PAIR),
        stand(9.4, 2.7, 1, -0.1, TWO),
      ],
      beasts: [beast('hedgehog', 5.4, 0)],
    },
    {
      gold: 2,
      throws: MOST_THROWS,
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
      throws: MOST_THROWS,
      stands: [
        stand(10.6, -2.5, 0.85, 0.1, TWO),
        stand(13.8, -3.3, 0.85, 0.1, TWO),
        stand(9.6, 2.8, 1.12, 0, PAIR),
      ],
      beasts: [beast('hare', 6.4, -1.5)],
    },
    {
      gold: 2,
      throws: MOST_THROWS,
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
      throws: MOST_THROWS,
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
      throws: MOST_THROWS,
      wind: -3,
      stands: [stand(8.8, -2.2, 1.12, -0.1, PAIR), stand(10.6, 2.2, 1.12, 0.2, PAIR)],
    },
    { stands: [stand(12.8, 0, 1.4, HIGH, PYRAMID)], bouncers: [bouncer(6.2, 0, 1.5)] },
    {
      gold: 2,
      throws: MOST_THROWS,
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
      throws: MOST_THROWS,
      stands: [stand(12.3, -3.1, 1.12, HIGH, PAIR), stand(12.3, 3.1, 1.12, HIGH, PAIR)],
      bouncers: [bouncer(6, -1.5, 1.2), bouncer(6, 1.5, 1.2)],
    },
    {
      gold: 2,
      throws: MOST_THROWS,
      stands: [stand(13, -2.2, 1.4, 0.6, PYRAMID), stand(12.4, 3.4, 1.12, HIGH, PAIR)],
      bouncers: [bouncer(6.2, 1.7, 1.2)],
      beasts: [beast('crane', 7, -1.2)],
    },
  ],
};

export const whole = (place: Place, id: string, laid: Laid): Track => ({
  id,
  place,
  throws: THROWS,
  gold: 1,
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

/** A round: one track in each place. Past the last level come those the learner has not played for longest. */
export function dealTracks(level: number, rested: Rested, rng: RngFunction): string[] {
  return PLACES.map((place) => {
    const tracks = BY_PLACE[place];
    return (tracks[level - 1] ?? restedFirst(tracks, ({ id }) => id, rested, rng)[0]!).id;
  });
}

/** The track of the first time round: one laid the other way round brings the same golden crate. */
export const firstOf = (id: string): string => id.replace(/-later$/, '');
/** The tracks of a place as they are shown to choose from. */
export const tracksIn = (place: Place): readonly Track[] =>
  BY_PLACE[place].filter(({ id }) => firstOf(id) === id);

/** All of them, in that order. */
export const SHOWN: readonly Track[] = PLACES.flatMap(tracksIn);
/** Those that can be played again, of the tracks cleared either way round. */
export const openOf = (cleared: readonly string[]): ReadonlySet<string> =>
  new Set(cleared.map(firstOf));

export const isGolden = ({ gold }: Track, throws: number): boolean => throws <= gold;
/** How many throws a golden crate allows, as a form of the texts. */
export const fewOf = ({ gold }: Track): 'one' | 'two' => (gold === 1 ? 'one' : 'two');

/** How many crates a track has. */
export const cratesOn = ({ stands }: Track): number =>
  stands.flatMap(({ rows }) => rows).reduce((sum, row) => sum + row, 0);

/** Where two play against each other, a field for each place. */
export const DUELS: Readonly<Record<Place, Track>> = {
  bog: whole('bog', 'bog-duel', {
    stands: [stand(9, -3, 1.12, 0, PAIR), stand(9, 3, 1.12, 0, PAIR), stand(14, 0, 1.9, 0.8, KEEP)],
    beasts: [beast('frog', 6.6, 0)],
  }),
  ice: whole('ice', 'ice-duel', {
    stands: [
      stand(9.6, -3, 1.12, 0, PAIR),
      stand(9.6, 3, 1.12, 0, PAIR),
      stand(13, 0, 1.8, 0.4, KEEP),
    ],
    beasts: [beast('hare', 6.6, 0)],
  }),
  beach: whole('beach', 'beach-duel', {
    stands: [
      stand(12, -2.9, 1.12, 0.2, PAIR),
      stand(12, 2.9, 1.12, 0.2, PAIR),
      stand(14, 0, 1.8, 0.4, KEEP),
    ],
    beasts: [beast('crane', 6.6, 0)],
  }),
};
