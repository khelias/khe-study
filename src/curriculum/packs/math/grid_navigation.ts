import type { RoboTask } from '../../../types/game';
import type { ContentPack } from '../../types';
import { MATH_GRID_NAVIGATION_SKILL } from '../../skills/math';

/** What one of Roborada's boards is to ask for. */
export interface RoboWish {
  kind: RoboTask['kind'];
  nuts?: number;
  key?: boolean;
  ice?: boolean;
  turns?: boolean;
  laps?: boolean;
  /** Cards laid wrong in one to mend. */
  faults?: number;
}
export interface RoboBoard {
  width: number;
  height: number;
  stones: number;
  /** How many cards the shortest way takes, at least and at most. */
  cards: readonly [number, number];
}
/** A round's five boards, from a level on. */
export interface RoboRoundItem {
  minLevel: number;
  board: RoboBoard;
  /** A card can count several steps. */
  numbers: boolean;
  /** Cards more than the shortest way needs. */
  spare: number;
  wishes: readonly RoboWish[];
}

const go = (more: Omit<RoboWish, 'kind'> = {}): RoboWish => ({ kind: 'go', ...more });
const mend = (more: Omit<RoboWish, 'kind'> = {}): RoboWish => ({ kind: 'mend', ...more });
const where = (more: Omit<RoboWish, 'kind'> = {}): RoboWish => ({ kind: 'where', ...more });

/** Without numbers on the cards a way takes a card a step, with them a card a straight stretch. */
const FIRST: RoboBoard = { width: 4, height: 4, stones: 2, cards: [2, 4] };
const SMALL: RoboBoard = { width: 4, height: 4, stones: 4, cards: [4, 7] };
const MIDDLE: RoboBoard = { width: 5, height: 5, stones: 6, cards: [2, 4] };
const LONG: RoboBoard = { width: 5, height: 6, stones: 8, cards: [3, 6] };
const LARGE: RoboBoard = { width: 6, height: 6, stones: 10, cards: [4, 7] };

const round = (
  minLevel: number,
  board: RoboBoard,
  wishes: readonly RoboWish[],
  { numbers = true, spare = 2 }: Partial<Pick<RoboRoundItem, 'numbers' | 'spare'>> = {},
): RoboRoundItem => ({ minLevel, board, wishes, numbers, spare });

/** What each brings that is new is in the locales' `news`. */
const ROUNDS: readonly RoboRoundItem[] = [
  round(1, FIRST, [go(), go(), go(), go(), go()], { numbers: false }),
  round(2, SMALL, [go(), go(), go(), go(), go()], { numbers: false }),
  round(3, SMALL, [go(), go({ nuts: 1 }), go(), go({ nuts: 1 }), go({ nuts: 2 })], {
    numbers: false,
  }),
  round(4, MIDDLE, [go(), go(), go({ nuts: 1 }), go(), go({ nuts: 2 })]),
  round(5, MIDDLE, [go(), mend(), go({ nuts: 1 }), mend(), go({ nuts: 2 })]),
  round(6, MIDDLE, [go({ nuts: 2 }), where(), mend(), go({ nuts: 2 }), where()]),
  round(8, LONG, [go({ key: true }), mend(), go({ nuts: 2 }), where(), go({ nuts: 1, key: true })]),
  round(
    9,
    LONG,
    [go({ key: true }), mend(), go({ nuts: 2 }), where(), go({ nuts: 1, key: true })],
    { spare: 0 },
  ),
  round(
    11,
    LONG,
    [
      go({ ice: true }),
      mend(),
      go({ key: true }),
      where({ ice: true }),
      go({ nuts: 1, ice: true }),
    ],
    { spare: 0 },
  ),
  round(
    13,
    LONG,
    [
      go({ turns: true }),
      go({ nuts: 2, ice: true }),
      mend(),
      where({ turns: true }),
      go({ turns: true }),
    ],
    { spare: 0 },
  ),
  round(
    15,
    LARGE,
    [
      go({ ice: true }),
      go({ laps: true }),
      mend({ turns: true }),
      where({ ice: true }),
      go({ laps: true }),
    ],
    { spare: 0 },
  ),
  round(
    17,
    LARGE,
    [
      mend({ faults: 2 }),
      go({ laps: true }),
      go({ turns: true, nuts: 1 }),
      where({ turns: true }),
      go({ nuts: 1, key: true, ice: true }),
    ],
    { spare: 0 },
  ),
  round(
    19,
    LARGE,
    [
      mend({ faults: 2, ice: true }),
      go({ laps: true }),
      go({ turns: true, key: true }),
      where({ turns: true, ice: true }),
      go({ nuts: 2, key: true, ice: true }),
    ],
    { spare: 0 },
  ),
];

export function roboRoundAt(items: readonly RoboRoundItem[], level: number): RoboRoundItem {
  const open = items.filter(({ minLevel }) => minLevel <= level);
  return open.reduce((best, one) => (one.minLevel > best.minLevel ? one : best), items[0]!);
}

export const MATH_GRID_NAVIGATION_PACK: ContentPack<RoboRoundItem> = {
  id: 'math.grid_navigation.core',
  skillId: MATH_GRID_NAVIGATION_SKILL.id,
  locale: 'et',
  version: '2.0.0',
  title: {
    et: 'Ruudustikul liikumine',
    en: 'Grid navigation',
  },
  items: ROUNDS,
};
