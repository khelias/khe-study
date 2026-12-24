import { describe, expect, it } from 'vitest';
import { blockRoundAt, GEOMETRY_FIGURES_PACK } from '../../../curriculum/packs/geometry/figures';
import { drawingOf } from '../../../engine/blocks';
import { dealBlocks } from '../../../engine/blockTasks';
import { nothingMet } from '../../../engine/rested';
import { createRng } from '../../../engine/rng';
import { FINGER, layBlocks } from '../layout';

const SIZES = [
  [320, 508],
  [390, 604],
  [390, 784],
  [667, 315],
  [844, 330],
  [1024, 708],
] as const;

describe('where the blocks lie', () => {
  it('is apart for a finger and large enough to tell them apart, on every screen', () => {
    const least = new Map<string, number>();
    for (const level of [1, 5, 9, 11, 15, 17, 19])
      for (let seed = 1; seed <= 25; seed++)
        for (const task of dealBlocks(
          blockRoundAt(level),
          GEOMETRY_FIGURES_PACK.items,
          nothingMet(),
          createRng(seed),
        ))
          for (const [width, height] of SIZES) {
            const { places, small, cell, tray } = layBlocks(
              { left: 0, top: 60, width, height },
              task,
            );
            const where = `${width}x${height}, level ${level}, ${task.kind} ${task.figure}`;
            const boxes = task.tray.map((block, i) => {
              const { width: w, height: h } = drawingOf(block);
              return {
                ...places[i]!,
                w: Math.max(FINGER, w * cell * small),
                h: Math.max(FINGER, h * cell * small),
              };
            });
            boxes.forEach((a, i) => {
              expect(a.y - a.h / 2, where).toBeGreaterThanOrEqual(tray.top - 1);
              expect(a.y + a.h / 2, where).toBeLessThanOrEqual(tray.top + tray.height + 1);
              for (const b of boxes.slice(i + 1)) {
                const over =
                  Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 0.5 &&
                  Math.abs(a.y - b.y) < (a.h + b.h) / 2 - 0.5;
                expect(over, where).toBe(false);
              }
            });
            const size = `${width}x${height}`;
            least.set(size, Math.min(least.get(size) ?? 99, cell * small));
          }
    for (const [size, cell] of least) expect(cell, size).toBeGreaterThan(14);
  });
});
