import { test, expect, kaaludAnswer, loadKaalud, seedStore } from './fixtures';

/** The shell from its pages into a game and back, and an answer that is recorded. */

const GAME_STORE_KEY = 'smart_adv_v45_pro';

test.beforeEach(({ page }) => seedStore(page));

test.describe('smart games — smoke', () => {
  test("home shows the path's games, and the picker lists the games", async ({ page }) => {
    await page.goto('/study/');
    await expect(page).toHaveTitle('Lallipall | KHE Games');
    await expect(page.getByRole('heading', { name: 'Lallipall' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Mängi: / })).toHaveCount(3);
    await page.getByRole('link', { name: 'Kõik mängud' }).click();
    await expect(page.getByRole('button', { name: /^Silbimeister - / })).toBeVisible();
  });

  test('clicking a game card navigates to game route and shows game UI', async ({ page }) => {
    await page.goto('/study/choose');

    await page.getByRole('button', { name: /^Kaalud - / }).click();

    // Route changed to /games/<slug>, and the tab names the game.
    await expect(page).toHaveURL(/\/study\/games\/balance-scale/);
    await expect(page).toHaveTitle('Kaalud | Lallipall');

    await expect(page.getByTestId('game-bar')).toBeVisible();
  });

  test('the old address of a full camp still leads somewhere', async ({ page }) => {
    await page.goto('/study/map/summer');
    await expect(page).toHaveURL(/\/study\/album$/);
  });

  test('the back button leaves a game for the picker in one step', async ({ page }) => {
    await page.goto('/study/choose');
    await page.getByRole('button', { name: /^Kaalud - / }).click();
    await expect(page.getByTestId('game-bar')).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/study\/choose$/);
    await expect(page.getByRole('button', { name: /^Kaalud - / })).toBeVisible();
    await expect(page).toHaveTitle('Lallipall | KHE Games');
  });

  test('balance_scale: a balanced scale records the answer in stats', async ({ page }) => {
    await page.goto('/study/games/balance-scale');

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
