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
  page
    .locator(`[data-testid="hide-heap"][data-qa-correct="${correct}"][aria-disabled="false"]`)
    .first();

async function openMeadow(page: Page): Promise<void> {
  await page.goto('/study/games/sentence-logic?seed=3');
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
}

test('a wrong heap costs a life, five are found, and the fox passes by three times', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await seedForPlay(page);
  await openMeadow(page);
  // At the first levels the place is a picture, and the words are for a screen reader.
  await expect(page.locator('[data-place]')).toBeVisible();
  await expect(page.getByTestId('hide-prompt')).toHaveText('');
  const lives = page.getByTestId('round-lives');
  const status = page.getByTestId('world-stage').getByRole('status');

  await heap(page, false).click();
  await expect(status).toContainText('Mina olen');
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  for (let found = 1; found <= 5; found++) {
    await heap(page, true).click({ timeout: 10_000 });
    await expect(status).toContainText('Siin ma olen!');
  }
  for (let hidden = 1; hidden <= 3; hidden++) {
    await expect(status).toContainText('Peida orav mujale.', { timeout: 10_000 });
    await heap(page, true).click();
    await expect(status).toHaveText('Rebane ei leidnud oravat!', { timeout: 15_000 });
  }
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Ring tehtud!', {
    timeout: 5_000,
  });
});

const CONTROLS = '[data-testid="hide-heap"], [data-testid="hint-lamp"], [data-tip] button';

test('every heap, the hint and the tip can be reached on every screen', async ({ page }) => {
  await seedForPlay(page, { ...learnerAtLevel('sentence_logic', 9, 9), stars: 9 });
  await openMeadow(page);
  // The longest clue, with a heap at every edge of the meadow.
  await changeProblem(page, {
    uid: 'edges',
    animals: ['owl', 'frog', 'duck', 'bear', 'snail', 'mouse', 'rabbit', 'rooster'],
    seek: {
      heaps: [
        { thing: 'toadstool', way: 'behind' },
        { thing: 'tree', way: 'behind' },
        { thing: 'tree', way: 'under' },
        { thing: 'house', way: 'front' },
        { thing: 'rock', way: 'on' },
        { thing: 'rock', way: 'front' },
        { thing: 'rock', way: 'between', other: 'stump' },
        { thing: 'toadstool', way: 'front' },
      ],
      clues: [{ heap: 0, not: ['tree', 'house'] }],
    },
  });
  await checkEveryScreen(page, CONTROLS, 'the clue');
  // The longest tale.
  await changeProblem(page, {
    seek: {
      heaps: [
        { thing: 'rock', way: 'between', other: 'stump' },
        { thing: 'toadstool', way: 'beside' },
        { thing: 'tree', way: 'behind' },
        { thing: 'house', way: 'front' },
      ],
      clues: [{ heap: 0, tale: { kind: 'follow', other: 1 } }],
    },
  });
  await expect(page.getByTestId('hide-prompt')).toContainText('Leia');
  await checkEveryScreen(page, CONTROLS, 'the tale and its picture');
  await changeProblem(page, { tells: 'words' });
  await expect(page.locator('[data-place]')).toHaveCount(0);
  await checkEveryScreen(page, CONTROLS, 'the tale');
});
