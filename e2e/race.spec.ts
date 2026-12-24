import { expect, SCREENS, seedForPlay, test, type Page } from './fixtures';

const SPRINT = '/study/games/multiplication-fact-drill-1-5?seed=3';
const sum = (page: Page) => page.getByTestId('race-sum');
const squirrel = (page: Page) => page.getByTestId('race-squirrel');

async function openRace(page: Page): Promise<void> {
  await page.goto(SPRINT);
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
}

const stone = (page: Page, correct: boolean) =>
  page.locator(`[data-testid="race-stone"][data-qa-correct="${correct}"]`);

test('right stones win the race, a wrong one sends the squirrel back', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await seedForPlay(page);
  await openRace(page);

  await expect(page.getByTestId('race-stone')).toHaveCount(3);
  await stone(page, true).click();
  await expect(squirrel(page)).toHaveAttribute('data-leaps', '1');
  await stone(page, false).first().click();
  await expect(stone(page, false).first()).toHaveAttribute('aria-disabled', 'true');
  await expect(squirrel(page)).toHaveAttribute('data-leaps', '0', { timeout: 4_000 });
  await expect(stone(page, true)).not.toHaveAttribute('aria-disabled', 'true');

  /** Which of the three has the answer, from the left. */
  const place = async () => {
    const right = await stone(page, true).boundingBox();
    const all = await Promise.all(
      [0, 1, 2].map((i) => page.getByTestId('race-stone').nth(i).boundingBox()),
    );
    return all.filter((one) => one!.x < right!.x).length;
  };
  for (let leap = 1; leap <= 30; leap++) {
    // By keys at first, then by touch.
    if (leap < 3) await page.keyboard.press(['ArrowLeft', 'ArrowUp', 'ArrowRight'][await place()]!);
    else await stone(page, true).click();
    await expect(squirrel(page)).toHaveAttribute('data-leaps', String(leap));
    if (leap === 3) {
      // The run of right answers is counted under the race's line.
      const line = await page.getByTestId('streak-line').boundingBox();
      const runner = await page.locator('[data-rival-line]').locator('span').first().boundingBox();
      expect(line!.y).toBeGreaterThan(runner!.y + runner!.height);
    }
    if ((await squirrel(page).getAttribute('data-over')) === 'won') break;
  }
  await expect(page.getByTestId('round-end')).toBeVisible({ timeout: 5_000 });
  await expect(page.getByTestId('round-end-race')).toContainText('Järgmisena jookseb sinuga');
});

test('the rival waits for the first answer, and wins from who does not answer', async ({
  page,
}) => {
  await page.clock.install();
  await seedForPlay(page);
  await openRace(page);
  const rival = page.getByTestId('race-rival');
  /** It runs up its lane. */
  const at = async () => (await rival.boundingBox())!.y;
  const start = await at();
  await page.clock.runFor(5_000);
  expect(await at()).toBe(start);

  await stone(page, true).click();
  await page.clock.runFor(1_000);
  const begun = await at();
  // The words follow the race while nobody answers, and an open tip stops it.
  await page.clock.runFor(24_000);
  expect(await at()).toBeLessThan(begun - 5);
  await expect(page.getByTestId('world-prompt')).toContainText('Ees on');
  await page.getByRole('button', { name: 'Ava näpunäide' }).click();
  await page.clock.runFor(500);
  const waits = await at();
  await page.clock.runFor(5_000);
  expect(await at()).toBe(waits);
  await stone(page, false).first().click();
  await page.clock.runFor(60_000);
  await expect(page.getByRole('heading', { name: 'Jooks läbi!' })).toBeVisible();
  await expect(page.getByTestId('round-end-race')).toContainText('Seekord oli kiirem');
});

test('the sum, the stones and the squirrel stay on every screen, apart from each other', async ({
  page,
}) => {
  await seedForPlay(page);
  await openRace(page);
  for (const size of SCREENS) {
    await page.setViewportSize(size);
    await expect
      .poll(async () => {
        const stones = await Promise.all(
          [0, 1, 2].map((column) => page.getByTestId('race-stone').nth(column).boundingBox()),
        );
        const boxes = [...stones, await sum(page).boundingBox()];
        const runner = await squirrel(page).locator('span').first().boundingBox();
        const inside = [...boxes, runner].every(
          (b) =>
            b &&
            b.x >= 0 &&
            b.y >= 0 &&
            b.x + b.width <= size.width + 1 &&
            b.y + b.height <= size.height + 1,
        );
        const s = boxes[3];
        const apart =
          runner &&
          s &&
          (runner.y >= s.y + s.height - 2 ||
            runner.x >= s.x + s.width ||
            runner.x + runner.width <= s.x);
        return `${inside && stones.every((one) => one!.height >= 44)} ${apart}`;
      }, `${size.width}x${size.height}`)
      .toBe('true true');
  }
});
