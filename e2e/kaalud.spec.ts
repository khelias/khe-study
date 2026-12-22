import {
  expect,
  kaaludAnswer,
  learnerAtLevel,
  loadKaalud,
  seedForPlay,
  stepToLevel,
  test,
  type Page,
} from './fixtures';

const stage = (page: Page) => page.getByTestId('world-stage');
const letGo = (page: Page) => page.getByTestId('let-go');
const laid = (page: Page) => page.locator('[data-laid]');

async function openKaalud(page: Page, seed = 5): Promise<void> {
  await page.goto(`/study/games/balance-scale?seed=${seed}`);
  await expect(stage(page)).toHaveAttribute('data-ready', 'true', { timeout: 10_000 });
}

test.describe('Kaalud in the lit world', () => {
  test('a wrong load tips the scale, costs a life and stays to be mended', async ({ page }) => {
    await seedForPlay(page);
    await openKaalud(page);
    const lives = page.getByTestId('round-lives');
    await loadKaalud(page, (await kaaludAnswer(page)) + 1);
    const count = await laid(page).count();
    await letGo(page).click();
    await expect(lives).toHaveAccessibleName('Elusid alles: 2', { timeout: 5_000 });
    await expect(stage(page).getByRole('status')).toHaveText('Liiga raske');
    await expect(laid(page)).toHaveCount(count);
    await expect(letGo(page)).toBeDisabled();

    for (let left = count; left > 0; left--) await laid(page).first().click();
    await loadKaalud(page, await kaaludAnswer(page));
    await letGo(page).click();
    await expect(page.getByTestId('round-goal')).toContainText('1/8', {
      timeout: 5_000,
    });
    await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  });

  test('a round crosses the lake to its end screen with stars', async ({ page }) => {
    await seedForPlay(page);
    await openKaalud(page);
    let shown: string | null = null;
    const lakeLeft = () =>
      page
        .locator('.world-lake')
        .evaluate((el) =>
          Number(/translateX\((.+)px\)/.exec((el as HTMLElement).style.transform)?.[1]),
        );
    let lake = await lakeLeft();
    for (let task = 1; task <= 8; task++) {
      await expect.poll(() => stage(page).getAttribute('data-task')).not.toBe(shown);
      shown = await stage(page).getAttribute('data-task');
      await loadKaalud(page, await kaaludAnswer(page));
      await letGo(page).click();
      await expect(page.getByTestId('round-goal')).toContainText(`${task}/8`, {
        timeout: 5_000,
      });
      if (task < 8) {
        expect(await lakeLeft()).toBeLessThan(lake - 10);
        lake = await lakeLeft();
      }
    }
    const end = page.getByTestId('round-end');
    await expect(end.getByRole('heading', { name: 'Ring tehtud!' })).toBeVisible({
      timeout: 5_000,
    });
    await expect(end.getByText(/^Said \d+ täh/)).toBeVisible();
    await expect(end.getByText('Veel 2 ringi ja tuleb tase 2.')).toBeVisible();
  });

  test('level 12 lays every weight as a pair where level 11 lays one', async ({ page }) => {
    await seedForPlay(page, learnerAtLevel('balance_scale', 11, 12));
    await openKaalud(page, 3);
    await page.locator('[data-weight="1"]').click();
    await expect(laid(page)).toHaveCount(1);

    await stepToLevel(page, 12);
    await expect(laid(page)).toHaveCount(0);
    await page.locator('[data-weight="1"]').click();
    await expect(laid(page)).toHaveCount(2);
    await expect(page.getByText('Iga kaalu läheb kausile kaks')).toBeVisible();
  });
});

test('no weight shows before the pictures are in, and one that fails still plays', async ({
  page,
}) => {
  let fail = () => {};
  const held = new Promise<void>((resolve) => (fail = resolve));
  await page.route('**/weight-1.webp*', async (route) => {
    // The dev server also serves the picture's address as a module.
    if (route.request().resourceType() !== 'image') return route.fallback();
    await held;
    await route.abort();
  });
  await seedForPlay(page);
  await page.goto('/study/games/balance-scale?seed=5', { waitUntil: 'domcontentloaded' });
  await expect(stage(page)).toHaveAttribute('data-ready', 'false');
  await expect(page.locator('[data-weight]')).toHaveCount(0);
  fail();
  await expect(stage(page)).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('[data-weight="1"] [data-stand-in]')).toBeVisible();
  await page.locator('[data-weight="1"]').click();
  await expect(laid(page)).toHaveCount(1);
});

test('nothing swings or glides under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seedForPlay(page);
  await openKaalud(page);
  for (const moving of ['.world-lake', '.world-swing']) {
    const seconds = await page
      .locator(moving)
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
    expect(seconds).toBeLessThan(0.01);
  }
});

test('a tip leaves the weights and the button free', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await seedForPlay(page);
  await openKaalud(page);
  await page.locator('[data-tip] button').click();
  await expect(page.getByRole('button', { name: 'Sulge näpunäide' })).toBeVisible();
  await page.locator('[data-weight="1"]').click();
  await letGo(page).click({ timeout: 2_000 });
  await expect(stage(page).getByRole('status')).not.toBeEmpty({ timeout: 5_000 });
});

const SCREENS = [
  { width: 320, height: 568 },
  { width: 390, height: 664 },
  { width: 768, height: 1024 },
  { width: 844, height: 390 },
  { width: 1280, height: 800 },
];

/** The controls a finger cannot hit, because they are outside the screen or under another one. */
const missed = (page: Page) =>
  page.evaluate(() => {
    const controls = document.querySelectorAll<HTMLElement>(
      '[data-weight], [data-laid], [data-testid="let-go"], [data-testid^="paid-hint"], [data-tip] button',
    );
    return Array.from(controls)
      .filter((control) => {
        const { left, right, top, bottom } = control.getBoundingClientRect();
        const inside =
          left >= -1 && top >= 0 && right <= innerWidth + 1 && bottom <= innerHeight + 1;
        const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
        return !inside || !hit || !control.contains(hit);
      })
      .map((control) => control.getAttribute('aria-label') ?? control.textContent);
  });

// Level 10 has the most pieces: three known weights on one pan, one and the child's six on the other.
// Level 12 has the longest prompt, and lays two pieces per tap.
for (const { level, taps } of [
  { level: 10, taps: 6 },
  { level: 12, taps: 3 },
]) {
  test(`everything can be reached on every screen at level ${level}`, async ({ page }) => {
    const checkScreens = async (when: string) => {
      for (const viewport of SCREENS) {
        await page.setViewportSize(viewport);
        const screen = `${when}, ${viewport.width} by ${viewport.height}`;
        await expect.poll(() => missed(page), { message: screen }).toEqual([]);
        expect(await stage(page).evaluate((el) => el.scrollLeft + el.scrollTop), screen).toBe(0);
      }
    };
    await seedForPlay(page, learnerAtLevel('balance_scale', level, level));
    await openKaalud(page);
    await expect(page.locator('[data-weight]')).toHaveCount(4);
    await checkScreens('empty pan');
    for (let i = 0; i < taps; i++) await page.locator('[data-weight="1"]').click();
    await expect(laid(page)).toHaveCount(6);
    await checkScreens('full pan');
    await letGo(page).click();
    await expect(stage(page).getByRole('status')).toHaveText(/^Liiga /, { timeout: 5_000 });
    await checkScreens('tipped');
  });
}
