import {
  changeProblem,
  expect,
  learnerAtLevel,
  outOfReach,
  promptBox,
  SCREENS,
  seedForPlay,
  test,
  type Page,
} from './fixtures';

async function openTrain(page: Page): Promise<void> {
  await page.goto('/study/games/pattern?seed=5');
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
}

const cars = (page: Page) => page.getByTestId('train-car');
const singer = (page: Page, who: string) => page.locator(`[data-qa-who="${who}"]`);
const go = (page: Page) => page.getByTestId('train-go');
/** The phase, and the right singers or the car the magpie swapped. */
const now = async (page: Page) =>
  ((await page.locator('[data-qa-goal]').getAttribute('data-qa-goal')) ?? '').split(' ');
const waitFor = (page: Page, phase: string) =>
  expect.poll(async () => (await now(page))[0], { timeout: 15_000 }).toBe(phase);

async function fill(page: Page, choose = (right: string[], car: number) => right[car]!) {
  const right = (await now(page))[1]!.split(',');
  for (let car = 0; car < right.length; car++) {
    const label = await cars(page).nth(car).getAttribute('aria-label');
    if (label?.endsWith('on tühi')) await singer(page, choose(right, car)).click();
  }
}

test('a wrong singer costs a life, and seven trains with a song between them end the round', async ({
  page,
}) => {
  test.setTimeout(150_000);
  await seedForPlay(page, learnerAtLevel('pattern', 3, 3));
  await openTrain(page);
  const lives = page.getByTestId('round-lives');
  const status = page.getByTestId('world-stage').getByRole('status');
  const done = page.getByTestId('round-goal').locator('.bg-study');

  await expect(status).toContainText('Kuula laulu!');
  await fill(page, (right, car) => right.find((who) => who !== right[car])!);
  await go(page).click();
  await expect(status).toHaveText('Laul läks sassi!', { timeout: 10_000 });
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  await waitFor(page, 'seat');

  for (let train = 1; train <= 4; train++) {
    await fill(page);
    await go(page).click();
    await expect(done).toHaveCount(train, { timeout: 15_000 });
    if (train < 4) await waitFor(page, 'listen');
  }
  await expect(status).toHaveText('Tee oma laul!');
  await singer(page, 'owl').click();
  await go(page).click();
  await waitFor(page, 'ride');
  await waitFor(page, 'seat');
  await page.getByTestId('train-on').click();

  for (let train = 5; train <= 7; train++) {
    await waitFor(page, 'find');
    const bad = Number((await now(page))[1]);
    await cars(page).nth(bad).click();
    await expect(done).toHaveCount(train);
  }
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Ring tehtud!', {
    timeout: 6_000,
  });
});

const CONTROLS = '[data-testid^="train-"]:not(div), [data-testid^="paid-hint"], [data-tip] button';

test('every car, singer and button can be reached on every screen', async ({ page }) => {
  await seedForPlay(page, { ...learnerAtLevel('pattern', 5, 5), stars: 9 });
  await openTrain(page);
  const right = ['bear', 'duck', 'owl', 'mouse', 'bear', 'duck', 'owl', 'mouse'];
  await changeProblem(page, {
    uid: 'four',
    tasks: [{ kind: 'fill', right, empty: [0, 1, 2, 3, 4] }],
  });
  await expect(page.getByTestId('train-singer')).toHaveCount(4);
  for (const viewport of SCREENS) {
    await page.setViewportSize(viewport);
    await expect
      .poll(() => outOfReach(page, CONTROLS, 44), { message: `${viewport.width}` })
      .toEqual([]);
    const { covered, cut } = await promptBox(page);
    expect({ covered, cut }, `the prompt at ${viewport.width}`).toEqual({
      covered: false,
      cut: false,
    });
  }
});
