import { test, expect, seedStore, type Page } from './fixtures';

const CATEGORIES = ['Keelemängud', 'Matemaatika', 'Nuputamine', 'Mälu'];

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
  test(`every category's games fit their tiles at ${width}px, and one opens by its name`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await seedStore(page, { favouriteGameIds: ['multiplication_big_snake'] });
    await page.goto('/study/');
    await page.getByRole('link', { name: 'Kõik mängud' }).click();
    await expect(page).toHaveURL(/\/study\/choose$/);
    for (const name of ['Lemmikud', ...CATEGORIES]) {
      await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
    }
    expect(await titlesFit(page)).toBe(true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);

    await page.getByRole('button', { name: /^Kaalud - / }).click();
    await expect(page).toHaveURL(/\/study\/games\/balance-scale/);
  });
}

test('a mechanic opens the pack picker, and a pack its game', async ({ page }) => {
  await seedStore(page);
  await page.goto('/study/choose');
  await page.getByRole('button', { name: /^Võidujooks - / }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Liitmisjooks 20/ })
    .click();
  await expect(page).toHaveURL(/\/study\/games\/addition-fact-drill-within-20/);
});

test('the two magpie games share one card', async ({ page }) => {
  await seedStore(page);
  await page.goto('/study/choose');
  await page.getByRole('button', { name: /^Haraka mälumäng - / }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /^Haraka summad/ })
    .click();
  await expect(page).toHaveURL(/\/study\/games\/memory-math/);
});

test('favourites are picked and dropped behind the pencil', async ({ page }) => {
  await seedStore(page, { favouriteGameIds: [] });
  await page.goto('/study/choose');
  const favourites = page.getByRole('heading', { name: 'Lemmikud', exact: true });
  await expect(page.getByRole('heading', { name: 'Keelemängud' })).toBeVisible();
  await expect(favourites).toHaveCount(0);

  const pick = async (checked: boolean) => {
    await page.getByRole('button', { name: 'Muuda lemmikuid' }).click();
    await page.getByRole('checkbox', { name: 'Kaalud' }).setChecked(checked);
    await page.getByRole('button', { name: 'Salvesta' }).click();
  };
  await pick(true);
  await expect(favourites).toBeVisible();
  await expect(page.getByRole('button', { name: /^Kaalud - / })).toHaveCount(2);
  await pick(false);
  await expect(favourites).toHaveCount(0);
});
