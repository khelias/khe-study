import type { ShapeShiftProblem } from '../src/types/game';
import {
  expect,
  learnerAtLevel,
  SCREENS,
  seedForPlay,
  takeHint,
  test,
  type Page,
} from './fixtures';

const blocks = (page: Page) => page.getByTestId('blocks-block');

async function openBlocks(page: Page): Promise<ShapeShiftProblem> {
  await page.goto('/study/games/shape-shift?seed=3');
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
  return page.evaluate(async () => {
    const path = '/study/src/stores/playSessionStore.ts';
    const { usePlaySessionStore } = (await import(/* @vite-ignore */ path)) as {
      usePlaySessionStore: { getState: () => { problem: ShapeShiftProblem } };
    };
    return usePlaySessionStore.getState().problem;
  });
}

/** Takes a block by its middle and lets it go with its middle at a point of the board's grid, in cells. */
async function drag(page: Page, index: number, grid: number, x: number, y: number): Promise<void> {
  const board = (await page.getByTestId('blocks-board').boundingBox())!;
  const cell = board.width / (grid + 0.9);
  const from = (await blocks(page).nth(index).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(board.x + 0.45 * cell + x * cell, board.y + 0.45 * cell + y * cell, {
    steps: 4,
  });
  await page.mouse.up();
}

test('blocks are dragged into the shadow, and the figure comes alive', async ({ page }) => {
  await seedForPlay(page);
  const { tasks } = await openBlocks(page);
  const { target, tray, grid } = tasks[0]!;
  // The pack's level 1 has nothing to turn, so a block's own box says where its middle goes.
  const used = new Set<number>();
  for (const block of target) {
    const nth = tray.findIndex(
      ({ shape, turn }, i) => shape === block.shape && turn === block.turn && !used.has(i),
    );
    used.add(nth);
    const board = (await page.getByTestId('blocks-board').boundingBox())!;
    const cell = board.width / (grid.width + 0.9);
    const size = await blocks(page)
      .nth(nth)
      .locator('svg')
      .evaluate((svg) => [svg.getAttribute('width'), svg.getAttribute('height')].map(Number));
    await drag(
      page,
      nth,
      grid.width,
      block.x + size[0]! / cell / 2 + 0.2,
      block.y + size[1]! / cell / 2 - 0.2,
    );
    await page.waitForTimeout(250);
  }
  await expect(page.getByTestId('blocks-alive')).toBeVisible();
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-task', / 1$/, {
    timeout: 8_000,
  });
});

test('a tap turns a block, and one laid on the board comes back', async ({ page }) => {
  await seedForPlay(page, { ...learnerAtLevel('shape_shift', 3), stars: 5 });
  const { tasks } = await openBlocks(page);
  const before = await blocks(page).first().getAttribute('data-shape');
  await blocks(page).first().click();
  await expect(blocks(page).first()).not.toHaveAttribute('data-shape', before!);

  await takeHint(page, 'place');
  const laid = page.locator('[data-testid="blocks-block"][data-at]');
  await expect(laid).toHaveCount(1);
  await laid.click();
  await expect(laid).toHaveCount(0);
  await expect(blocks(page)).toHaveCount(tasks[0]!.tray.length);
});

// A long press sends no click, and a finger that comes down beside a block on its way a click alone.
for (const tapped of [true, false]) {
  test(`a block laid by a finger comes back at the first ${tapped ? 'tap' : 'click'}`, async ({
    page,
  }) => {
    await seedForPlay(page);
    const { tasks } = await openBlocks(page);
    const { target, tray, grid } = tasks[0]!;
    const block = blocks(page).first();
    const { shape, turn } = tray[0]!;
    const to = target.find((one) => one.shape === shape && one.turn === turn)!;
    const board = (await page.getByTestId('blocks-board').boundingBox())!;
    const cell = board.width / (grid.width + 0.9);
    const from = (await block.boundingBox())!;
    const [wide = 0, high = 0] = await block
      .locator('svg')
      .evaluate((svg) => [svg.getAttribute('width'), svg.getAttribute('height')].map(Number));
    const start = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
    const end = {
      x: board.x + (0.45 + to.x) * cell + wide / 2,
      y: board.y + (0.45 + to.y) * cell + high / 2,
    };
    // A finger sends no click after a drag, unlike the mouse.
    const finger = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: { x: number; y: number }) =>
      finger.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
    await touch('touchStart', start);
    for (const share of [0.3, 0.7, 1])
      await touch('touchMove', {
        x: start.x + (end.x - start.x) * share,
        y: start.y + (end.y - start.y) * share,
      });
    await touch('touchEnd');
    await expect(block).toHaveAttribute('data-at', `${to.x} ${to.y}`);
    // It glides to its place first, and no finger is back sooner.
    await page.waitForTimeout(150);
    await expect
      .poll(async () => {
        const { x, y, width, height } = (await block.boundingBox())!;
        return Math.hypot(x + width / 2 - end.x, y + height / 2 - end.y);
      })
      .toBeLessThan(2);
    if (tapped) {
      // As a long press is on a phone: no click comes after it.
      await page.evaluate(() =>
        addEventListener('click', (event) => event.stopImmediatePropagation(), true),
      );
      await touch('touchStart', end);
      await touch('touchEnd');
    } else await block.dispatchEvent('click');
    await expect(block).not.toHaveAttribute('data-at', /./);
  });
}

test('the board and the blocks stay on every screen, apart from each other', async ({ page }) => {
  await seedForPlay(page, learnerAtLevel('shape_shift', 19));
  await openBlocks(page);
  for (const size of SCREENS) {
    await page.setViewportSize(size);
    await expect
      .poll(async () => {
        const board = (await page.getByTestId('blocks-board').boundingBox())!;
        const all = await blocks(page).evaluateAll((every) =>
          every.map((one) => one.getBoundingClientRect().toJSON() as DOMRect),
        );
        return all.every(
          (b) =>
            b.x >= 0 &&
            b.x + b.width <= size.width &&
            b.y + b.height <= size.height &&
            Math.min(b.width, b.height) >= 43.5 &&
            (b.y >= board.y + board.height || b.x >= board.x + board.width),
        );
      }, `${size.width}x${size.height}`)
      .toBe(true);
  }
});
