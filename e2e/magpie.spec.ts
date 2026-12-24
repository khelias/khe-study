import {
  checkEveryScreen,
  changeProblem,
  expect,
  learnerAtLevel,
  seedForPlay,
  test,
  type Page,
} from './fixtures';

const heap = (page: Page, correct: boolean) =>
  page.locator(`[data-testid^="race-"][data-qa-correct="${correct}"]:enabled`).first();

async function openRace(page: Page, seed = 3): Promise<void> {
  await page.goto(`/study/games/compare-sizes?seed=${seed}`);
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
}

test('a wrong heap costs a life, a late one does not, and the hoards are counted at the end', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await seedForPlay(page);
  await openRace(page);
  const lives = page.getByTestId('round-lives');
  const status = page.getByTestId('world-stage').getByRole('status');

  await expect(status).toContainText('Harakas jõudis ette!', { timeout: 20_000 });
  await expect(lives).toHaveAccessibleName('Elusid alles: 3');
  await heap(page, false).click();
  await expect(status).toContainText('Suurema sai harakas.');
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');

  for (let right = 1; right <= 8; right++) {
    // The next pair is another one, even when its bigger heap is on the same side.
    await expect(status).toHaveText('', { timeout: 10_000 });
    await heap(page, true).click({ timeout: 10_000 });
    await expect(status).not.toHaveText('');
  }
  await expect(page.getByTestId('race-child')).toBeVisible({ timeout: 5_000 });
  await expect(status).toContainText(/Sinul \d+, harakal \d+/, { timeout: 5_000 });
  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Ring tehtud!', {
    timeout: 5_000,
  });
});

const CONTROLS = '[data-testid^="race-"]:is(button), [data-testid="hint-lamp"], [data-tip] button';

test('the heaps, the word for equal, the hint and the tip can be reached on every screen', async ({
  page,
}) => {
  await seedForPlay(page, { ...learnerAtLevel('compare_sizes', 12, 12), stars: 9 });
  await openRace(page);
  // The longest sums there are, and a magpie that takes its time.
  await changeProblem(page, {
    uid: 'sums',
    pairs: Array.from({ length: 2 }, () => ({
      left: 20,
      right: 19,
      faces: ['10 + 10', '10 + 9'],
      long: 100,
    })),
  });
  await checkEveryScreen(page, CONTROLS, 'the heaps');
});
