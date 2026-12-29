import { createStats } from '../src/engine/stats';
import { test, expect, seedStore, type Page } from './fixtures';

const PLAYED = {
  ...createStats(),
  gamesByType: { multiplication_big_snake: 5, star_mapper: 4, compare_sizes: 3, balance_scale: 1 },
};

const titlesFit = (page: Page) =>
  page
    .locator('ul button')
    .evaluateAll((buttons) => buttons.every((b) => b.scrollWidth <= b.clientWidth));

for (const [width, height] of [
  [320, 700],
  [390, 844],
  [768, 1024],
  [1280, 800],
] as const) {
  test(`the games fit their tiles at ${width}px, and one opens by its name`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await seedStore(page, { stats: PLAYED });
    await page.goto('/');
    await page.getByRole('link', { name: 'Kõik mängud' }).click();
    await expect(page).toHaveURL(/\/choose$/);
    const own = page.getByRole('region', { name: 'Sinu mängud' }).getByRole('button');
    await expect(own).toHaveText([/Numbri.?madu/, /Tähis.?taevas/, /Kiirem kui harakas/]);
    await expect(page.getByRole('heading', { level: 2, name: 'Veel mänge' })).toBeVisible();
    expect(await titlesFit(page)).toBe(true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);

    await page.getByRole('button', { name: /^Kaalud - / }).click();
    await expect(page).toHaveURL(/\/games\/balance-scale/);
  });
}

test('a mechanic opens the pack picker, and a pack its game', async ({ page }) => {
  await seedStore(page);
  await page.goto('/choose');
  await page.getByRole('button', { name: /^Võidujooks - / }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Liitmisjooks 20/ })
    .click();
  await expect(page).toHaveURL(/\/games\/addition-fact-drill-within-20/);
});

test('the two magpie games share one card', async ({ page }) => {
  await seedStore(page);
  await page.goto('/choose');
  await page.getByRole('button', { name: /^Haraka mälumäng - / }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Haraka summad/ })
    .click();
  await expect(page).toHaveURL(/\/games\/memory-math/);
});

test('a draft opens from its row, leaves back to it, and does not count as play of the game', async ({
  page,
}) => {
  await seedStore(page);
  await page.goto('/choose');
  await page
    .getByRole('region', { name: 'Proovi uut' })
    .getByRole('button', { name: /^Lallipall ja sõbrad - / })
    .click();
  await expect(page).toHaveURL(/\/games\/lallipall\?proov$/);
  await page.getByTestId('lalli-draft').getByRole('button', { name: 'Tagasi' }).click();
  await expect(page).toHaveURL(/\/choose$/);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Kõik mängud', 'Proovi uut']);
});
