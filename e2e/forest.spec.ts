import {
  checkEveryScreen,
  expect,
  learnerProfile,
  seedForPlay,
  status,
  test,
  type Page,
} from './fixtures';

const card = (page: Page, correct: boolean) =>
  page.locator(`[data-testid="forest-card"][data-qa-correct="${correct}"]:not([disabled])`).first();

/** A learner whose forest is `forest`, on a June noon. */
async function openForest(page: Page, level: number, forest?: object): Promise<void> {
  await page.clock.install({ time: new Date('2026-06-10T12:00:00') });
  const base = learnerProfile();
  const learner = {
    ...base,
    meta: { ...base.meta, stars: 9 },
    ...(forest && { forest }),
    mechanicPreference: {
      own_forest: {
        mechanicId: 'own_forest',
        difficulty: level,
        highestLevel: level,
        roundsReached: 0,
        lastUpdatedAt: 0,
      },
    },
  };
  await seedForPlay(
    page,
    { learners: [learner], activeLearnerId: learner.id, activeLearnerProfile: learner },
    { once: true },
  );
  await page.goto('/study/games/own-forest?seed=3');
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
}

const goOn = (page: Page) => page.getByTestId('forest-next').click({ force: true });

test('an animal moves in, and is there the next time', async ({ page }) => {
  test.setTimeout(90_000);
  await openForest(page, 1);
  const lives = page.getByTestId('round-lives');
  await expect(status(page)).toContainText(/Kes siin käis|Kes selle jättis/);
  await card(page, false).click();
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  await card(page, true).click();
  await expect(status(page)).toContainText('See oli');
  await expect(status(page)).toContainText('Kus elab', { timeout: 5_000 });
  await card(page, true).click();
  await expect(page.locator('[data-stands]')).toHaveCount(1);
  // One that eats another brings that one first.
  for (let answered = 2; answered < 5; answered++) {
    await expect(card(page, true)).toBeEnabled({ timeout: 8_000 });
    await card(page, true).click();
    const next = page.getByTestId('forest-next');
    await expect(next.or(card(page, true)).or(page.getByTestId('round-end')).first()).toBeVisible({
      timeout: 8_000,
    });
    if (await next.isVisible()) await goOn(page);
  }
  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Ring tehtud!', {
    timeout: 12_000,
  });
  await page.reload();
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
  await expect(page.getByTestId('forest-resident').first()).toBeAttached();
});

const THINGS = ['spruce', 'oldtree', 'hazel', 'stump', 'leaves', 'pond', 'aspens', 'birches'];
const MORE_THINGS = ['berries', 'meadow', 'mound', 'stones', 'windthrow'];
const HOMES = Object.fromEntries(
  ['mouse', 'squirrel', 'rabbit', 'woodpecker', 'fox', 'beaver', 'moose', 'frog', 'hedgehog'].map(
    (animal) => [animal, '2026-06-01'],
  ),
);

test('the cards, the book and the lamp can be reached on every screen', async ({ page }) => {
  const forest = { things: [...THINGS, ...MORE_THINGS], homes: HOMES };
  await openForest(page, 5, { ...forest, guests: [{ id: 'flying-squirrel', step: 'home' }] });
  await expect(status(page)).toContainText('Lendorav elab rähni raiutud vanas õõnsuses.');
  await checkEveryScreen(
    page,
    '[data-testid="forest-card"], [data-testid="forest-book"], [data-testid="hint-lamp"]',
    'the longest question',
  );
});

test('the book tells of an animal, and closes', async ({ page }) => {
  await openForest(page, 1, { things: THINGS, homes: HOMES, guests: [] });
  await page.getByTestId('forest-book').click();
  const book = page.getByRole('dialog');
  await expect(book.getByTestId('forest-book-animal')).toHaveCount(16);
  await book.getByRole('button', { name: 'Põder' }).click();
  await expect(book).toContainText('Põdrale meeldib niiske mets vee lähedal.');
  await book.getByRole('button', { name: 'Tagasi' }).click();
  await book.getByRole('button', { name: 'Sulge' }).click();
  await expect(book).toBeHidden();
});
