import { describe, expect, it } from 'vitest';
import type { SkillMastery } from '../types';
import { weakestSums } from '../weakSums';

const skill = (skillId: string, facts: Record<string, [number, number]>): SkillMastery => ({
  skillId,
  level: 1,
  rollingStats: { attempts: 0, correct: 0, avgResponseMs: 0 },
  factsKnown: Object.fromEntries(
    Object.entries(facts).map(([key, [correct, attempts]]) => [
      key,
      { attempts, correct, avgResponseMs: 0, lastSeen: 0 },
    ]),
  ),
  lastPlayedAt: 0,
});

describe('weakestSums', () => {
  it('lists the sums most often wrong, the same one from two games together', () => {
    const skillMastery = {
      a: skill('a', { '7x8': [1, 4], '2x2': [9, 9], '3x4': [0, 1], '56÷8': [1, 2] }),
      b: skill('b', { '7×8': [0, 1], '8×7': [0, 2], '12−5': [1, 3] }),
    };
    expect(weakestSums({ skillMastery })).toEqual([
      { sum: '7 × 8', attempts: 7, correct: 1 },
      { sum: '12 − 5', attempts: 3, correct: 1 },
      { sum: '56 ÷ 8', attempts: 2, correct: 1 },
    ]);
  });

  it('leaves out what is no sum, and no more than asked for', () => {
    const skillMastery = {
      stars: skill('stars', { cassiopeia: [0, 5] }),
      sums: skill('sums', { '1+2': [0, 2], '1+3': [0, 3] }),
    };
    expect(weakestSums({ skillMastery }, 1)).toEqual([{ sum: '1 + 3', attempts: 3, correct: 0 }]);
    expect(weakestSums({ skillMastery: {} })).toEqual([]);
  });
});
