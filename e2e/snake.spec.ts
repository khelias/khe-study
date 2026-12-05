import { directionVectors, getSnakeStepMs } from '../src/engine/mathSnake';
import { expect, seedForPlay, test, type Page } from './fixtures';

/**
 * Liitmisuss on a phone. The page clock is installed before the page loads, so
 * the snake crawls only as far as the test lets time run, and the board is read
 * from the view's development-only `data-qa-*` markers.
 */
test.use({ viewport: { width: 390, height: 844 } });

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type Cell = [number, number];

const KEYS: Record<Direction, string> = {
  UP: 'ArrowUp',
  DOWN: 'ArrowDown',
  LEFT: 'ArrowLeft',
  RIGHT: 'ArrowRight',
};
const STEP_MS = getSnakeStepMs(1);
const FRAME_MS = 16;
const START = new Date('2026-01-01T10:00:00Z');
const URL = '/study/games/addition-snake?seed=3';

interface Board {
  cols: number;
  rows: number;
  /** Head first. */
  snake: Cell[];
  apples: Array<{ cell: Cell; value: number; marked: boolean }>;
  waiting: boolean;
  sum: string;
}

const parseCell = (text: string): Cell => {
  const [x, y] = text.split(',').map(Number);
  return [x ?? 0, y ?? 0];
};

async function readBoard(page: Page): Promise<Board> {
  const raw = await page.evaluate(() => {
    const attr = (el: Element, name: string) => el.getAttribute(name) ?? '';
    return {
      board: attr(document.querySelector('[data-qa-board]') ?? document.body, 'data-qa-board'),
      waiting: attr(
        document.querySelector('[data-qa-waiting]') ?? document.body,
        'data-qa-waiting',
      ),
      sum: document.querySelector('[data-testid="snake-sum"]')?.textContent ?? '',
      segs: [...document.querySelectorAll('[data-qa-seg]')].map((el) => attr(el, 'data-qa-seg')),
      apples: [...document.querySelectorAll('[data-qa-apple]')].map((el) => ({
        cell: attr(el, 'data-qa-apple'),
        value: attr(el, 'data-qa-value'),
        marked: el.hasAttribute('data-qa-marked'),
      })),
    };
  });
  const [cols, rows] = raw.board.split('x').map(Number);
  const snake = raw.segs
    .map((seg) => {
      const [index, cell] = seg.split(':');
      return { index: Number(index), cell: parseCell(cell ?? '0,0') };
    })
    .sort((a, b) => a.index - b.index)
    .map((seg) => seg.cell);
  return {
    cols: cols ?? 7,
    rows: rows ?? 10,
    snake,
    apples: raw.apples.map((a) => ({
      cell: parseCell(a.cell),
      value: Number(a.value),
      marked: a.marked,
    })),
    waiting: raw.waiting === 'true',
    sum: raw.sum,
  };
}

/** The value of one side of a shown equation: a number, or two joined by + − × ÷. */
function evaluateSide(side: string): number {
  const match = /^\s*(\d+)\s*(?:([+−×÷-])\s*(\d+))?\s*$/.exec(side);
  if (!match) throw new Error(`Cannot read "${side}"`);
  const a = Number(match[1]);
  const b = Number(match[3]);
  switch (match[2]) {
    case '+':
      return a + b;
    case '−':
    case '-':
      return a - b;
    case '×':
      return a * b;
    case '÷':
      return a / b;
    default:
      return a;
  }
}

/** Which of the offered numbers makes the shown sum true. */
function rightValue(board: Board): number {
  const answer = board.apples.find(({ value }) => {
    const [left, right] = board.sum.replace('?', String(value)).split('=');
    return left !== undefined && right !== undefined && evaluateSide(left) === evaluateSide(right);
  });
  if (!answer) throw new Error(`No apple solves ${board.sum}`);
  return answer.value;
}

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const at = (cell: Cell, direction: Direction): Cell => [
  cell[0] + directionVectors[direction][0],
  cell[1] + directionVectors[direction][1],
];
const signature = (board: Board) =>
  JSON.stringify([board.snake, board.apples.map((a) => [a.cell, a.value, a.marked]), board.sum]);

