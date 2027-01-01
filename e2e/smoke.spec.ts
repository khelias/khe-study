import { test, expect, kaaludAnswer, loadKaalud, seedStore } from './fixtures';

/** The shell from its pages into a game and back, and an answer that is recorded. */

const GAME_STORE_KEY = 'smart_adv_v45_pro';

test.beforeEach(({ page }) => seedStore(page));

test.describe('smart games — smoke', () => {
  test("home shows the path's games, and the picker lists the games", async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Lallipall: õppemängud lastele');
    await expect(page.getByRole('heading', { name: 'Lallipall' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Mängi: / })).toHaveCount(3);
    await page.getByRole('link', { name: 'Kõik mängud' }).click();
    await expect(page.getByRole('button', { name: /^Silbimeister - / })).toBeVisible();
  });

  test('clicking a game card navigates to game route and shows game UI', async ({ page }) => {
    await page.goto('/choose');

    await page.getByRole('button', { name: /^Kaalud - / }).click();

    // Route changed to /games/<slug>, and the tab names the game.
    await expect(page).toHaveURL(/\/games\/balance-scale/);
    await expect(page).toHaveTitle('Kaalud | Lallipall');

    await expect(page.getByTestId('game-bar')).toBeVisible();
  });

  test('the old address of a full camp still leads somewhere', async ({ page }) => {
    await page.goto('/map/summer');
    await expect(page).toHaveURL(/\/album$/);
  });

  test('the back button leaves a game for the picker in one step', async ({ page }) => {
    await page.goto('/choose');
    await page.getByRole('button', { name: /^Kaalud - / }).click();
    await expect(page.getByTestId('game-bar')).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/choose$/);
    await expect(page.getByRole('button', { name: /^Kaalud - / })).toBeVisible();
    await expect(page).toHaveTitle('Lallipall: õppemängud lastele');
  });

  test('the back button closes an open window first, and one closed by hand holds nothing up', async ({
    page,
  }) => {
    await page.goto('/choose');
    await page.getByRole('button', { name: /^Kaalud - / }).click();
    await expect(page.getByTestId('game-bar')).toBeVisible();
    const menu = page.getByRole('dialog');
    for (const way of ['back', 'Escape', 'back', 'Escape']) {
      await page.getByRole('button', { name: 'Seaded' }).click();
      await expect(menu).toBeVisible();
      if (way === 'back') await page.goBack();
      else await page.keyboard.press(way);
      await expect(menu).toHaveCount(0);
      await expect(page.getByTestId('game-bar')).toBeVisible();
    }
    // Nor after a reload.
    await page.reload();
    await expect(page.getByTestId('game-bar')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/choose$/);
  });

  test('the back button closes a window over home', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('learner-chip').click();
    const window = page.getByRole('dialog', { name: 'Kes mängib?' });
    await expect(window).toBeVisible();
    await page.goBack();
    await expect(window).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Mängi: / })).toHaveCount(3);
  });

  test('balance_scale: a balanced scale records the answer in stats', async ({ page }) => {
    await page.goto('/games/balance-scale');

    await expect(page.locator('[data-weight]').first()).toBeVisible({ timeout: 10_000 });
    await loadKaalud(page, await kaaludAnswer(page));

    // Poll persisted zustand state for the stat increment, independent of transient UI animations.
    await page.waitForFunction(
      (storeKey) => {
        const raw = window.localStorage.getItem(storeKey);
        if (!raw) return false;
        try {
          const parsed = JSON.parse(raw) as {
            state?: {
              activeLearnerProfile?: {
                meta?: { stats?: { correctAnswers?: number; wrongAnswers?: number } };
              };
            };
          };
          const stats = parsed.state?.activeLearnerProfile?.meta?.stats;
          return (stats?.correctAnswers ?? 0) + (stats?.wrongAnswers ?? 0) > 0;
        } catch {
          return false;
        }
      },
      GAME_STORE_KEY,
      { timeout: 10_000 },
    );
  });
});
