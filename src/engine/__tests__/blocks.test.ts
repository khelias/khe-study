import { describe, expect, it } from 'vitest';
import {
  BLOCK_ROUNDS,
  blockRoundAt,
  GEOMETRY_FIGURES_PACK,
} from '../../curriculum/packs/geometry/figures';
import type { BlockTask } from '../../types/game';
import { dealBlocks, helpWith, laidOf, wholeOf } from '../blockTasks';
import {
  clash,
  coverOf,
  fits,
  makes,
  mirrored,
  onItsSide,
  SHAPES,
  type Laid,
  type Turn,
} from '../blocks';
import { nothingMet } from '../rested';
import { createRng } from '../rng';

const at = (shape: Laid['shape'], x: number, y: number, turn: Turn = 0): Laid => ({
  shape,
  x,
  y,
  turn,
});
const TURNS: readonly Turn[] = [0, 1, 2, 3];

describe('blocks', () => {
  it('fill a square from two halves, or a large one from what is as large', () => {
    expect(makes([at('corner', 0, 0), at('corner', 0, 0, 2)], [at('square', 0, 0)])).toBe(true);
    expect(makes([at('corner', 0, 0), at('corner', 0, 0, 1)], [at('square', 0, 0)])).toBe(false);
    expect(makes([at('wedge', 0, 0, 1), at('wedge', 0, 0, 3)], [at('block', 0, 0)])).toBe(true);
    expect(makes([at('wedge', 0, 0), at('wedge', 2, 0, 3)], [at('gable', 0, 0)])).toBe(false);
    expect(makes([at('wedge', 0, 0, 3), at('wedge', 2, 0)], [at('gable', 0, 0)])).toBe(true);
    expect(makes([at('dome', 0, 0), at('dome', 0, 1, 2)], [at('disc', 0, 0)])).toBe(true);
  });

  it('do not lie over each other, nor beside a round one in its cell', () => {
    expect(clash(at('corner', 0, 0), at('corner', 0, 0, 2))).toBe(false);
    expect(clash(at('corner', 0, 0), at('corner', 0, 0, 1))).toBe(true);
    expect(clash(at('slice', 0, 0), at('corner', 0, 0, 2))).toBe(true);
    expect(clash(at('bar', 0, 0), at('square', 2, 0))).toBe(false);
  });

  it('stay on the grid and in the shadow', () => {
    const grid = { width: 3, height: 1 };
    expect(fits(at('bar', 1, 0), [], grid)).toBe(true);
    expect(fits(at('bar', 2, 0), [], grid)).toBe(false);
    expect(fits(at('bar', 1, 0, 1), [], grid)).toBe(false);
    expect(fits(at('bar', 1, 0), [], grid, new Set(coverOf(at('square', 1, 0))))).toBe(false);
  });

  it('are themselves again after four turns or two mirrors', () => {
    for (const shape of SHAPES)
      for (const turn of TURNS) {
        const block = at(shape, 1, 2, turn);
        const twice = mirrored(mirrored(block, 9), 9);
        expect(makes([twice], [block]), `${shape} ${turn}`).toBe(true);
        let round = block;
        for (let i = 0; i < 4; i++) round = onItsSide(round, 9);
        expect(makes([round], [block]), `${shape} ${turn}`).toBe(true);
      }
  });

  it('cover in the mirror what the mirror shows', () => {
    // A corner has its square corner lower left; in the mirror it is lower right.
    expect(mirrored(at('corner', 0, 0), 4)).toEqual(at('corner', 3, 0, 3));
    expect(mirrored(at('roof', 0, 0, 1), 4)).toEqual(at('roof', 3, 0, 3));
    expect(mirrored(at('quarter', 1, 0, 1), 4)).toEqual(at('quarter', 1, 0, 2));
  });
});

const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);
const each = (check: (task: BlockTask, level: number, i: number) => void) => {
  for (const level of LEVELS)
    for (let seed = 1; seed <= 12; seed++)
      dealBlocks(
        blockRoundAt(level),
        GEOMETRY_FIGURES_PACK.items,
        nothingMet(),
        createRng(seed * 31 + level),
      ).forEach((task, i) => check(task, level, i));
};

describe('the figures of every level', () => {
  it('are four different ones, as wished, with the blocks they need and the extra ones', () => {
    each((task, level, i) => {
      const round = blockRoundAt(level);
      expect(task.kind).toBe(round.wishes[i]!.kind);
      expect(task.tray).toHaveLength(task.target.length - task.given.length + round.extra);
      if (task.kind === 'mirror') expect(task.given).toHaveLength(task.target.length / 2);
      const figure = GEOMETRY_FIGURES_PACK.items.find(({ id }) => id === task.figure)!;
      // A mirror image that is the figure itself would be no task.
      if (task.look !== 'same')
        expect(makes(task.target, wholeOf(figure)), task.figure).toBe(false);
      const { kind } = task;
      if (kind === 'fill') expect(task.target.length).toBeGreaterThanOrEqual(round.blocks[0]);
      if (kind === 'fill') expect(task.target.length).toBeLessThanOrEqual(round.blocks[1]);
    });
    for (const { minLevel } of BLOCK_ROUNDS) {
      const tasks = dealBlocks(
        blockRoundAt(minLevel),
        GEOMETRY_FIGURES_PACK.items,
        nothingMet(),
        createRng(3),
      );
      expect(new Set(tasks.map(({ figure }) => figure.replace('-half', ''))).size).toBe(4);
    }
  });

  it('come together by the hint alone, also from a muddle', () => {
    each((task) => {
      let mine = task.tray.map((block, i) => ({
        ...block,
        // The first lies in the wrong place, if it can lie there.
        at:
          i === 0 && fits({ ...block, x: 0, y: 0 }, task.given, task.grid) ? { x: 0, y: 0 } : null,
      }));
      for (let i = 0; i < 12; i++) mine = helpWith(task, mine);
      expect(makes([...task.given, ...laidOf(mine)], task.target), task.figure).toBe(true);
    });
  });
});