/** The first move of a shortest path to a target cell that avoids the body and the other apples. */
function firstMove(board: Board, target: Cell): Direction | null {
  const [head] = board.snake;
  if (!head) return null;
  const blocked = new Set(board.snake.slice(0, -1).map(([x, y]) => `${x},${y}`));
  for (const apple of board.apples) {
    if (!same(apple.cell, target)) blocked.add(`${apple.cell[0]},${apple.cell[1]}`);
  }
  const inside = ([x, y]: Cell) => x >= 0 && y >= 0 && x < board.cols && y < board.rows;
  const queue: Array<{ cell: Cell; first: Direction }> = [];
  const seen = new Set([`${head[0]},${head[1]}`]);
  const directions = Object.keys(directionVectors) as Direction[];
  for (const direction of directions) {
    const cell = at(head, direction);
    const key = `${cell[0]},${cell[1]}`;
    if (inside(cell) && !blocked.has(key)) {
      queue.push({ cell, first: direction });
      seen.add(key);
    }
  }
  while (queue.length > 0) {
    const { cell, first } = queue.shift()!;
    if (same(cell, target)) return first;
    for (const direction of directions) {
      const next = at(cell, direction);
      const key = `${next[0]},${next[1]}`;
      if (inside(next) && !blocked.has(key) && !seen.has(key)) {
        seen.add(key);
        queue.push({ cell: next, first });
      }
    }
  }
  return null;
}

async function openGame(page: Page): Promise<void> {
  await seedForPlay(page);
  await page.clock.install({ time: START });
  await page.goto(URL);
  await expect(page.getByTestId('snake-sum')).toBeVisible({ timeout: 10_000 });
  // Installed, the clock still runs by itself; from here only the test moves it.
  await page.clock.pauseAt(new Date(START.getTime() + 60_000));
  await page.clock.runFor(FRAME_MS * 4);
}

/** Lets the snake make one step (or the board change some other way), a frame at a time near the end. */
async function runOneStep(page: Page): Promise<Board> {
  const before = signature(await readBoard(page));
  await page.clock.runFor(STEP_MS - FRAME_MS * 3);
  let board = await readBoard(page);
  for (let frame = 0; frame < 8 && signature(board) === before; frame++) {
    await page.clock.runFor(FRAME_MS);
    board = await readBoard(page);
  }
  return board;
}

/** Steers toward the first apple `pick` accepts and runs until the snake has landed on its cell. */
async function eat(page: Page, pick: (board: Board) => Cell | undefined): Promise<void> {
  for (let move = 0; move < 60; move++) {
    const board = await readBoard(page);
    const target = pick(board);
    if (!target) throw new Error(`Nothing to eat on ${JSON.stringify(board)}`);
    const direction = firstMove(board, target);
    if (direction) await page.keyboard.press(KEYS[direction]);
    const after = await runOneStep(page);
    const [head] = after.snake;
    const gone = !after.apples.some(({ cell }) => same(cell, target));
    if (gone || (head && same(head, target)) || after.sum !== board.sum) return;
  }
  throw new Error('The snake never reached the apple');
}

const rightApple = (board: Board): Cell | undefined => {
  const value = rightValue(board);
  return board.apples.find((a) => a.value === value)?.cell;
};
const wrongApple = (board: Board): Cell | undefined => {
  const value = rightValue(board);
  return board.apples.find((a) => a.value !== value)?.cell;
};

const lives = (page: Page, count: number) =>
  expect(page.getByTestId('round-lives')).toHaveAccessibleName(`Elusid alles: ${count}`);

