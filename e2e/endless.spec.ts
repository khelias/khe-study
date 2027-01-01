import { expect, goHome, seedForPlay, test, type Page } from './fixtures';

const RACE = '/games/multiplication-fact-drill-1-5?endless&seed=3';
const stone = (page: Page, correct: boolean) =>
  page.locator(`[data-testid="race-stone"][data-qa-correct="${correct}"]:not([aria-disabled])`);
const leaps = async (page: Page) =>
  Number(await page.getByTestId('race-squirrel').getAttribute('data-leaps'));

test('an endless race goes on until three are wrong, keeps its points and brings food', async ({
  page,
}) => {
  test.slow();
  await page.setViewportSize({ width: 390, height: 664 });
  await seedForPlay(page, {}, { once: true });
  await page.goto(RACE);
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
  for (let right = 0; right < 8; right++) {
    const before = await leaps(page);
    await stone(page, true).click();
    await expect.poll(() => leaps(page)).toBeGreaterThan(before);
  }
  const end = page.getByTestId('round-end');
  for (let wrong = 0; wrong < 3; wrong++) {
    await stone(page, false).first().click({ timeout: 8_000 });
    if (wrong < 2) await page.waitForTimeout(2_200);
  }
  await expect(end).toBeVisible({ timeout: 8_000 });
  const card = page.getByTestId('round-end-climb');
  await expect(card).toHaveAttribute('data-broken', 'true');
  await expect(card).toContainText('Õigeid vastuseid: 8.');

  await page.goto('/');
  await expect(page.getByTestId('feast-food').first()).toBeVisible();
});

test('the game menu leads to the endless game and back', async ({ page }) => {
  await seedForPlay(page);
  await page.goto('/games/addition-snake?seed=3');
  await page.getByRole('button', { name: 'Seaded' }).click();
  await page.getByTestId('game-menu-endless').click();
  await expect(page).toHaveURL(/endless/);
  await page.getByRole('button', { name: 'Seaded' }).click();
  await expect(page.getByTestId('game-menu-endless')).toContainText('Tavaline mäng');
});

test('the back button finds no game again after leaving one for home from its windows', async ({
  page,
}) => {
  await seedForPlay(page);
  const menu = page.getByRole('button', { name: 'Seaded' });
  const atHome = page.getByRole('button', { name: /^Mängi: / }).first();
  await page.goto('/');
  await page.goto('/games/addition-snake?seed=3');
  await menu.click();
  await page.getByTestId('game-menu-endless').click();
  await expect(page).toHaveURL(/endless/);
  await goHome(page);
  await expect(atHome).toBeVisible();
  await page.reload();
  await expect(atHome).toBeVisible();
  await page.goBack();
  await expect(atHome).toBeVisible();
  await expect(page).not.toHaveURL(/games/);
});
