import { describe, expect, it } from 'vitest';
import { centreline, drawSnake, unwrapCells, wrapOffsets } from '../snakePath';

describe('unwrapCells', () => {
  it('keeps a snake inside the board as it is', () => {
    expect(
      unwrapCells(
        [
          [2, 3],
          [2, 4],
          [2, 5],
        ],
        7,
        10,
      ),
    ).toEqual([
      [2, 3],
      [2, 4],
      [2, 5],
    ]);
  });

  it('runs a snake that crossed an edge on past it', () => {
    expect(
      unwrapCells(
        [
          [0, 4],
          [6, 4],
          [5, 4],
        ],
        7,
        10,
      ),
    ).toEqual([
      [0, 4],
      [-1, 4],
      [-2, 4],
    ]);
    expect(
      unwrapCells(
        [
          [3, 9],
          [3, 0],
        ],
        7,
        10,
      ),
    ).toEqual([
      [3, 9],
      [3, 10],
    ]);
  });
});

describe('centreline', () => {
  it('measures a straight snake in cells', () => {
    const line = centreline([
      [1, 1],
      [1, 2],
      [1, 3],
    ]);
    expect(line.length).toBeCloseTo(2, 6);
    expect(line.at[0]).toBe(0);
    expect(line.at[1]).toBeCloseTo(1, 6);
    expect(line.at[2]).toBeCloseTo(2, 6);
    expect(line.samples[0]).toMatchObject({ x: 1.5, y: 1.5 });
  });

  it('makes a turn shorter than the cells it crosses and puts its point at the arc middle', () => {
    const line = centreline([
      [1, 1],
      [1, 2],
      [2, 2],
    ]);
    const saving = 1 - Math.PI / 4;
    expect(line.length).toBeCloseTo(2 - saving, 2);
    expect(line.at[1]).toBeCloseTo(1 - saving / 2, 2);
    expect(line.at[2]).toBeCloseTo(line.length, 6);
    const end = line.samples[line.samples.length - 1];
    expect(end?.x).toBeCloseTo(2.5, 6);
    expect(end?.y).toBeCloseTo(2.5, 6);
  });

  it('leaves out a cell that repeats its neighbour', () => {
    const line = centreline([
      [1, 1],
      [1, 2],
      [1, 2],
      [1, 2],
    ]);
    expect(line.length).toBeCloseTo(1, 6);
    expect(line.at).toHaveLength(2);
  });
});

describe('drawSnake', () => {
  const straight = centreline([
    [1, 1],
    [1, 2],
    [1, 3],
    [1, 4],
  ]);

  it('puts the head on the start of the window, facing away from the body', () => {
    const { head } = drawSnake(straight.samples, 0, straight.length);
    expect(head.x).toBeCloseTo(1.5, 6);
    expect(head.y).toBeCloseTo(1.5, 6);
    expect(head.angle).toBeCloseTo(-90, 6);
  });

  it('slides the head along the line with the window', () => {
    const { head } = drawSnake(straight.samples, 1.5, straight.length);
    expect(head.y).toBeCloseTo(3, 6);
  });

  it('draws a closed body, thicker at the neck than at the tail', () => {
    const { outline } = drawSnake(straight.samples, 0, straight.length);
    expect(outline.startsWith('M ')).toBe(true);
    expect(outline.endsWith('Z')).toBe(true);
    const xs = [...outline.matchAll(/(-?\d+\.\d+) (-?\d+\.\d+)/g)].map((m) => Number(m[1]));
    const widthNearHead = Math.abs((xs[2] ?? 0) - (xs[xs.length - 3] ?? 0));
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.5);
    expect(widthNearHead).toBeGreaterThan(0.1);
  });

  it('draws a diamond pattern down a long body and none on a short one', () => {
    expect(drawSnake(straight.samples, 0, straight.length).spots).toContain('Z');
    expect(drawSnake(straight.samples, 0, 0.5).spots).toBe('');
  });
});

describe('wrapOffsets', () => {
  it('draws one copy for a snake well inside the board', () => {
    expect(
      wrapOffsets(
        [
          [3, 4],
          [3, 5],
        ],
        7,
        10,
      ),
    ).toEqual([[0, 0]]);
  });

  it('adds the copy on the other side for a snake past an edge', () => {
    const offsets = wrapOffsets(
      [
        [0, 4],
        [-1, 4],
        [-2, 4],
      ],
      7,
      10,
    );
    expect(offsets).toContainEqual([0, 0]);
    expect(offsets).toContainEqual([7, 0]);
    expect(offsets).not.toContainEqual([-7, 0]);
  });
});
