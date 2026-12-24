import { describe, expect, it } from 'vitest';
import {
  MATH_GRID_NAVIGATION_PACK,
  roboRoundAt,
} from '../../curriculum/packs/math/grid_navigation';
import type { RoboTask } from '../../types/game';
import { helpOn, runCards, sameCard, solve } from '../roboRun';
import { createRng } from '../rng';
import { dealRoboTasks } from '../roboTasks';

const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);
const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1);
const roundAt = (level: number) => roboRoundAt(MATH_GRID_NAVIGATION_PACK.items, level);
const each = (check: (task: RoboTask, level: number, i: number) => void) => {
  for (const level of LEVELS)
    for (const seed of SEEDS)
      dealRoboTasks(roundAt(level), createRng(seed * 97 + level)).forEach((task, i) =>
        check(task, level, i),
      );
};

describe('the boards of every level', () => {
  it('are as wished, and their answers fit and lead home', () => {
    each((task, level, i) => {
      const wish = roundAt(level).wishes[i]!;
      expect(task.kind).toBe(wish.kind);
      expect(task.answer.length).toBeLessThanOrEqual(task.slots);
      expect(task.slots).toBeLessThanOrEqual(11);
      const { how, moves } = runCards(task, task.answer);
      expect(how).toBe(task.kind === 'where' ? 'short' : 'home');
      if (wish.laps) expect(task.laps).toBeGreaterThan(1);
      if (wish.ice) expect(moves.some(({ slides }) => slides)).toBe(true);
      if (wish.key && task.kind === 'go') expect(moves[moves.length - 1]!.to.key).toBe(true);
    });
  });

  it('ask for as many cards as are needed at least, and no way is shorter', () => {
    each((task) => {
      if (task.kind !== 'go' || task.laps > 1) return;
      expect(solve(task)).toHaveLength(task.answer.length);
    });
  });

  it('give cards to mend that do not work as they are', () => {
    each((task) => {
      if (task.kind !== 'mend') return;
      expect(runCards(task, task.cards).how).not.toBe('home');
      const wrong = task.cards.filter((card, i) => !sameCard(card, task.answer[i]));
      expect(wrong).toHaveLength(task.faults);
      // With two wrong, one put right is not enough.
      if (task.faults > 1)
        task.answer.forEach((card, at) => {
          const row = task.cards.map((one, i) => (i === at ? card : one));
          expect(runCards(task, row).how).not.toBe('home');
        });
    });
  });

  it('are solved by the hint alone, taken again and again', () => {
    each((task) => {
      if (task.kind === 'where') return;
      let { cards } = task;
      for (let i = 0; i < 12 && runCards(task, cards).how !== 'home'; i++)
        cards = helpOn(task, cards);
      expect(runCards(task, cards).how).toBe('home');
    });
  });
});
