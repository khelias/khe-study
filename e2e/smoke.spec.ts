import { test, expect } from './fixtures';

/** The shell from its pages into a game and back, and an answer that is recorded. */

const GAME_STORE_KEY = 'smart_adv_v45_pro';
const LOCALE_STORAGE_KEY = 'app_locale';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    ({ storeKey, localeKey }: { storeKey: string; localeKey: string }) => {
      window.localStorage.setItem(
        storeKey,
        JSON.stringify({ state: { hasSeenTutorial: true }, version: 0 }),
      );
      window.localStorage.setItem(localeKey, 'et');
    },
    { storeKey: GAME_STORE_KEY, localeKey: LOCALE_STORAGE_KEY },
  );
});

test.describe('smart games — smoke', () => {
  test("home shows today's path, and the picker lists the games", async ({ page }) => {
    await page.goto('/study/');
    await expect(page).toHaveTitle('Nupukas | KHE Games');
    await expect(page.getByRole('heading', { name: 'Tänane rada' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Mängi: / })).toBeVisible();
    await page.getByRole('link', { name: 'Vali ise' }).click();
    await expect(page.getByRole('button', { name: /^Silbimeister - / })).toBeVisible();
  });

  test('clicking a game card navigates to game route and shows game UI', async ({ page }) => {
    await page.goto('/study/choose');

    await page.getByRole('button', { name: /^Kaalud - / }).click();

    // Route changed to /games/<slug>, and the tab names the game.
    await expect(page).toHaveURL(/\/study\/games\/balance-scale/);
    await expect(page).toHaveTitle('Kaalud | Nupukas');

    await expect(page.getByTestId('game-bar')).toBeVisible();
  });

  test('the back button leaves a game for the picker in one step', async ({ page }) => {
    await page.goto('/study/choose');
    await page.getByRole('button', { name: /^Kaalud - / }).click();
    await expect(page.getByTestId('game-bar')).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/study\/choose$/);
    await expect(page.getByRole('button', { name: /^Kaalud - / })).toBeVisible();
    await expect(page).toHaveTitle('Nupukas | KHE Games');
  });

  test('balance_scale: letting go of the scale records the attempt in stats', async ({ page }) => {
    await page.goto('/study/games/balance-scale');

    const weight = page.locator('[data-weight]').first();
    await expect(weight).toBeVisible({ timeout: 10_000 });

    // Any load will do. Whether it balances or not, the engine calls recordAnswer
    // which increments stats.correctAnswers or stats.wrongAnswers. We only care
    // that the answer-handling path runs end-to-end.
    await weight.click();
    await page.getByTestId('let-go').click();

    // Poll persisted zustand state for the stat increment. Keeps the assertion
    // independent of RNG (we don't know whether the click was correct) and
    // independent of transient UI animations.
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
