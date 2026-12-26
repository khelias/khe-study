import type { Meadow } from '../src/engine/snakeMeadow';
import type { MathSnakeProblem } from '../src/types/game';
import {
  expect,
  goHome,
  learnerAtLevel,
  promptFits,
  SCREENS,
  seedForPlay,
  takeHint,
  test,
  type Page,
} from './fixtures';

const apple = (page: Page, correct: boolean) =>
  page.locator(`[data-testid="snake-apple"][data-qa-correct="${correct}"]`);
const lives = (page: Page, count: number) =>
  expect(page.getByTestId('round-lives')).toHaveAccessibleName(`Elusid alles: ${count}`);

async function openSnake(page: Page, id = 'addition-snake', seed = 3): Promise<void> {
  await page.goto(`/study/games/${id}?seed=${seed}`);
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
  await expect(page.getByTestId('snake-berry').first()).toBeAttached();
}

/**
 * Leads the snake with a finger as a child who knows the answers does; in task `errs` to a wrong apple
 * first, and with `until` only to the first task's `big` apple or its `apples`.
 */
const playForMe = (page: Page, { errs = -1, until = '' } = {}) =>
  page.evaluate(
    async ({ errs, until }) => {
      const load = <T>(path: string) =>
        import(/* @vite-ignore */ `/study/src/${path}`) as Promise<T>;
      const { usePlaySessionStore, keptOf } = await load<
        typeof import('../src/stores/playSessionStore')
      >('stores/playSessionStore.ts');
      const { leadSnake } =
        await load<typeof import('../src/test/snakePlayer')>('test/snakePlayer.ts');
      const look = () => {
        requestAnimationFrame(look);
        const { problem, round } = usePlaySessionStore.getState();
        const meadow = document.querySelector('[data-testid="snake-meadow"]');
        const head = document.querySelector('[data-testid="snake-head"]')?.getBoundingClientRect();
        const world = problem && keptOf<Meadow>('round', problem.uid);
        if (!meadow || !head || !world || round?.status !== 'playing') return;
        if (until === 'big' ? world.big : until && world.apples.length > 0) return;
        const wrong = world.task === errs && !world.missed;
        const aim = leadSnake(world, problem as MathSnakeProblem, wrong);
        if (!aim || !('way' in aim)) return;
        const finger = {
          bubbles: true,
          pointerId: 1,
          pointerType: 'touch',
          clientX: head.x + Math.cos(aim.way) * 90,
          clientY: head.y + Math.sin(aim.way) * 90,
        };
        meadow.dispatchEvent(new PointerEvent('pointerdown', finger));
      };
      look();
    },
    { errs, until },
  );

/** Eats berries and the big apple, and has the snake wait with the first task's apples out. */
async function bringApples(page: Page): Promise<void> {
  await playForMe(page, { until: 'apples' });
  await expect(apple(page, true).first()).toBeAttached({ timeout: 40_000 });
  await page.getByRole('button', { name: 'Seaded' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

test('berries bring the big apple and it the task, a wrong apple costs a life, and all tasks end the round', async ({
  page,
}) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 390, height: 664 });
  await seedForPlay(page);
  await openSnake(page);
  const status = page.getByTestId('world-stage').getByRole('status');
  await lives(page, 3);
  await expect(page.getByTestId('snake-apple')).toHaveCount(0);
  await expect(page.getByTestId('snake-ask')).toBeHidden();
  await playForMe(page, { errs: 1 });
  await expect(page.getByTestId('round-goal').locator('.bg-study')).toHaveCount(1, {
    timeout: 60_000,
  });
  await expect(status).toContainText('ei sobi', { timeout: 60_000 });
  await lives(page, 2);
  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Tehtud!', {
    timeout: 180_000,
  });
  await expect(page.getByTestId('round-end-record')).toContainText('Sinu pikim madu!');
});

