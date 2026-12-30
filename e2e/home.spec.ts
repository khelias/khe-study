import { APP_KEY } from '../src/games/data';
import {
  expect,
  expectLevel,
  onlyLearner,
  seedForPlay,
  seedStore,
  test,
  withoutClass,
  type Page,
} from './fixtures';

const SCREENS = [
  [320, 568],
  [390, 844],
  [844, 390],
  [768, 1024],
  [1280, 800],
] as const;

/** Whether `a` lies clear of `b` on the page. */
async function apart(page: Page, a: string, b: string): Promise<boolean> {
  const [one, two] = await Promise.all([a, b].map((id) => page.locator(id).first().boundingBox()));
  if (!one || !two) throw new Error(`no box for ${a} or ${b}`);
  return (
    one.x + one.width <= two.x ||
    two.x + two.width <= one.x ||
    one.y + one.height <= two.y ||
    two.y + two.height <= one.y
  );
}

for (const [width, height] of SCREENS) {
  test(`the three games stand under the camp and clear of the title at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await seedStore(page);
    await page.goto('/');
    await expect(page.getByTestId('path-tray')).toBeVisible();
    expect(await apart(page, '[data-testid="home-panel"]', '[data-home-bar]')).toBe(true);
    for (const slot of [0, 1, 2]) {
      const box = await page.getByTestId(`path-slot-${slot}`).boundingBox();
      if (!box) throw new Error('no game');
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });
}

test('the shell fills the dynamic viewport and keeps overscroll inside', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedStore(page);
  await page.goto('/');
  const shell = page.locator('.app-bg').first();
  await expect(shell).toBeVisible();
  expect((await shell.boundingBox())?.height).toBe(844);
  const overscroll = await page.evaluate(
    () => getComputedStyle(document.documentElement).overscrollBehaviorY,
  );
  expect(overscroll).toBe('contain');
});

test('with no language chosen the app opens in Estonian; a link shows its language without choosing it', async ({
  context,
}) => {
  const tab = await context.newPage();
  await tab.goto('/');
  await expect(tab.locator('html')).toHaveAttribute('lang', 'et');

  await tab.goto('/?lang=en');
  await expect(tab.locator('html')).toHaveAttribute('lang', 'en');
  await tab.goto('/');
  await expect(tab.locator('html')).toHaveAttribute('lang', 'et');

  const afterChoice = await context.newPage();
  await afterChoice.addInitScript(() => {
    window.localStorage.setItem('app_locale', 'en');
  });
  await afterChoice.goto('/');
  await expect(afterChoice.locator('html')).toHaveAttribute('lang', 'en');
});

test('a linked language stays in the address through a navigation, so a reload keeps it', async ({
  context,
}) => {
  const page = await context.newPage();
  await page.addInitScript((storeKey) => {
    window.localStorage.setItem(
      storeKey,
      JSON.stringify({ state: { hasSeenTutorial: true }, version: 0 }),
    );
  }, APP_KEY);
  await page.goto('/choose?lang=en');
  await page.getByRole('button', { name: /^Scales - / }).click();
  await expect(page).toHaveURL(/\/games\/balance-scale\?lang=en$/);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(await page.evaluate(() => window.localStorage.getItem('app_locale'))).toBeNull();
});

test('a child is asked once where they go to school, and the games begin there', async ({
  page,
}) => {
  // One who has played before; the first visit itself is in `first-start.spec.ts`.
  await seedForPlay(page, onlyLearner(withoutClass()), { once: true });
  await page.goto('/');
  const question = page.getByTestId('stage-question');
  await question.getByRole('button', { name: '2. klassis' }).click();
  await expect(question).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Lallipall' })).toBeVisible();
  await expect(question).toHaveCount(0);
  await page.goto('/games/balance-scale');
  await expectLevel(page, 9);
});
