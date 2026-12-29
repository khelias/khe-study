/**
 * What can stand on a track of Lallipall, and the tracks two play on. `x` is ahead of the player
 * and `z` to the right, in metres; the water is at `WATER`.
 */
import type { Friend } from '../../engine/lallipall';

export type Place = 'bog' | 'ice' | 'beach';
export const PLACES: readonly Place[] = ['bog', 'ice', 'beach'];

export type Beast = 'frog' | 'hedgehog' | 'moose' | 'bear' | 'hare' | 'crane';

/** Crates in a row, from the bottom up. */
type Rows = readonly number[];
export interface Spot {
  x: number;
  z: number;
}
/** What comes out of a crate with a question mark: little balls, a frog or a spring. */
export type Surprise = 'balls' | 'frog' | 'spring';
/** A stump, a floe or a rock with crates on it; `top` is how high it stands. */
export interface Stand extends Spot {
  radius: number;
  top: number;
  rows: Rows;
  /** Which of its crates, counted from the lowest row up, has a surprise in it. */
  holds?: { crate: number; what: Surprise };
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
  /** Cleared with no more throws than this, it brings three stars. */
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
}

/** A stand no throw reaches without a well-timed jump: an animal or a bouncer is the way up. */
export const HIGH = 4.8;

export const PAIR: Rows = [2, 1];
export const PYRAMID: Rows = [3, 2, 1];
export const TWO: Rows = [1, 1];
export const KEEP: Rows = [3, 3, 2, 1];

export const stand = (x: number, z: number, radius: number, top: number, rows: Rows): Stand => ({
  x,
  z,
  radius,
  top,
  rows,
});
/** Crates one on the other, on a foot so narrow that what is knocked off is down. */
export const tower = (x: number, z: number, high: number, top = 0): Stand =>
  stand(x, z, 0.72, top, Array<number>(high).fill(1));
/** Two towers with room between them for him, but not for a giant. */
export const gate = (x: number, high: number): Stand[] => [
  tower(x, -1.45, high),
  tower(x, 1.45, high),
];
export const wall = (x: number, z: number, half: number, top: number): Wall => ({
  x,
  z,
  half,
  top,
});
export const beast = (kind: Beast, x: number, z: number): Dweller => ({ beast: kind, x, z });

type Laid = Partial<Omit<Track, 'id' | 'place' | 'stands'>> & Pick<Track, 'stands'>;

export const whole = (place: Place, id: string, laid: Laid): Track => ({
  id,
  place,
  gold: 1,
  wind: 0,
  bouncers: [],
  walls: [],
  beasts: [],
  ...laid,
});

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
