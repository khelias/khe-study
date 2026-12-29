import { APP_KEY } from '../src/games/data';
import { expect, expectLevel, seedStore, test, type Page } from './fixtures';
import { NEW_ORIGIN } from './offline-paths';

/** The pages for a parent (src/pages/), which only a production build has. */

const stage = (page: Page) =>
  page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key) ?? 'null') as {
      state?: { activeLearnerProfile?: { schoolStage?: number } };
    } | null;
    return save?.state?.activeLearnerProfile?.schoolStage;
  }, APP_KEY);

test('a parent goes from the list to a subject and into the game of the class', async ({
  page,
}) => {
  await page.goto(`${NEW_ORIGIN}/oppemangud/`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Õppemängud lastele');
  await page.getByRole('link', { name: 'Tekstülesanded' }).click();
  await expect(page).toHaveTitle('Tekstülesannete mäng lastele | Lallipall');
  for (const picture of await page.getByRole('img').all()) {
    await expect(picture).toHaveJSProperty('complete', true);
    expect(await picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  await page.getByRole('link', { name: /^1\. klass/ }).click();
  await expect(page.getByTestId('battlelearn-grid')).toBeVisible({ timeout: 15_000 });
  await expectLevel(page, 5);
  expect(await stage(page)).toBe(2);
});

test('a class that is known is not changed by the address', async ({ page }) => {
  await seedStore(page);
  await page.goto(`${NEW_ORIGIN}/games/battlelearn?klass=3`);
  await expect(page.getByTestId('battlelearn-grid')).toBeVisible({ timeout: 15_000 });
  await expectLevel(page, 1);
  expect(await stage(page)).toBe(0);
});

test('an address without a page goes home', async ({ page }) => {
  await page.goto(`${NEW_ORIGIN}/puudub/kuskil`);
  await expect(page).toHaveURL(new RegExp(`^${NEW_ORIGIN}/(\\?.*)?$`));
  await expect(page.getByRole('heading', { name: 'Lallipall' })).toBeVisible();
});

test('one class after another starts each at its own level', async ({ page }) => {
  for (const [name, level] of [
    [/^Lasteaed/, 1],
    [/^3\. klass/, 13],
  ] as const) {
    await page.goto(`${NEW_ORIGIN}/kell/`);
    await page.getByRole('link', { name }).click();
    await expect(page.getByTestId('game-bar')).toBeVisible({ timeout: 15_000 });
    await expectLevel(page, level);
  }
});

test('the worker saves the app and leaves these pages to the network, however slow', async ({
  page,
  request,
}) => {
  const worker = await (await request.get(`${NEW_ORIGIN}/sw.js`)).text();
  expect(worker).toContain('favicon.svg');
  expect(worker).not.toMatch(/index\.html|pages\/kell/);

  test.setTimeout(90_000);
  await page.goto(`${NEW_ORIGIN}/`);
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 60_000 });
  // Longer than the worker waits for the app's own page.
  await page.route('**/kell/', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 4000));
    await route.continue();
  });
  await page.goto(`${NEW_ORIGIN}/kell/`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Kella tundmine');
});
