import {
  changeProblem,
  expect,
  learnerAtLevel,
  outOfReach,
  promptBox,
  SCREENS,
  seedForPlay,
  stepToLevel,
  taskKey,
  test,
  type Page,
} from './fixtures';

async function openBridge(page: Page): Promise<void> {
  await page.goto('/study/games/unit-conversion?seed=5');
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
}

const pieces = (page: Page) => page.getByTestId('bridge-piece');
/** The sizes on the shore and what they have to come to. */
const task = async (page: Page) => ({
  goal: Number(await page.locator('[data-qa-goal]').getAttribute('data-qa-goal')),
  sizes: await pieces(page).evaluateAll((all) =>
    (all as HTMLElement[]).map(({ dataset }) => Number(dataset.qaSize)),
  ),
});
/** Which of the round's tasks it is, whatever trip of a herd. */
const turnOf = async (page: Page) => (await taskKey(page))?.split(' ')[1];
/** The fewest pieces whose sum is as `wanted` says. */
function choose(sizes: number[], wanted: (sum: number) => boolean): number[] {
  return Array.from({ length: 2 ** sizes.length }, (_, some) =>
    sizes.flatMap((_size, i) => (some & (1 << i) ? [i] : [])),
  )
    .filter((taken) => taken.length > 0 && wanted(taken.reduce((sum, i) => sum + sizes[i]!, 0)))
    .sort((a, b) => a.length - b.length)[0]!;
}
const take = async (page: Page, taken: number[]) => {
  for (const i of taken) await pieces(page).nth(i).click();
};

test('a log too long costs a life, and five gaps and three loads end the round', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await seedForPlay(page, learnerAtLevel('unit_conversion', 4, 4));
  await openBridge(page);
  const lives = page.getByTestId('round-lives');
  const status = page.getByTestId('world-stage').getByRole('status');

  const first = await task(page);
  await take(
    page,
    choose(first.sizes, (sum) => sum > first.goal),
  );
  await expect(status).toContainText('liiga pikk!');
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  await expect(status).toContainText('Ehita täpselt nii pikk sild!', { timeout: 5_000 });
  // What was laid before the log that fell is still there.
  for (const laid of await page.locator('[data-testid=bridge-piece][aria-pressed=true]').all()) {
    await laid.click();
  }

  for (let done = 1; done <= 8; done++) {
    const now = await taskKey(page);
    const turn = await turnOf(page);
    const { goal, sizes } = await task(page);
    const go = page.getByTestId('bridge-go');
    if (await go.count()) {
      const all = sizes.reduce((sum, size) => sum + size, 0);
      await take(
        page,
        choose(sizes, (sum) => sum <= goal && all - sum <= goal),
      );
      await go.click();
      await expect.poll(() => taskKey(page)).not.toBe(now);
      await take(
        page,
        (await task(page)).sizes.map((_, i) => i),
      );
      await go.click();
    } else {
      await take(
        page,
        choose(sizes, (sum) => sum === goal),
      );
    }
    await expect(page.getByTestId('round-goal').locator('.bg-study')).toHaveCount(done);
    if (done < 8) await expect.poll(() => turnOf(page), { timeout: 8_000 }).not.toBe(turn);
  }
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Ring tehtud!', {
    timeout: 5_000,
  });
});

test('kilometres come at level 11', async ({ page }) => {
  await seedForPlay(page, learnerAtLevel('unit_conversion', 10, 11));
  await openBridge(page);
  const kilometres = () =>
    page.evaluate(async () => {
      const path = '/study/src/stores/playSessionStore.ts';
      const { usePlaySessionStore } = (await import(/* @vite-ignore */ path)) as {
        usePlaySessionStore: { getState: () => { problem: object } };
      };
      return JSON.stringify(usePlaySessionStore.getState().problem).includes('"km"');
    });
  expect(await kilometres()).toBe(false);
  await stepToLevel(page, 11);
  await expect.poll(kilometres).toBe(true);
});

const CONTROLS =
  '[data-testid^="bridge-piece"], [data-testid="bridge-go"], [data-testid^="paid-hint"], [data-tip] button';
const mark = (count: number, unit: string) => [{ count, unit }];

test('every log, animal and button can be reached on every screen', async ({ page }) => {
  await seedForPlay(page, { ...learnerAtLevel('unit_conversion', 15, 15), stars: 9 });
  await openBridge(page);
  const herd = {
    kind: 'load',
    goal: 5_500,
    mark: [...mark(5, 'kg'), ...mark(500, 'g')],
    carts: false,
    pieces: ['fox', 'rabbit', 'owl', 'duck', 'mouse'].map((who) => ({
      who,
      size: 1_500,
      mark: [...mark(1, 'kg'), ...mark(500, 'g')],
    })),
  };
  const long = await task(page);
  expect(long.sizes).toHaveLength(6);
  for (const tasks of [undefined, [herd]]) {
    if (tasks) await changeProblem(page, { uid: 'herd', tasks });
    await expect(page.getByTestId('bridge-go')).toHaveCount(tasks ? 1 : 0);
    if (tasks) await pieces(page).first().click();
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
  }
});
