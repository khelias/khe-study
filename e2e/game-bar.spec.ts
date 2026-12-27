import { expect, goHome, seedForPlay, test } from './fixtures';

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

    test('one bar holds the menu, a dot per task and the lives', async ({ page }) => {
      await page.goto('/study/games/letter-match?seed=4');
      const bar = page.getByTestId('game-bar');
      await expect(bar).toBeVisible({ timeout: 10_000 });
      expect((await bar.boundingBox())?.height ?? Infinity).toBeLessThanOrEqual(
        width >= 768 && height >= 600 ? 76 : 64,
      );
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

    test('the menu holds sound, help, level and the way home, and gives the game back', async ({
      page,
    }) => {
      await page.goto('/study/games/letter-match?seed=4');
      await page.getByRole('button', { name: 'Seaded' }).click({ timeout: 10_000 });
      const menu = page.getByRole('dialog', { name: 'Tähedetektiiv' });
      await expect(menu.getByRole('switch', { name: 'Heli' })).toBeVisible();
      await expect(menu.getByRole('button', { name: /^Muuda taset: \d+$/ })).toBeVisible();
      await expect(menu.getByRole('button', { name: 'Mängu reeglid' })).toBeVisible();
      await expect(menu.getByRole('button', { name: 'Välju mängust' })).toBeVisible();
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
    await page.getByRole('button', { name: 'Mängu reeglid' }).click();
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

test('the statistics question is asked on home only and covers nothing there', async ({ page }) => {
  await seedForPlay(page);
  await page.goto('/study/games/letter-match?seed=4');
  await expect(page.getByTestId('game-bar')).toBeVisible({ timeout: 10_000 });
  // As khe-sites' script puts it there, which `fixtures.ts` stubs.
  await page.addStyleTag({
    content: `.khe-analytics-consent { position: fixed; left: 50%; bottom: 1rem; z-index: 10000;
      width: min(318px, 100vw - 2rem); height: 54px; transform: translateX(-50%); }`,
  });
  await page.evaluate(() => {
    const question = document.createElement('section');
    question.className = 'khe-analytics-consent';
    question.textContent = 'Kas lubad statistikat?';
    document.body.append(question);
  });
  await expect(page.getByText('Kas lubad statistikat?')).toBeHidden();
  await goHome(page);
  await expect(page.getByTestId('game-bar')).toBeHidden();
  for (const size of [
    { width: 320, height: 568 },
    { width: 375, height: 667 },
    { width: 844, height: 390 },
    { width: 932, height: 430 },
    { width: 1024, height: 768 },
  ]) {
    await page.setViewportSize(size);
    await expect(page.getByText('Kas lubad statistikat?')).toBeVisible();
    const covered = () =>
      page.evaluate(() => {
        const question = document.querySelector('.khe-analytics-consent')!.getBoundingClientRect();
        // It lies over the camp until it is answered, and the animals there are only for fun.
        const parts = 'h1, a, button:not([data-camp-touch]), [data-testid^="path-slot-"] > *';
        return Array.from(document.querySelectorAll<HTMLElement>(parts))
          .filter((part) => {
            const box = part.getBoundingClientRect();
            return (
              box.width > 1 &&
              getComputedStyle(part).visibility === 'visible' &&
              box.left < question.right &&
              box.right > question.left &&
              box.top < question.bottom &&
              box.bottom > question.top
            );
          })
          .map((part) => part.textContent || part.ariaLabel);
      });
    // The layout meets the new screen a frame later.
    await expect.poll(covered).toEqual([]);
  }
  await page.getByRole('link', { name: 'Kõik mängud' }).click();
  await expect(page.getByRole('heading', { name: 'Kõik mängud' })).toBeVisible();
  await expect(page.getByText('Kas lubad statistikat?')).toBeHidden();
});
