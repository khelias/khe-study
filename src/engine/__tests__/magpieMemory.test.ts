import { describe, expect, it } from 'vitest';
import {
  countOf,
  freshDuel,
  isGone,
  isOver,
  isPair,
  isWon,
  layPairs,
  magpiePicks,
  pairsAt,
  partnerOf,
  seen,
  skillAt,
  swapAfter,
  swapped,
  taken,
  type Duel,
  type HiddenBoard,
  type HiddenFace,
  type Player,
} from '../magpieMemory';
import { createRng } from '../rng';
import type { RngFunction } from '../../types/game';
import { dealt } from './dealt';

const face = (text: string): Omit<HiddenFace, 'pair'> => ({ kind: 'text', text, name: text });
const lay = (pairs: number, rng: RngFunction) =>
  layPairs(
    Array.from({ length: pairs }, (_, i) => [face(`${i} + 1`), face(String(i + 1))] as const),
    rng,
  );
const deals = dealt((level, rng) => ({ board: lay(pairsAt(level), rng), rng }));
const take = (board: HiddenBoard, duel: Duel, heap: number, by: Player): Duel => ({
  ...duel,
  found: taken(board, duel, heap, by),
});

describe('pairs against the magpie', () => {
  it('lays two faces of every pair, each with one partner wherever the magpie swaps them', () => {
    deals(({ board, rng }, level) => {
      expect(board).toHaveLength(2 * pairsAt(level));
      let duel = { ...freshDuel(board), turns: skillAt(level).swapsEvery };
      for (let i = 0; i < 3; i++) {
        const [a, b] = swapAfter(board, duel, skillAt(level), rng)!;
        const before = duel.under;
        expect(a).not.toBe(b);
        duel = swapped(duel, a, b);
        expect([duel.under[a], duel.under[b]]).toEqual([before[b], before[a]]);
        expect(new Set(duel.under).size).toBe(board.length);
        board.forEach((_, heap) => {
          const partner = partnerOf(board, duel, heap);
          expect(isPair(board, duel, heap, partner)).toBe(true);
          expect(partnerOf(board, duel, partner)).toBe(heap);
        });
      }
    });
  });

  it('has the magpie look under two heaps that are there, and take a pair it knows', () => {
    deals(({ board, rng }, level) => {
      let duel = freshDuel(board);
      while (!isOver(board, duel)) {
        const [a, b] = magpiePicks(board, duel, rng);
        expect(a).not.toBe(b);
        expect([a, b].some((heap) => isGone(board, duel, heap))).toBe(false);
        const knows = (heap: number) => duel.knows.includes(duel.under[heap]!);
        const known = duel.under.some(
          (_, heap) =>
            !isGone(board, duel, heap) && knows(heap) && knows(partnerOf(board, duel, heap)),
        );
        if (known) expect(isPair(board, duel, a, b)).toBe(true);
        for (const heap of [a, b]) duel = seen(duel, heap, skillAt(level), rng);
        if (isPair(board, duel, a, b)) duel = take(board, duel, a, 'magpie');
      }
      expect(countOf(duel, 'magpie')).toBe(pairsAt(level));
    });
  });

  it('remembers more and swaps more often as the level rises, and never everything', () => {
    for (let level = 1; level < 20; level++) {
      const [now, next] = [skillAt(level), skillAt(level + 1)];
      expect(next.recalls).toBeGreaterThanOrEqual(now.recalls);
      expect(next.swapsEvery).toBeLessThanOrEqual(now.swapsEvery);
    }
    expect(skillAt(1).recalls).toBeLessThan(0.25);
    expect(skillAt(20).recalls).toBeLessThan(0.8);
  });

  it('swaps only after so many of its turns, and not among the last heaps', () => {
    const board = lay(6, createRng(1));
    const skill = { recalls: 0, swapsEvery: 2 };
    const at = (turns: number, found = 0) => {
      let duel: Duel = { ...freshDuel(board), turns };
      for (let pair = 0; pair < found; pair++) {
        duel = take(
          board,
          duel,
          board.findIndex((one) => one.pair === pair),
          'child',
        );
      }
      return swapAfter(board, duel, skill, createRng(2));
    };
    expect(at(1)).toBeNull();
    expect(at(2)).not.toBeNull();
    expect(at(2, 4)).not.toBeNull();
    expect(at(2, 5)).toBeNull();
  });

  it('is won with as many pairs as the magpie', () => {
    const board = lay(4, createRng(1));
    const heapOf = (pair: number) => board.findIndex((one) => one.pair === pair);
    const play = (...by: Player[]) =>
      by.reduce((duel, who, pair) => take(board, duel, heapOf(pair), who), freshDuel(board));
    expect(isWon(play('child', 'magpie', 'child', 'magpie'))).toBe(true);
    expect(isWon(play('child', 'magpie', 'magpie', 'magpie'))).toBe(false);
    expect(isOver(board, play('child', 'magpie', 'child'))).toBe(false);
    expect(isOver(board, play('child', 'magpie', 'child', 'child'))).toBe(true);
  });

  /** A child who remembers each face it sees with this chance, against the magpie of a level. */
  const winsOf = (level: number, memory: number): number => {
    const [skill, games] = [skillAt(level), 400];
    let wins = 0;
    for (let game = 1; game <= games; game++) {
      const rng = createRng(game);
      const board = lay(pairsAt(level), rng);
      let duel = freshDuel(board);
      let mine: readonly number[] = [];
      for (let who: Player = 'child'; !isOver(board, duel);) {
        const [a, b] = magpiePicks(board, who === 'child' ? { ...duel, knows: mine } : duel, rng);
        for (const heap of [a, b]) {
          duel = seen(duel, heap, skill, rng);
          mine = seen({ ...duel, knows: mine }, heap, { ...skill, recalls: memory }, rng).knows;
        }
        if (isPair(board, duel, a, b)) duel = take(board, duel, a, who);
        else who = who === 'child' ? 'magpie' : 'child';
      }
      if (isWon(duel)) wins++;
    }
    return wins / games;
  };

  it('lets a beginner win most boards at first, and needs a good memory at the top', () => {
    expect(winsOf(1, 0.4)).toBeGreaterThan(0.65);
    expect(winsOf(12, 0.4)).toBeLessThan(0.4);
    expect(winsOf(12, 0.9)).toBeGreaterThan(0.6);
  });
});
