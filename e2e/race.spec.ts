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

const answerOf = async (page: Page) => (await sum(page).getAttribute('data-qa-answer')) ?? '';
async function press(page: Page, digits: string): Promise<void> {
  for (const digit of digits) await page.getByRole('button', { name: digit, exact: true }).click();
}

test('right answers win the race, a wrong one makes the squirrel stumble', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await seedForPlay(page);
  await openRace(page);

  const answer = await answerOf(page);
  await press(page, answer === '4' ? '5' : answer.length === 1 ? '4' : '99');
  await expect(squirrel(page)).toHaveAttribute('data-leaps', '0');
  await expect(sum(page)).toContainText(answer);
  await expect(sum(page).locator('s')).toHaveCount(0, { timeout: 4_000 });

  for (let leap = 1; leap <= 30; leap++) {
    await press(page, await answerOf(page));
    await expect(squirrel(page)).toHaveAttribute('data-leaps', String(leap));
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
  const start = await rival.boundingBox();
  await page.clock.runFor(5_000);
  expect((await rival.boundingBox())?.x).toBe(start?.x);

  await press(page, await answerOf(page));
  await page.clock.runFor(5_000);
  expect((await rival.boundingBox())!.x).toBeGreaterThan(start!.x + 5);
  // The words follow the race while nobody answers, and an open tip stops it.
  await page.clock.runFor(20_000);
  await expect(page.getByTestId('world-prompt')).toContainText('Ees on');
  await page.getByRole('button', { name: 'Ava näpunäide' }).click();
  await page.clock.runFor(500);
  const waits = (await rival.boundingBox())!.x;
  await page.clock.runFor(5_000);
  expect((await rival.boundingBox())!.x).toBe(waits);
  await press(page, '1');
  await page.clock.runFor(60_000);
  await expect(page.getByRole('heading', { name: 'Jooks läbi!' })).toBeVisible();
  await expect(page.getByTestId('round-end-race')).toContainText('Seekord oli kiirem');
});

test('the path and the keys stay on every screen, apart from each other', async ({ page }) => {
  await seedForPlay(page);
  await openRace(page);
  for (const size of SCREENS) {
    await page.setViewportSize(size);
    await expect
      .poll(async () => {
        const keys = await Promise.all(
          ['1', '9', '0'].map((name) =>
            page.getByRole('button', { name, exact: true }).boundingBox(),
          ),
        );
        const boxes = [...keys, await sum(page).boundingBox()];
        const runner = await squirrel(page).locator('img').boundingBox();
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
          runner && s && (runner.y + runner.height <= s.y + 2 || runner.x + runner.width <= s.x);
        return `${inside && keys.every((k) => k!.height >= 44)} ${apart}`;
      }, `${size.width}x${size.height}`)
      .toBe('true true');
  }
});
