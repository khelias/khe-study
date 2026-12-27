import {
  checkEveryScreen,
  expect,
  learnerAtLevel,
  seedForPlay,
  status,
  test,
  type Page,
} from './fixtures';

const animal = (page: Page, id: string) =>
  page.locator(`[data-testid="choir-who"][data-who="${id}"]`);
const now = (page: Page) =>
  page.evaluate(() => {
    const { phase, turn, target } =
      document.querySelector<HTMLElement>('[data-testid="choir"]')?.dataset ?? {};
    return { phase, turn: Number(turn), target };
  });

async function open(page: Page, level: number, state: Record<string, unknown> = {}) {
  await seedForPlay(page, { ...learnerAtLevel('forest_choir', level), ...state });
  await page.goto('/study/games/forest-choir?seed=4');
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 20_000,
  });
}

/** Finds everyone the forest asks for until the choir is the child's own. */
async function playNight(page: Page, find: (id: string) => Promise<void>) {
  await expect
    .poll(
      async () => {
        const { phase, target } = await now(page);
        if ((phase === 'calls' || phase === 'less') && target) await find(target);
        return phase;
      },
      { timeout: 110_000, intervals: [250] },
    )
    .toBe('end');
}

test.describe('by touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('a night with a wrong touch ends as a choir of the child’s own', async ({ page }) => {
    test.setTimeout(150_000);
    await open(page, 7);
    const lives = page.getByTestId('round-lives');
    const { target } = await now(page);
    const wrong = page.locator(`[data-testid="choir-who"]:not([data-who="${target}"])`).last();
    await wrong.tap();
    await expect(lives).toHaveAccessibleName('Elusid alles: 2');

    await playNight(page, async (id) => {
      await animal(page, id).tap();
    });
    await expect(lives).toHaveAccessibleName('Elusid alles: 2');
    const mine = page.getByTestId('choir-who');
    await expect(mine.first()).toHaveAttribute('aria-pressed', 'true');
    // Those who came fly and walk to their places first.
    await expect(mine.first()).toBeVisible();
    await mine.first().tap();
    await expect(mine.first()).toHaveAttribute('aria-pressed', 'false');
    await page.getByTestId('choir-done').tap();
    await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Tehtud!', {
      timeout: 8_000,
    });
  });
});

test('without sound and with less motion it is played in words, from the keyboard', async ({
  page,
}) => {
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 5, { soundEnabled: false });
  await expect(status(page)).toContainText('keegi');
  await playNight(page, async (id) => {
    await animal(page, id).focus();
    await page.keyboard.press('Enter');
  });
  await page.getByTestId('choir-done').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Tehtud!', {
    timeout: 8_000,
  });
});

test('everyone in the dark can be touched on every screen', async ({ page }) => {
  await open(page, 13);
  await checkEveryScreen(page, '[data-testid="choir-who"]', 'the callers');
});
