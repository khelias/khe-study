import { describe, expect, it } from 'vitest';
import { crawlOf } from '../snakePath';

describe('crawlOf', () => {
  const prev: Array<[number, number]> = [
    [3, 5],
    [3, 6],
    [3, 7],
  ];

  it('names the cell the tail left after one step', () => {
    const next: Array<[number, number]> = [
      [3, 4],
      [3, 5],
      [3, 6],
    ];
    expect(crawlOf(prev, next, 7, 10)).toEqual([3, 7]);
  });

  it('takes a step across an edge and a step that grew the snake', () => {
    const across: Array<[number, number]> = [
      [3, 0],
      [3, 1],
    ];
    expect(
      crawlOf(
        across,
        [
          [3, 9],
          [3, 0],
        ],
        7,
        10,
      ),
    ).toEqual([3, 1]);
    const grown: Array<[number, number]> = [
      [3, 4],
      [3, 5],
      [3, 6],
      [3, 6],
      [3, 6],
    ];
    expect(crawlOf(prev, grown, 7, 10)).toEqual([3, 7]);
  });

  it('is not a step when the snake starts again or the board is new', () => {
    expect(
      crawlOf(
        prev,
        [
          [3, 9],
          [3, 8],
          [3, 7],
        ],
        7,
        10,
      ),
    ).toBeNull();
    expect(
      crawlOf(
        prev,
        [
          [3, 4],
          [3, 5],
        ],
        7,
        10,
      ),
    ).toBeNull();
  });
});
