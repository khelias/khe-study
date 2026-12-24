import { APP_KEY } from '../src/games/data';
import { expect, expectLevel, seedStore, test, type Page } from './fixtures';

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
  test(`the path's three places stand clear of the buttons and the title at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await seedStore(page);
    await page.goto('/study/');
    const play = '.ui-btn-primary';
    await expect(page.locator(play)).toBeVisible();
    for (const slot of [0, 1, 2]) {
      const thing = `[data-testid="path-slot-${slot}"] [data-thing]`;
      expect(await apart(page, thing, play), `place ${slot} and the button`).toBe(true);
      expect(await apart(page, thing, 'h1'), `place ${slot} and the title`).toBe(true);
      const box = await page.locator(thing).boundingBox();
      if (!box) throw new Error('no thing');
      expect(box.x + box.width / 2).toBeGreaterThan(0);
      expect(box.x + box.width / 2).toBeLessThan(width);
      expect(box.y + box.height / 2).toBeGreaterThan(0);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });
}

test('the shell fills the dynamic viewport and keeps overscroll inside', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedStore(page);
  await page.goto('/study/');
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
  await tab.goto('/study/');
  await expect(tab.locator('html')).toHaveAttribute('lang', 'et');

  await tab.goto('/study/?lang=en');
  await expect(tab.locator('html')).toHaveAttribute('lang', 'en');
  await tab.goto('/study/');
  await expect(tab.locator('html')).toHaveAttribute('lang', 'et');

  const afterChoice = await context.newPage();
  await afterChoice.addInitScript(() => {
    window.localStorage.setItem('app_locale', 'en');
  });
  await afterChoice.goto('/study/');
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
  await page.goto('/study/choose?lang=en');
  await page.getByRole('button', { name: /^Scales - / }).click();
  await expect(page).toHaveURL(/\/study\/games\/balance-scale\?lang=en$/);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(await page.evaluate(() => window.localStorage.getItem('app_locale'))).toBeNull();
});

test('a child whose age is not known is asked once, and the games begin where that age does', async ({
  page,
}) => {
  await page.addInitScript(() => window.localStorage.setItem('app_locale', 'et'));
  await page.goto('/study/');
  const dialog = page.getByRole('dialog', { name: 'Kui vana sa oled?' });
  await dialog.getByRole('button', { name: '8', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Tänane rada' })).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await page.goto('/study/games/balance-scale');
  await expectLevel(page, 7);
});