test('it waits for the child, goes by the keys, and waits again after the menu', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await seedForPlay(page);
  await openSnake(page);
  const head = page.getByTestId('snake-head');
  const before = (await head.boundingBox())!;
  await page.waitForTimeout(300);
  expect((await head.boundingBox())!).toEqual(before);

  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await head.boundingBox())!.x).toBeGreaterThan(before.x + 40);
  await page.keyboard.up('ArrowRight');

  await page.getByRole('button', { name: 'Seaded' }).click();
  const held = (await head.boundingBox())!;
  await page.waitForTimeout(300);
  expect((await head.boundingBox())!).toEqual(held);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.waitForTimeout(300);
  expect((await head.boundingBox())!).toEqual(held);
});

test('a round left halfway goes on with the same snake', async ({ page }) => {
  test.setTimeout(120_000);
  await seedForPlay(page, {}, { once: true });
  await page.goto('/study/choose');
  await page.getByRole('button', { name: /^Numbrimadu - / }).click();
  await page
    .getByRole('button', { name: /Liitmismadu/ })
    .first()
    .click();
  await expect(page.getByTestId('snake-berry').first()).toBeAttached({ timeout: 10_000 });
  await playForMe(page);
  const goal = page.getByTestId('round-goal').locator('.bg-study');
  await expect(goal).toHaveCount(2, { timeout: 90_000 });
  await goHome(page);
  await page.getByRole('button', { name: /^Numbrimadu - / }).click();
  await page
    .getByRole('button', { name: /Liitmismadu/ })
    .first()
    .click();
  await expect(page.locator('[data-bead="number"]').first()).toBeAttached({ timeout: 10_000 });
  await expect(goal).not.toHaveCount(0);
});

test('a round left with the berries eaten comes back with the big apple out', async ({ page }) => {
  await seedForPlay(page, {}, { once: true });
  const openFromList = async () => {
    await page.getByRole('button', { name: /^Numbrimadu - / }).click();
    await page
      .getByRole('button', { name: /Liitmismadu/ })
      .first()
      .click();
  };
  await page.goto('/study/choose');
  await openFromList();
  await expect(page.getByTestId('snake-berry').first()).toBeAttached({ timeout: 10_000 });
  await expect(page.getByTestId('snake-big')).toHaveCount(0);
  await playForMe(page, { until: 'big' });
  await expect(page.getByTestId('snake-big')).toBeAttached({ timeout: 25_000 });
  await goHome(page);
  await openFromList();
  await expect(page.getByTestId('snake-big')).toBeAttached({ timeout: 10_000 });
});

test('no apple lies under a button or past the edge on any screen', async ({ page }) => {
  await seedForPlay(page, { ...learnerAtLevel('math_snake', 12), stars: 9 });
  await openSnake(page, 'multiplication-big-snake', 5);
  await bringApples(page);
  for (const viewport of SCREENS) {
    await page.setViewportSize(viewport);
    const hidden = () =>
      page.evaluate(() => {
        const covers = [...document.querySelectorAll('button, [data-testid="world-prompt"]')].map(
          (one) => one.getBoundingClientRect(),
        );
        return [...document.querySelectorAll('[data-testid="snake-apple"]')]
          .filter((one) => {
            const { left, right, top, bottom } = one
              .querySelector('.snake-number')!
              .getBoundingClientRect();
            const [x, y] = [(left + right) / 2, (top + bottom) / 2];
            const over = covers.some(
              (c) => x > c.left - 8 && x < c.right + 8 && y > c.top - 8 && y < c.bottom + 8,
            );
            return over || x < 16 || y < 16 || x > innerWidth - 16 || y > innerHeight - 16;
          })
          .map((one) => one.getAttribute('aria-label'));
      });
    await expect.poll(hidden, { message: `${viewport.width}` }).toEqual([]);
    await promptFits(page, `${viewport.width}`);
  }
});

test('the hint takes an apple that is not needed', async ({ page }) => {
  await seedForPlay(page, { stars: 9 });
  await openSnake(page);
  await bringApples(page);
  const all = await apple(page, false).count();
  await takeHint(page, 'eliminate');
  await expect(apple(page, false)).toHaveCount(all - 1);
  await expect(apple(page, true)).toHaveCount(1);
});
