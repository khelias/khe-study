/** The whole ladder, twenty levels of three tracks, each with the way it is meant to be cleared. */
import { FRIENDS, type Friend } from '../../engine/lallipall';
import { friend } from './powerTracks';
import type { Dweller, Place, Spot, Stand, Surprise, Track, Wall } from './tracks';
import { beast, HIGH, PAIR, PYRAMID, stand, TWO, wall, whole } from './tracks';

/** One throw of the way it is meant: who stands on the stones, and what he is thrown at. */
export interface Step {
  put?: readonly (Friend | null)[];
  /** An animal or friend on the track, a stone, or a stand hit straight. */
  at: `b${number}` | `s${number}` | `d${number}`;
}
export interface Rung {
  level: number;
  track: Track;
  choice: readonly Friend[];
  way: readonly Step[];
}
interface Laid {
  stands: readonly Stand[];
  walls?: readonly Wall[];
  beasts?: readonly Dweller[];
  spots?: readonly Spot[];
  choice?: readonly Friend[];
  wind?: number;
  short?: boolean;
  way: readonly Step[];
}
const pole = (x: number, z: number, top: number) => stand(x, z, 0.62, top, [1]);
const heap = (x: number, z: number, top = 0) => stand(x, z, 1.12, top, PAIR);
const stack = (x: number, z: number, top = 0) => stand(x, z, 0.85, top, TWO);
const big = (x: number, z: number, top = 0) => stand(x, z, 1.4, top, PYRAMID);
/** How wide the foot of a castle is, by the crates it carries: so narrow that what is knocked off is down. */
const FEET = [0.72, 1, 1.25, 1.7];
/** A part of a castle, its rows from the bottom up. */
const keep = (x: number, z: number, top: number, ...rows: readonly number[]) =>
  stand(x, z, FEET[rows[0]! - 1]!, top, rows);
const tower = (x: number, z: number, high: number, top = 0) =>
  keep(x, z, top, ...Array.from({ length: high }, () => 1));
/** With a surprise in one of its crates, the first of the second row up unless said otherwise. */
const holding = (what: Surprise, one: Stand, crate = one.rows[0]!): Stand => ({
  ...one,
  holds: { crate, what },
});
const at = (x: number, z: number): Spot => ({ x, z });

const [N, O, L, K, M]: readonly Friend[] = ['nunnu', 'ossu', 'liisu', 'krastu', 'muki'] as const;
const three = (x: number, wide = 2.6, z = 0) => [
  stack(x, z - wide),
  stack(x + 0.6, z),
  stack(x, z + wide),
];
/** What was tried with two stones: a wall to the left, three stacks to the right. */
const RIGHT = [stack(15.11, -0.63, -0.1), stack(15.37, 2.03, -0.1), stack(14.43, 4.53, -0.1)];
const LEFT = { stand: heap(13.28, -4.11, 0.3), wall: wall(9.17, -2.84, 1.9, 5) };
const MIRROR = { stand: heap(13.28, 4.11, 0.3), wall: wall(9.17, 2.84, 1.9, 5) };
const STONES = [at(5.45, -1.68), at(5.65, 0.75)];

