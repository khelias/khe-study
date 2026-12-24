import {
  changeProblem,
  expect,
  learnerAtLevel,
  outOfReach,
  promptBox,
  SCREENS,
  seedForPlay,
  status,
  test,
  type Page,
} from './fixtures';

const board = (page: Page) => page.getByTestId('battlelearn-grid');
const prompt = (page: Page) => page.getByTestId('battlelearn-prompt');
const answer = (page: Page, correct: boolean) =>
  page
    .locator(`[data-testid^="battlelearn-answer-"][data-qa-correct="${correct}"]:enabled`)
    .first();
const square = (page: Page, holds: 'ship' | 'empty') =>
  page.locator(`[data-qa-cell-type="${holds}"]:enabled`).first();

/** Shoots the free cones away, a miss each, so that a question comes. */
async function missThree(page: Page): Promise<void> {
  for (const left of [2, 1]) {
    await square(page, 'empty').click();
    await expect(status(page)).toContainText(`Käbisid alles: ${left}`);
  }
  await square(page, 'empty').click();
  await expect(answer(page, true)).toBeVisible();
}

async function openShips(page: Page, seed = 4): Promise<void> {
  await page.goto(`/study/games/battlelearn?seed=${seed}`);
  await expect(board(page)).toBeVisible({ timeout: 10_000 });
}

test('three cones are free, a wrong answer costs a life, a right one gives cones, and the last ship ends the round', async ({
  page,
}) => {
  await seedForPlay(page);
  await openShips(page);
  const lives = page.getByTestId('round-lives');

  await expect(page.locator('[data-testid^="battlelearn-answer-"]')).toHaveCount(0);
  await missThree(page);
  await answer(page, false).click();
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  await answer(page, true).click();
  await expect(prompt(page)).toHaveText('Kuhu lased?');
  await expect(status(page)).toContainText('Käbisid alles: 3');

  // A miss uses a cone and no life; a hit uses none.
  await square(page, 'empty').click();
  await expect(status(page)).toContainText('Käbisid alles: 2');
  await square(page, 'ship').click();
  await expect(status(page)).toContainText('tabamus');
  await expect(status(page)).toContainText('Käbisid alles: 2');
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  await square(page, 'ship').click();

  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Ring tehtud!', {
    timeout: 5_000,
  });
});

test('three misses bring the next question', async ({ page }) => {
  await seedForPlay(page);
  await openShips(page);
  await expect(prompt(page)).toHaveText('Kuhu lased?');
  await missThree(page);
  await expect(prompt(page)).not.toHaveText('Kuhu lased?');
  await answer(page, true).click();
  await missThree(page);
  await expect(prompt(page)).not.toHaveText('Kuhu lased?');
});

/** The longest one the packs give. */
const LONGEST = 'Pilet maksab 10 eurot. Siil ostab 10 ja annab 200 eurot. Mitu saab ta tagasi?';
const CONTROLS =
  '[data-testid^="battlelearn-answer-"], [data-testid="hint-lamp"], [data-tip] button';
const SQUARES = '[data-testid^="battlelearn-cell-"], [data-testid="hint-lamp"], [data-tip] button';

test('the biggest board can be reached on every screen, answering and shooting', async ({
  page,
}) => {
  await seedForPlay(page, { ...learnerAtLevel('battlelearn', 20, 20), stars: 9 });
  await openShips(page);
  await expect(page.locator('[data-testid^="battlelearn-cell-"]')).toHaveCount(49);
  await changeProblem(page, {
    cones: 0,
    question: { prompt: LONGEST, options: ['A1', 'B2', 'C3', 'D4'], correctIndex: 1 },
  });
  await expect(prompt(page)).toHaveText(LONGEST);
  for (const viewport of SCREENS) {
    await page.setViewportSize(viewport);
    await expect
      .poll(() => outOfReach(page, CONTROLS), { message: `answering ${viewport.width}` })
      .toEqual([]);
    // The board moves to its place a moment after the screen changes.
    await expect(async () => {
      const { bottom, covered, cut } = await promptBox(page);
      expect({ covered, cut }, `the question at ${viewport.width}`).toEqual({
        covered: false,
        cut: false,
      });
      const top = await page
        .locator('.lake-label')
        .first()
        .evaluate((el) => el.getBoundingClientRect().top);
      // On its side a phone has the question beside the board.
      if (viewport.height > 460)
        expect(bottom, `over the letters at ${viewport.width}`).toBeLessThan(top);
    }).toPass({ timeout: 5_000 });
  }
  await answer(page, true).click();
  await expect(prompt(page)).toHaveText('Kuhu lased?');
  for (const viewport of SCREENS) {
    await page.setViewportSize(viewport);
    await expect
      .poll(() => outOfReach(page, SQUARES), { message: `shooting ${viewport.width}` })
      .toEqual([]);
    const width = await square(page, 'empty').evaluate((el) => el.getBoundingClientRect().width);
    expect(width).toBeGreaterThanOrEqual(38);
  }
});
