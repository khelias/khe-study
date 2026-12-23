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

async function openDuel(page: Page, slug: string): Promise<void> {
  await page.goto(`/study/games/${slug}?seed=5`);
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
}

const status = (page: Page) => page.getByTestId('world-stage').getByRole('status');
const shut = (page: Page) => page.getByRole('button', { name: /^Hunnik/ });

/** Turns over two shut heaps, a pair or not, once it is the child's turn; false when none are left. */
async function look(page: Page, pair: boolean): Promise<boolean> {
  await expect(status(page)).toHaveText(
    /^(Leia paarid|Sinu kord|Käi veel|Sina|Viik|Harakas võitis)/,
    {
      timeout: 40_000,
    },
  );
  const heaps = await shut(page).evaluateAll((all) =>
    all.map((heap) => [heap.dataset.testid!, heap.dataset.qaPair!] as const),
  );
  const [first] = heaps;
  if (!first) return false;
  const other = heaps.find(([id, its]) => id !== first[0] && (its === first[1]) === pair);
  if (!other) return look(page, true);
  await page.getByTestId(first[0]).click();
  await page.getByTestId(other[0]).click();
  return true;
}

test('no pair costs nothing and gives the magpie its turn, and pairs win the board', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await seedForPlay(page, learnerAtLevel('memory_math', 1, 1));
  await openDuel(page, 'memory-math');
  await expect(shut(page)).toHaveCount(12);
  await look(page, false);
  await expect(status(page)).toContainText('Need ei ole paar.');
  await expect(status(page)).toContainText('Haraka kord!');
  while (await look(page, true)) {
    await expect(status(page)).toContainText('Paar on sinu!');
    await expect(status(page)).not.toContainText('Paar on sinu!', { timeout: 6_000 });
  }
  await expect(page.getByTestId('round-lives')).toHaveAccessibleName('Elusid alles: 3');
  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Ring tehtud!', {
    timeout: 8_000,
  });
});

const CONTROLS = '[data-testid^="heap-"], [data-testid^="paid-hint"], [data-tip] button';

test('every heap can be reached on every screen, with the longest texts open', async ({ page }) => {
  await seedForPlay(page, { ...learnerAtLevel('memory_math', 20, 20), stars: 9 });
  await openDuel(page, 'memory-math');
  const text = (pair: number, it: string) => ({ pair, kind: 'text', text: it, name: it });
  const board = Array.from({ length: 10 }, (_, pair) => [
    text(pair, `17 + ${10 + pair}`),
    text(pair, String(27 + pair)),
  ]).flat();
  await changeProblem(page, {
    uid: 'long',
    boards: [board, board, board],
    skill: { recalls: 0, swapsEvery: 99 },
    seed: 5,
  });
  await expect(shut(page)).toHaveCount(20);
  await page.getByTestId('heap-4').click();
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