test.describe('Liitmisuss', () => {
  test('the moss is one background and one path, so no pale seams between cells', async ({
    page,
  }) => {
    await openGame(page);
    const moss = await page.evaluate(() => {
      const board = document.querySelector('.snake-board');
      const probe = document.createElement('i');
      probe.style.backgroundColor = 'var(--snake-moss-b)';
      document.querySelector('.snake-stage')?.append(probe);
      const darker = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return {
        background: board ? getComputedStyle(board).backgroundColor : '',
        darker,
        paths: document.querySelectorAll('.snake-board svg path.snake-moss-a').length,
        squares: document.querySelectorAll('.snake-board svg rect.snake-moss-a').length,
      };
    });
    expect(moss.background).toBe(moss.darker);
    expect(moss.darker).not.toBe('rgba(0, 0, 0, 0)');
    expect(moss.paths).toBe(1);
    expect(moss.squares).toBe(0);
  });

  test('a round eaten right six times ends on its end screen', async ({ page }) => {
    await openGame(page);
    const first = await readBoard(page);
    expect(first.waiting).toBe(true);
    expect(first.apples).toHaveLength(1);

    for (let sum = 1; sum <= 6; sum++) {
      await eat(page, rightApple);
      await expect(page.getByTestId('round-goal')).toContainText(`${sum}/6`);
    }
    await page.clock.runFor(3000);

    await expect(page.getByTestId('round-end')).toBeVisible({ timeout: 5_000 });
  });

  test('a wrong apple costs a life and marks the right one, which then goes on', async ({
    page,
  }) => {
    await openGame(page);
    await eat(page, rightApple);
    await expect(page.getByTestId('round-goal')).toContainText('1/6');

    const sum = (await readBoard(page)).sum;
    await eat(page, wrongApple);
    await lives(page, 2);

    const marked = (await readBoard(page)).apples.filter((a) => a.marked);
    expect(marked).toHaveLength(1);
    expect((await readBoard(page)).sum).toBe(sum);

    await eat(page, (board) => board.apples.find((a) => a.marked)?.cell);
    // The marked apple solves the sum without costing another life.
    await lives(page, 2);
    await expect(page.getByTestId('round-goal')).toContainText('2/6');
  });

  test('the edge leads to the other side and costs nothing', async ({ page }) => {
    await openGame(page);
    const [head] = (await readBoard(page)).snake;
    if (!head) throw new Error('No snake');
    await page.keyboard.press(KEYS.LEFT);

    // From the middle lane, left reaches the edge in `head[0]` steps and goes on through it.
    for (let step = 0; step < head[0] + 1; step++) await runOneStep(page);

    const after = await readBoard(page);
    expect(after.snake[0]).toEqual([after.cols - 1, head[1]]);
    expect(after.waiting).toBe(false);
    await lives(page, 3);
  });

  test('the settings menu and the shop each hold the snake still', async ({ page }) => {
    await openGame(page);
    await page.keyboard.press(KEYS.UP);
    await runOneStep(page);

    for (const opener of ['Seaded', /ava pood/]) {
      await page.getByRole('button', { name: opener }).click();
      await page.clock.runFor(FRAME_MS * 3);
      const paused = await readBoard(page);
      expect(paused.waiting).toBe(true);
      await page.clock.runFor(STEP_MS * 3);
      expect((await readBoard(page)).snake).toEqual(paused.snake);
      await page.keyboard.press('Escape');
      await page.clock.runFor(FRAME_MS * 3);
      await expect(page.getByRole('dialog')).toBeHidden();
      // Still waiting for the child after the dialog closes.
      await page.clock.runFor(STEP_MS * 2);
      expect((await readBoard(page)).snake).toEqual(paused.snake);
    }
  });

  test('a swipe turns the snake', async ({ page }) => {
    await openGame(page);
    const [head] = (await readBoard(page)).snake;
    const board = page.locator('[data-qa-board]');
    const box = await board.boundingBox();
    if (!box || !head) throw new Error('No board');
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 60, y, { steps: 4 });
    await page.mouse.up();
    await runOneStep(page);

    const [after] = (await readBoard(page)).snake;
    expect(after).toEqual([head[0] - 1, head[1]]);
  });
});
