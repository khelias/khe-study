import { describe, expect, it } from 'vitest';
import { createRng } from '../../engine/rng';
import type { RoboTask } from '../../types/game';
import { generateRoboPath } from '../roboPath/generator';
import { nextKey, pressed, type Robo } from '../roboPath/useRobo';

const START = { cards: [], picked: null, counts: null } as unknown as Robo;

/** Presses the keys the hand shows until it shows play. */
function laid(task: RoboTask) {
  let robo = START;
  for (let taps = 0; taps < 40; taps++) {
    const key = nextKey(task, robo.cards);
    if (key === null || key === 'play') return { key, cards: robo.cards };
    robo = { ...robo, ...pressed(robo, key, task)! };
  }
  return { key: null, cards: robo.cards };
}

describe('the hand on Roborada’s cards', () => {
  it('lays the whole answer, step by step, and then shows play', () => {
    for (const level of [1, 3, 5, 7, 9, 12, 16, 20]) {
      for (let seed = 1; seed <= 8; seed++) {
        const [task] = generateRoboPath(level, createRng(seed)).tasks;
        if (task?.kind !== 'go') continue;
        expect(laid(task), `${level} ${seed}`).toEqual({ key: 'play', cards: task.answer });
      }
    }
  });

  it('shows nothing once the child has gone its own way', () => {
    const [task] = generateRoboPath(1, createRng(1)).tasks;
    const [first] = task!.answer;
    if (first?.kind !== 'go') throw new Error('no way');
    const other = { ...first, way: ((first.way + 1) % 4) as typeof first.way };
    expect(nextKey(task!, [other])).toBeNull();
    // Nor once a card counts more steps than there are to go.
    expect(nextKey(task!, [{ ...first, steps: first.steps + 1 }])).toBeNull();
  });
});
