import { expect, seedForPlay, test } from './fixtures';

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [844, 390],
  [768, 1024],
  [1280, 800],
] as const) {
  test.describe(`the game screen at ${width}x${height}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height });
      await seedForPlay(page);
    });

    test('one bar holds the way home, a dot per task, the lives and the menu', async ({ page }) => {
      await page.goto('/study/games/letter-match?seed=4');
      const bar = page.getByTestId('game-bar');
      await expect(bar).toBeVisible({ timeout: 10_000 });
      expect((await bar.boundingBox())?.height ?? Infinity).toBeLessThanOrEqual(64);
      expect(await bar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await expect(page.getByTestId('round-lives')).toBeVisible();
      const goal = await page.getByTestId('round-goal').boundingBox();
      const dots = await page
        .getByTestId('round-goal')
        .locator('[data-dot]')
        .evaluateAll((all) =>
          all.map((dot) => {
            const { width, right } = dot.getBoundingClientRect();
            return { width, right };
          }),
        );
      expect(dots).toHaveLength(8);
      for (const dot of dots) {
        expect(dot.width).toBeGreaterThan(3);
        expect(dot.right).toBeLessThanOrEqual((goal?.x ?? 0) + (goal?.width ?? 0));
      }
      await expect(page.getByRole('img', { name: /^Tähed \d+$/ })).toHaveCount(width < 480 ? 0 : 1);
    });

    test('the menu holds sound, help and level, and gives the game back', async ({ page }) => {
      await page.goto('/study/games/letter-match?seed=4');
      await page.getByRole('button', { name: 'Seaded' }).click({ timeout: 10_000 });
      const menu = page.getByRole('dialog', { name: 'Tähedetektiiv' });
      await expect(menu.getByRole('switch', { name: 'Heli' })).toBeVisible();
      await expect(menu.getByRole('button', { name: /^Muuda taset: \d+$/ })).toBeVisible();
      await expect(menu.getByRole('button', { name: 'Kuidas mängida' })).toBeVisible();
      const parent = menu.getByRole('link', { name: 'Lapsevanemale' });
      await parent.scrollIntoViewIfNeeded();
      const box = await parent.boundingBox();
      expect((box?.y ?? Infinity) + (box?.height ?? 0)).toBeLessThanOrEqual(height + 1);
      await menu.getByRole('button', { name: 'Mängi edasi' }).click();
      await expect(menu).toHaveCount(0);
    });
  });
}

// The bar's other shapes: a strip, a clock's long name and an objective of the game's own.
test('the bar, the first help and a tip fit the narrowest phone in every shape', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await seedForPlay(page);
  for (const slug of ['battlelearn', 'addition-fact-drill-within-20', 'unit-conversion']) {
    await page.goto(`/study/games/${slug}?seed=4`);
    const bar = page.getByTestId('game-bar');
    await expect(bar).toBeVisible({ timeout: 10_000 });
    expect(await bar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.getByRole('button', { name: 'Seaded' }).click();
    await page.getByRole('button', { name: 'Kuidas mängida' }).click();
    const help = await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Mängi' })
      .boundingBox();
    expect((help?.y ?? Infinity) + (help?.height ?? 0)).toBeLessThanOrEqual(568);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
});

test('the statistics question waits until the child is out of the game', async ({ page }) => {
  await seedForPlay(page);
  await page.goto('/study/games/letter-match?seed=4');
  await expect(page.getByTestId('game-bar')).toBeVisible({ timeout: 10_000 });
  // As khe-sites' script puts it there, which `fixtures.ts` stubs.
  await page.evaluate(() => {
    const question = document.createElement('section');
    question.className = 'khe-analytics-consent';
    question.textContent = 'Kas lubad statistikat?';
    document.body.append(question);
  });
  await expect(page.getByText('Kas lubad statistikat?')).toBeHidden();
  await page.getByTestId('game-bar').getByRole('button').first().click();
  await expect(page.getByTestId('game-bar')).toBeHidden();
  await expect(page.getByText('Kas lubad statistikat?')).toBeVisible();
});
