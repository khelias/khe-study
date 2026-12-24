/**
 * Pairs under heaps of leaves, against a magpie. Whoever finds a pair goes on, and what the magpie
 * turns over the child sees too. It remembers more as the level rises, and at times it swaps two heaps
 * in sight. Pure and without words.
 */
import type { RngFunction } from '../types/game';
import { getRandom, shuffle } from './rng';
import { ROUND_LIVES } from './round';

export type Player = 'child' | 'magpie';

/** What lies under a heap: a picture, named by its emoji, or a word, a sum or a number on a board. */
export interface HiddenFace {
  /** The one it goes with has the same number. */
  pair: number;
  kind: 'picture' | 'text' | 'sum';
  text: string;
  /** As it is called out, for whoever cannot see it. */
  name: string;
  /** What two sums that go together make. */
  answer?: string;
}
/** A board: the face under each heap, row by row. */
export type HiddenBoard = readonly HiddenFace[];

/** What the learner's memory calls the pairs of a board: the sums, or the words. */
export const pairsIn = (board: readonly Pick<HiddenFace, 'kind' | 'name'>[]): string[] => {
  const sums = board.filter(({ kind }) => kind === 'sum');
  return [...new Set((sums.length > 0 ? sums : board).map(({ name }) => name))];
};

/** A lost board costs a life and the next one is laid, so a round needs no more than its lives. */
export const BOARDS = ROUND_LIVES;

/** How likely the magpie remembers what it saw, and after how many of its turns it swaps two heaps. */
export interface MagpieSkill {
  recalls: number;
  swapsEvery: number;
}

export const skillAt = (level: number): MagpieSkill => ({
  recalls: Math.min(0.75, 0.15 + 0.05 * level),
  swapsEvery: level <= 3 ? 4 : level <= 6 ? 3 : level <= 12 ? 2 : 1,
});

export const pairsAt = (level: number): number => (level <= 4 ? 6 : level <= 11 ? 8 : 10);

/** Lays the two faces of every pair where nobody knows. */
export const layPairs = (
  pairs: readonly (readonly [Omit<HiddenFace, 'pair'>, Omit<HiddenFace, 'pair'>])[],
  rng: RngFunction,
): HiddenBoard =>
  shuffle(
    pairs.flatMap((faces, pair) => faces.map((face) => ({ ...face, pair }))),
    rng,
  );

export interface Found {
  pair: number;
  by: Player;
}

/** Where a board stands: which face lies under each heap by now, what is found and what the magpie knows. */
export interface Duel {
  /** The face's number under each heap; the heaps' order changes when the magpie swaps two. */
  under: readonly number[];
  found: readonly Found[];
  knows: readonly number[];
  /** The magpie's turns so far. */
  turns: number;
}

export const freshDuel = (board: HiddenBoard): Duel => ({
  under: board.map((_, i) => i),
  found: [],
  knows: [],
  turns: 0,
});

export const faceAt = (board: HiddenBoard, { under }: Duel, heap: number): HiddenFace =>
  board[under[heap]!]!;

export const isGone = (board: HiddenBoard, duel: Duel, heap: number): boolean =>
  duel.found.some(({ pair }) => pair === faceAt(board, duel, heap).pair);

export const isPair = (board: HiddenBoard, duel: Duel, a: number, b: number): boolean =>
  a !== b && faceAt(board, duel, a).pair === faceAt(board, duel, b).pair;

/** The pair under `heap` is found. */
export const taken = (board: HiddenBoard, duel: Duel, heap: number, by: Player): Found[] => [
  ...duel.found,
  { pair: faceAt(board, duel, heap).pair, by },
];

/** The heap whose face goes with the one under `heap`. */
export const partnerOf = (board: HiddenBoard, duel: Duel, heap: number): number =>
  duel.under.findIndex((_, other) => isPair(board, duel, heap, other));

const heapsLeft = (board: HiddenBoard, duel: Duel): number[] =>
  duel.under.map((_, heap) => heap).filter((heap) => !isGone(board, duel, heap));

/** The magpie saw what is under a heap; it may remember it. */
export const seen = (
  duel: Duel,
  heap: number,
  { recalls }: MagpieSkill,
  rng: RngFunction,
): Duel => {
  const face = duel.under[heap]!;
  return rng() < recalls && !duel.knows.includes(face)
    ? { ...duel, knows: [...duel.knows, face] }
    : duel;
};

/** The two heaps the magpie turns over: a pair it knows, else one it has not seen and its partner if known. */
export function magpiePicks(board: HiddenBoard, duel: Duel, rng: RngFunction): [number, number] {
  const left = heapsLeft(board, duel);
  const knows = (heap: number) => duel.knows.includes(duel.under[heap]!);
  const first =
    left.find((heap) => knows(heap) && knows(partnerOf(board, duel, heap))) ??
    getRandom(
      left.filter((heap) => !knows(heap)),
      rng,
    ) ??
    left[0]!;
  const partner = partnerOf(board, duel, first);
  if (knows(partner)) return [first, partner];
  const others = left.filter((heap) => heap !== first);
  return [
    first,
    getRandom(
      others.filter((heap) => !knows(heap)),
      rng,
    ) ?? others[0]!,
  ];
}

/** Two heaps to swap after the magpie's turn, or null when it is not in the mood. */
export function swapAfter(
  board: HiddenBoard,
  duel: Duel,
  { swapsEvery }: MagpieSkill,
  rng: RngFunction,
): [number, number] | null {
  const left = heapsLeft(board, duel);
  if (duel.turns % swapsEvery !== 0 || left.length < 4) return null;
  const [a, b] = shuffle(left, rng);
  return [a!, b!];
}

export const swapped = (duel: Duel, a: number, b: number): Duel => ({
  ...duel,
  under: duel.under.map((face, heap) => duel.under[heap === a ? b : heap === b ? a : heap] ?? face),
});

export const countOf = ({ found }: Duel, by: Player): number =>
  found.filter((one) => one.by === by).length;

export const isOver = (board: HiddenBoard, { found }: Duel): boolean =>
  found.length * 2 === board.length;

/** As many as the magpie is enough. */
export const isWon = (duel: Duel): boolean => countOf(duel, 'child') >= countOf(duel, 'magpie');
