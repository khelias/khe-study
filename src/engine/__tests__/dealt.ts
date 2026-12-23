import { vi } from 'vitest';
import type { RngFunction } from '../../types/game';
import { createRng } from '../rng';

// Thousands of rounds take a busy computer longer than the usual five seconds.
vi.setConfig({ testTimeout: 30_000 });

const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);
const SEEDS = 200;

/** Checks 200 rounds of each level, dealt once for all the checks of a file. */
export function dealt<Round>(deal: (level: number, rng: RngFunction) => Round) {
  const rounds = new Map<number, Round[]>();
  return (check: (round: Round, level: number) => void, levels: readonly number[] = LEVELS) => {
    for (const level of levels) {
      if (!rounds.has(level)) {
        rounds.set(
          level,
          Array.from({ length: SEEDS }, (_, seed) => deal(level, createRng(seed + 1))),
        );
      }
      rounds.get(level)!.forEach((round) => check(round, level));
    }
  };
}
