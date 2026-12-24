import { test, expect, seedStore, type Page } from './fixtures';

const CLASSIC_BG = '#cfe3ea';
const SEA_BG = '#e0f2fe';

// Once per tab, or a reload would wipe the purchase this test checks survives.
test.beforeEach(({ page }) => seedStore(page, { stars: 100 }, { once: true }));

async function appBg(page: Page): Promise<string> {
  return page.evaluate(() => document.documentElement.style.getPropertyValue('--app-bg').trim());
}

async function appBgImage(page: Page): Promise<string> {
  return page
    .locator('.app-bg')
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundImage);
}

async function openShop(page: Page) {
  await page.goto('/study/');
  await page.getByRole('button', { name: /^Tähed \d+, ava pood$/ }).click();
  await expect(page.getByRole('heading', { name: 'Teemad' })).toBeVisible();
}

test('buying a theme applies it at once and keeps it after reload', async ({ page }) => {
  await openShop(page);
  expect(await appBg(page)).toBe(CLASSIC_BG);
  expect(await appBgImage(page)).toBe('none');

  await page.getByRole('button', { name: 'Osta teema Meri, hind 30 tähte' }).click();

  await expect(page.getByRole('button', { name: 'Teema Meri on kasutusel' })).toBeDisabled();
  expect(await appBg(page)).toBe(SEA_BG);
  expect(await appBgImage(page)).not.toBe('none');

  await page.reload();
  await expect.poll(() => appBg(page)).toBe(SEA_BG);
  expect(await appBgImage(page)).not.toBe('none');

  await openShop(page);
  await page.getByRole('button', { name: 'Kasuta teemat Klassikaline' }).click();

  await expect(
    page.getByRole('button', { name: 'Teema Klassikaline on kasutusel' }),
  ).toBeDisabled();
  expect(await appBg(page)).toBe(CLASSIC_BG);
  expect(await appBgImage(page)).toBe('none');
});