const LEVELS: readonly (readonly [Place, Laid])[][] = [
  // 1 the throw
  [
    ['bog', { stands: [stack(8.5, 0, -0.2)], way: [{ at: 'd0' }] }],
    ['ice', { stands: [stack(10.5, 1.9, -0.2)], way: [{ at: 'd0' }] }],
    [
      'beach',
      {
        stands: [tower(9, -1.5, 3, -0.2), tower(9, 1.5, 3, -0.2), tower(11.4, 0, 2, -0.1)],
        way: [{ at: 'd0' }, { at: 'd1' }, { at: 'd2' }],
      },
    ],
  ],
  // 2 the frog
  [
    [
      'bog',
      { stands: [heap(14, 1.4, HIGH)], beasts: [beast('frog', 6.4, 0)], way: [{ at: 'b0' }] },
    ],
    [
      'ice',
      { stands: [heap(13, -3.2, HIGH)], beasts: [beast('frog', 6.2, 1.4)], way: [{ at: 'b0' }] },
    ],
    [
      'beach',
      {
        stands: [tower(9, -2.8, 3), holding('balls', keep(14, 2.4, HIGH, 3, 2, 1))],
        beasts: [beast('frog', 6.6, 1.2)],
        way: [{ at: 'd0' }, { at: 'b0' }, { at: 'b0' }],
      },
    ],
  ],
  // 3 Nunnu
  [
    [
      'beach',
      {
        stands: [big(13.6, 0, 0.5)],
        walls: [wall(9.8, 0, 4.2, 5)],
        beasts: [friend(N, 5.6, 0)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'ice',
      {
        stands: [LEFT.stand, stack(10, 2.4)],
        walls: [LEFT.wall],
        beasts: [friend(N, 5.45, -1.68)],
        way: [{ at: 'd1' }, { at: 'b0' }],
      },
    ],
    [
      'bog',
      {
        stands: [keep(15.6, 0, 0.3, 3, 3, 2, 1), tower(18, 0, 3, 0.3)],
        walls: [wall(9.4, 0, 3.6, 3.9), wall(12.2, 0, 3.6, 3.6)],
        beasts: [friend(N, 5.6, 0)],
        way: [{ at: 'b0' }, { at: 'b0' }],
      },
    ],
  ],
  // 4 the hare
  [
    [
      'ice',
      {
        stands: [stack(10, 0, 0.1), stack(13, 0, 0.1)],
        beasts: [beast('hare', 6.2, 0)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'bog',
      {
        stands: [stack(10.6, -2.5, 0.1), stack(13.8, -3.3, 0.1), stack(9.6, 2.6)],
        beasts: [beast('hare', 6.4, -1.5)],
        way: [{ at: 'b0' }, { at: 'd2' }],
      },
    ],
    [
      'beach',
      {
        stands: [
          tower(9.6, 0, 3, 0.1),
          keep(12.2, 0, 0.1, 2, 2, 1),
          tower(14.8, 0, 3, 0.1),
          tower(9.6, -3, 3),
        ],
        beasts: [beast('hare', 6.2, 0)],
        way: [{ at: 'b0' }, { at: 'd3' }],
      },
    ],
  ],
  // 5 Ossu
  [
    ['ice', { stands: three(15), beasts: [friend(O, 5.6, 0)], way: [{ at: 'b0' }] }],
    [
      'bog',
      {
        stands: [tower(15, -2.2, 3), tower(15.8, 0, 3), tower(15, 2.2, 3)],
        beasts: [friend(O, 5.6, 0)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'beach',
      {
        stands: [
          tower(15.11, -0.63, 3),
          holding('balls', keep(15.37, 2.03, 0, 2, 2, 1)),
          tower(14.43, 4.53, 3),
          tower(9.6, -3, 3),
        ],
        beasts: [friend(O, 5.65, 0.75)],
        way: [{ at: 'd3' }, { at: 'b0' }],
      },
    ],
  ],
  // 6 the first stone
  [
    [
      'bog',
      { stands: three(15), spots: [at(5.6, 0)], choice: [N, O], way: [{ put: [O], at: 's0' }] },
    ],
    [
      'ice',
      {
        stands: [big(13.6, 0, 0.5)],
        walls: [wall(9.8, 0, 4.2, 5)],
        spots: [at(5.6, 0)],
        choice: [N, O],
        way: [{ put: [N], at: 's0' }],
      },
    ],
    [
      'beach',
      {
        stands: [
          tower(15, -2.6, 3),
          holding('frog', keep(15.6, 0, 0.3, 3, 3, 2, 1), 8),
          tower(15, 2.6, 3),
        ],
        walls: [wall(9.8, 0, 4.2, 4)],
        spots: [at(5.6, 0)],
        choice: [N, O],
        way: [
          { put: [N], at: 's0' },
          { put: [O], at: 's0' },
        ],
      },
    ],
  ],
  // 7 the moose
  [
    [
      'ice',
      {
        stands: [heap(12.8, 0, 1)],
        walls: [wall(9.6, 0, 3.1, 2.4)],
        beasts: [beast('moose', 5.8, 0)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'bog',
      {
        stands: [big(12.8, 0, 1.2)],
        walls: [wall(9.6, 0, 4.2, 2.8)],
        beasts: [beast('moose', 5.8, 0)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'beach',
      {
        stands: [holding('spring', keep(12.4, -2.9, 1, 3, 2, 1)), keep(13.28, 4.11, 0.3, 2, 2, 1)],
        walls: [wall(9.4, -3, 1.7, 2.4), MIRROR.wall],
        beasts: [beast('moose', 5.8, -1.5), friend(N, 5.45, 1.68)],
        way: [{ at: 'b0' }, { at: 'b1' }],
      },
    ],
  ],
  // 8 Liisu
  [
    [
      'bog',
      {
        stands: [pole(10, 0, 1.6), pole(12.6, 1.4, 1.5), pole(15.2, 1.4, 1.4)],
        beasts: [friend(L, 5.6, 0)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'ice',
      {
        stands: [stack(9.8, -2, 1.6), stack(12.4, -2.4, 1.5), stack(15, -1.2, 1.4)],
        walls: [wall(11, 1.6, 2.2, 5)],
        beasts: [friend(L, 5.6, 0)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'beach',
      {
        stands: [
          tower(10, 0, 3, 1.2),
          holding('frog', tower(12.6, 1.7, 3, 1.1)),
          keep(15.4, 1.9, 1, 2, 2, 1),
          tower(18, 0, 2, 0.9),
          tower(13, -3, 3, 1.1),
        ],
        spots: [at(5.6, 0)],
        choice: [N, O, L],
        way: [
          { put: [L], at: 's0' },
          { put: [L], at: 's0' },
        ],
      },
    ],
  ],
  // 9 the hedgehog
  [
    [
      'bog',
      {
        stands: [pole(9.6, -2.6, 0.3), pole(9.6, 2.6, 0.3)],
        beasts: [beast('hedgehog', 5.2, 0)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'ice',
      {
        stands: [stack(9.9, 0.3, 0.1), stack(11.9, 3.6, 0.1), stack(8.4, 5.3, 0.1)],
        beasts: [beast('hedgehog', 5, 1.55)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'beach',
      {
        stands: [
          tower(9.6, -3.9, 3, 0.1),
          holding('frog', tower(10.6, 0.2, 3, 0.1)),
          keep(13.28, 4.6, 0.3, 3, 2, 1),
        ],
        walls: [wall(9.17, 3.3, 1.7, 5)],
        beasts: [beast('hedgehog', 5.2, -1.4)],
        spots: [at(5.45, 1.95)],
        choice: [N, O, L],
        way: [{ at: 'b0' }, { put: [N], at: 's0' }],
      },
    ],
  ],
  // 10 two stones
  [
    [
      'beach',
      {
        stands: [LEFT.stand, ...RIGHT],
        walls: [LEFT.wall],
        spots: STONES,
        choice: [N, O, L],
        way: [
          { put: [N, O], at: 's0' },
          { put: [N, O], at: 's1' },
        ],
      },
    ],
    [
      'bog',
      {
        stands: [MIRROR.stand, pole(9.8, -2.6, 1.6), pole(12.4, -3.4, 1.5), pole(15, -2.2, 1.4)],
        walls: [MIRROR.wall],
        spots: [at(5.6, -1.2), at(5.45, 1.68)],
        choice: [N, O, L],
        way: [
          { put: [L, N], at: 's0' },
          { put: [L, N], at: 's1' },
        ],
      },
    ],
    [
      'ice',
      {
        stands: [
          keep(13.28, -4.11, 0.3, 2, 2, 1),
          holding('spring', keep(14.8, 1.9, 0.3, 4, 3, 2, 1), 9),
        ],
        walls: [LEFT.wall, wall(11, 1.6, 2, 3.8)],
        spots: STONES,
        choice: [N, O, L],
        way: [
          { put: [N, null], at: 's0' },
          { put: [null, N], at: 's1' },
          { put: [null, O], at: 's1' },
        ],
      },
    ],
  ],
  // 11 the wind, and only the beginning of the way is seen
  [
    ['beach', { stands: [stack(9, 0)], wind: -3, short: true, way: [{ at: 'd0' }] }],
    [
      'ice',
      {
        stands: [stack(9.4, -2.4, 0.1), stack(10.6, 2.2, 0.1)],
        wind: 3,
        short: true,
        way: [{ at: 'd0' }, { at: 'd1' }],
      },
    ],
    [
      'bog',
      {
        stands: [tower(9, -2.8, 3), holding('balls', keep(14, 2.4, HIGH, 3, 2, 1))],
        beasts: [beast('frog', 6.6, 1.2)],
        wind: 2.5,
        short: true,
        way: [{ at: 'd0' }, { at: 'b0' }, { at: 'b0' }],
      },
    ],
  ],
  // 12 Krästu
  [
    [
      'bog',
      {
        stands: [stack(9.4, 0, 2.3), stack(12, 0, 1.9)],
        beasts: [friend(K, 5.6, 0)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'beach',
      {
        stands: [
          heap(9.4, 0, 2.1),
          pole(16.4, -1.1, 0.6),
          pole(17.6, 0, 0.6),
          pole(16.4, 1.1, 0.6),
        ],
        beasts: [friend(K, 5.6, 0)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'ice',
      {
        stands: [
          holding('frog', keep(9.4, 0, 2.1, 2, 2)),
          tower(15.6, -1.6, 3, 0.4),
          tower(16.8, 0, 3, 0.4),
          tower(15.6, 1.6, 3, 0.4),
        ],
        spots: [at(5.6, 0)],
        choice: [N, O, L, K],
        way: [
          { put: [K], at: 's0' },
          { put: [O], at: 's0' },
        ],
      },
    ],
  ],
  // 13 the crane
  [
    [
      'beach',
      { stands: [heap(12.2, -2.6, 0.2)], beasts: [beast('crane', 6.6, 0.4)], way: [{ at: 'b0' }] },
    ],
    [
      'bog',
      {
        stands: [keep(12, -2.8, 0.2, 2, 2, 1), keep(12, 2.8, 0.2, 2, 2, 1)],
        beasts: [beast('crane', 6.6, 0)],
        way: [{ at: 'b0' }, { at: 'b0' }],
      },
    ],
    [
      'ice',
      {
        stands: [
          keep(12.6, -3.4, 0.4, 2, 2, 1),
          holding('spring', tower(9.85, 1.6, 3, 1.2)),
          tower(12.3, 3.2, 3, 1.1),
        ],
        beasts: [beast('crane', 6.2, -3)],
        spots: [at(5.6, 0.9)],
        choice: [N, O, L, K],
        short: true,
        way: [{ at: 'b0' }, { put: [L], at: 's0' }],
      },
    ],
  ],
  // 14 two in one flight: an animal, then a friend
  [
    [
      'ice',
      {
        stands: [heap(18.4, 0, 0.3)],
        walls: [wall(8.2, 0, 3, 2.4), wall(15, 0, 3.4, 4.6)],
        beasts: [beast('moose', 4.9, 0), friend(N, 11.9, 0)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'beach',
      {
        stands: three(18, 2.6),
        beasts: [beast('hare', 4.9, 0), friend(O, 8.6, 0)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'bog',
      {
        stands: [
          holding('frog', tower(16.2, 0, 3, 1.2)),
          tower(18.6, 1.3, 3, 1.1),
          tower(21, 1.3, 3, 1),
          tower(17.4, -3, 3, 1.1),
        ],
        walls: [wall(8.2, 0, 3, 2.4)],
        beasts: [beast('moose', 4.9, 0)],
        spots: [at(11.9, 0)],
        choice: [N, O, L, K],
        way: [
          { put: [L], at: 'b0' },
          { put: [L], at: 'b0' },
        ],
      },
    ],
  ],
  // 15 Muki
  [
    [
      'beach',
      {
        stands: [tower(12, 0, 3, HIGH)],
        beasts: [friend(M, 5.6, 0)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'bog',
      {
        stands: [keep(13, -4, HIGH, 2, 2, 1), keep(13, 3.4, HIGH, 2, 2, 1)],
        beasts: [friend(M, 5.6, 0)],
        way: [{ at: 'b0' }, { at: 'b0' }],
      },
    ],
    [
      'ice',
      {
        stands: [holding('spring', keep(13, 4, HIGH, 2, 2, 1)), keep(13.28, -4.11, 0.3, 3, 2, 1)],
        walls: [LEFT.wall],
        spots: [at(5.45, -1.68)],
        choice: FRIENDS,
        way: [
          { put: [N], at: 's0' },
          { put: [M], at: 's0' },
        ],
      },
    ],
  ],
  // 16 one stone, five friends
  [
    [
      'beach',
      {
        stands: three(15),
        spots: [at(5.6, 0)],
        choice: FRIENDS,
        short: true,
        way: [{ put: [O], at: 's0' }],
      },
    ],
    [
      'bog',
      {
        stands: [...three(15), pole(13, -4.8, HIGH)],
        spots: [at(5.6, 0)],
        choice: FRIENDS,
        short: true,
        way: [
          { put: [M], at: 's0' },
          { put: [O], at: 's0' },
        ],
      },
    ],
    [
      'ice',
      {
        stands: [holding('balls', keep(14.6, 0, 0, 4, 3, 2, 1), 9), keep(12, 4.4, HIGH, 2, 1)],
        walls: [wall(9.8, 0, 3.4, 4.4)],
        spots: [at(5.6, 0)],
        choice: FRIENDS,
        way: [
          { put: [N], at: 's0' },
          { put: [M], at: 's0' },
          { put: [O], at: 's0' },
        ],
      },
    ],
  ],
  // 17 the bear
  [
    [
      'beach',
      {
        stands: [heap(10.4, 0, 0.7)],
        walls: [wall(7.4, 0, 3, 1.5)],
        beasts: [beast('bear', 14.6, 0)],
        way: [{ at: 'b0' }],
      },
    ],
    [
      'ice',
      {
        stands: [stack(10.4, -1.2, 0.4), stack(8.6, 2.6)],
        walls: [wall(7.6, -1.6, 1.9, 1.7)],
        beasts: [beast('bear', 14.4, -1.7)],
        way: [{ at: 'd1' }, { at: 'b0' }],
      },
    ],
    [
      'bog',
      {
        stands: [holding('frog', keep(10.4, -2.4, 0.4, 2, 2, 1)), keep(13.28, 4.11, 0.3, 2, 2, 1)],
        walls: [wall(7.6, -1.9, 1.7, 1.7), MIRROR.wall],
        beasts: [beast('bear', 14.4, -3.4)],
        spots: [at(5.45, 1.68)],
        choice: FRIENDS,
        short: true,
        way: [{ at: 'b0' }, { put: [N], at: 's0' }, { put: [N], at: 's0' }],
      },
    ],
  ],
  // 18 two in one flight, and the friend is to be found
  [
    [
      'beach',
      {
        stands: [heap(18.4, 0, 0.3)],
        walls: [wall(8.2, 0, 3, 2.4), wall(15, 0, 3.4, 4.6)],
        beasts: [beast('moose', 4.9, 0)],
        spots: [at(11.9, 0)],
        choice: FRIENDS,
        short: true,
        way: [{ put: [N], at: 'b0' }],
      },
    ],
    [
      'ice',
      {
        stands: [stack(17.4, 0, 0.1), stack(19.8, 0, 0.1)],
        walls: [wall(9.4, 0, 3.6, 4.6)],
        beasts: [beast('hare', 14.2, 0)],
        spots: [at(5.6, 0)],
        choice: FRIENDS,
        way: [{ put: [N], at: 's0' }],
      },
    ],
    [
      'bog',
      {
        stands: [
          tower(18, -2.6, 3),
          holding('spring', keep(18.6, 0, 0, 3, 2, 1)),
          tower(18, 2.6, 3),
          tower(8.4, -3.6, 3),
        ],
        beasts: [beast('hare', 4.9, 0)],
        spots: [at(8.6, 0)],
        choice: FRIENDS,
        way: [{ at: 'd3' }, { put: [O], at: 'b0' }],
      },
    ],
  ],
  // 19 two stones, more to it
  [
    [
      'beach',
      {
        stands: [LEFT.stand, heap(9.4, 2.4, 2.3), pole(16.2, 3.4, 0.6), pole(16, 4.9, 0.6)],
        walls: [LEFT.wall],
        spots: [at(5.45, -1.68), at(5.5, 1.3)],
        choice: FRIENDS,
        short: true,
        way: [
          { put: [N, K], at: 's0' },
          { put: [N, K], at: 's1' },
        ],
      },
    ],
    [
      'ice',
      {
        stands: [pole(13, -4, HIGH), ...RIGHT],
        walls: [wall(11, 1.6, 2.4, 5)],
        spots: STONES,
        choice: FRIENDS,
        short: true,
        way: [
          { put: [M, N], at: 's0' },
          { put: [M, N], at: 's1' },
          { put: [M, O], at: 's1' },
        ],
      },
    ],
    [
      'bog',
      {
        stands: [
          keep(9.4, 2.4, 2.3, 2, 1),
          holding('balls', tower(16.2, 3.4, 3, 0.4)),
          tower(16, 4.7, 2, 0.4),
          tower(9.8, -2.6, 3, 1.2),
          holding('frog', tower(12.4, -3.4, 3, 1.1)),
          tower(15, -2.2, 3, 1),
        ],
        spots: [at(5.6, -1.2), at(5.5, 1.3)],
        choice: FRIENDS,
        way: [
          { put: [L, K], at: 's0' },
          { put: [L, K], at: 's1' },
          { put: [L, K], at: 's0' },
        ],
      },
    ],
  ],
  // 20 the castles
  [
    [
      'bog',
      {
        stands: [pole(13.5, 0, HIGH), LEFT.stand, MIRROR.stand],
        walls: [LEFT.wall, MIRROR.wall],
        spots: [at(5.45, -1.68), at(5.45, 1.68)],
        choice: FRIENDS,
        short: true,
        way: [
          { put: [N, null], at: 's0' },
          { put: [M, N], at: 's1' },
          { put: [M, N], at: 's0' },
        ],
      },
    ],
    [
      'ice',
      {
        stands: [heap(18.4, 0, 0.3), stack(9.2, -3.6), pole(10, 3, 1.6), pole(12.6, 4, 1.5)],
        walls: [wall(8.4, 0, 2, 2.4), wall(15, 0, 3, 4.6)],
        beasts: [beast('moose', 4.9, 0)],
        spots: [at(11.9, 0), at(5.2, 2.3)],
        choice: FRIENDS,
        way: [{ at: 'd1' }, { put: [N, L], at: 'b0' }, { put: [N, L], at: 's1' }],
      },
    ],
    [
      'beach',
      {
        stands: [
          holding('balls', keep(18.4, 0, 0.3, 3, 3, 2, 1), 4),
          tower(9.6, -4, 3, 1.2),
          holding('frog', tower(12.2, -4.9, 3, 1.1)),
          tower(14.8, -4.6, 3, 1),
          keep(12.4, 4.4, HIGH, 2, 1),
        ],
        walls: [wall(8.2, 0, 1.7, 2.4), wall(15, 0, 2.6, 4.6)],
        beasts: [beast('moose', 4.9, 0)],
        spots: [at(11.9, 0), at(5.1, -2.2), at(5.1, 2.2)],
        choice: FRIENDS,
        way: [
          { put: [N, L, M], at: 'b0' },
          { put: [N, L, M], at: 's1' },
          { put: [N, L, M], at: 's2' },
        ],
      },
    ],
  ],
];

export const LADDER: readonly Rung[] = LEVELS.flatMap((tracks, level) =>
  tracks.map(([place, { way, choice = [], ...laid }], i) => ({
    level: level + 1,
    choice,
    way,
    track: whole(place, `l${level + 1}-${i + 1}`, { ...laid, gold: way.length }),
  })),
);
