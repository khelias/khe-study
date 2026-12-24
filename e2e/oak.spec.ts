import {
  changeProblem,
  expect,
  outOfReach,
  promptBox,
  SCREENS,
  seedForPlay,
  taskKey,
  takeHint,
  test,
  type Page,
} from './fixtures';

const log = (page: Page) => page.getByTestId('oak-log');
const lives = (page: Page) => page.getByTestId('round-lives');
const laid = (page: Page) =>
  page
    .locator('.oak-block[data-laid]')
    .evaluateAll((blocks) =>
      blocks
        .sort((a, b) => Number(a.getAttribute('data-laid')) - Number(b.getAttribute('data-laid')))
        .map((block) => block.textContent),
    );
/** A loose block with this text. */
const loose = (page: Page, text: string) =>
  page
    .locator('.oak-block:not([data-laid])')
    .filter({ hasText: new RegExp(`^${text}$`) })
    .first();

async function openOak(page: Page, slug: string, seed = 3): Promise<void> {
  await page.goto(`/study/games/${slug}?seed=${seed}`);
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
}

/** Lays the task's answer on the log. */
async function layAnswer(page: Page): Promise<void> {
  const parts = ((await log(page).getAttribute('data-qa-answer')) ?? '').split('|');
  const filled = await page
    .locator('.oak-block[data-laid]')
    .evaluateAll((blocks) => blocks.map((block) => Number(block.getAttribute('data-laid'))));
  for (const [place, part] of parts.entries())
    if (!filled.includes(place)) await loose(page, part).click();
}

for (const [slug, size] of [
  ['word-builder', 6],
  ['syllable-builder', 6],
  ['letter-match', 8],
] as const) {
  test(`a round of ${slug} takes the squirrel to its nest on one stage`, async ({ page }) => {
    await seedForPlay(page);
    await openOak(page, slug);
    const squirrel = page.getByTestId('oak-squirrel');
    const stage = await page.getByTestId('world-stage').elementHandle();
    for (let step = 0; step < size; step++) {
      await expect(squirrel).toHaveAttribute('data-step', String(step));
      if (step === 3) {
        // The run of right answers is counted under the prompt, not over it.
        const { bottom } = await promptBox(page);
        const line = await page.getByTestId('streak-line').boundingBox();
        expect(line?.y).toBeGreaterThanOrEqual(bottom);
      }
      const task = await taskKey(page);
      await layAnswer(page);
      if (step < size - 1) await expect.poll(() => taskKey(page)).not.toBe(task);
    }
    await expect(squirrel).toHaveAttribute('data-step', String(size));
    expect(await stage?.evaluate((el) => el.isConnected)).toBe(true);
    await expect(lives(page)).toHaveAccessibleName('Elusid alles: 3');
    await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Ring tehtud!', {
      timeout: 5_000,
    });
  });
}

const letters = (text: string) => Array.from(text, (char, i) => ({ char, id: `${i}-${char}` }));
const KARU = { target: 'KARU', emoji: '🐻', shuffled: letters('URAKE'), uid: 'karu' };

test('a wrong word costs one life and keeps its right letters', async ({ page }) => {
  await seedForPlay(page);
  await openOak(page, 'word-builder');
  await changeProblem(page, KARU);
  for (const letter of 'KERU') await loose(page, letter).click();
  await expect(lives(page)).toHaveAccessibleName('Elusid alles: 2');
  await expect(page.getByTestId('world-stage').getByRole('status')).toHaveText('Vales kohas: E');
  await expect.poll(() => laid(page)).toEqual(['K', 'R', 'U']);
  // The free place is the wrong one's.
  await loose(page, 'A').click();
  await expect(page.getByTestId('round-goal')).toContainText('1/6');
  await expect(lives(page)).toHaveAccessibleName('Elusid alles: 2');
});

test('a letter is dragged to its place, and off the log again', async ({ page }) => {
  await seedForPlay(page);
  await openOak(page, 'word-builder');
  await changeProblem(page, KARU);
  const middle = async (letter: string) => {
    const box = await page
      .locator('.oak-block')
      .filter({ hasText: new RegExp(`^${letter}$`) })
      .boundingBox();
    if (!box) throw new Error(`no ${letter}`);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, width: box.width };
  };
  const drag = async (letter: string, to: { x: number; y: number }) => {
    const from = await middle(letter);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 5 });
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await page.mouse.up();
  };
  await loose(page, 'K').click();
  await page.waitForTimeout(350);
  const first = await middle('K');
  await drag('R', { x: first.x + first.width * 2.2, y: first.y });
  await expect(page.locator('.oak-block[data-laid="2"]')).toHaveText('R');
  await drag('K', { x: first.x, y: first.y + 220 });
  await expect.poll(() => laid(page)).toEqual(['R']);
  await expect(lives(page)).toHaveAccessibleName('Elusid alles: 3');
});

test('the hints lay the next letter and take a needless one away', async ({ page }) => {
  await seedForPlay(page, { stars: 5 });
  await openOak(page, 'word-builder');
  await changeProblem(page, KARU);
  await takeHint(page, 'eliminate');
  await expect(page.locator('.oak-block')).toHaveCount(4);
  await page.getByTestId('hint-lamp').click();
  await expect(page.getByTestId('hint-take-reveal_next')).toBeVisible();
  await expect(page.getByTestId('hint-take-eliminate')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await loose(page, 'U').click();
  await takeHint(page, 'reveal_next');
  await expect.poll(() => laid(page)).toEqual(['K']);
  await layAnswer(page);
  await expect(page.getByTestId('round-goal')).toContainText('1/6');
});

test('the game menu lies over the blocks of a tall screen', async ({ page }) => {
  await seedForPlay(page);
  await page.setViewportSize({ width: 1024, height: 1366 });
  await openOak(page, 'word-builder');
  await changeProblem(page, { ...KARU, shuffled: letters('URAK') });
  const blocks = page.locator('.oak-block');
  await expect(blocks).toHaveCount(4);
  await page.getByTestId('game-bar').getByRole('button').last().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const onTop = await blocks.evaluateAll((all) =>
    all.filter((block) => {
      const { left, right, top, bottom } = block.getBoundingClientRect();
      return block.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
    }),
  );
  expect(onTop).toEqual([]);
});

const CONTROLS =
  '.oak-block:not([data-laid]), [data-testid="hint-lamp"], [data-tip] button, [data-testid="game-bar"] button';

test('the longest word and four syllables fit every screen', async ({ page }) => {
  await seedForPlay(page, { stars: 5 });
  const cases = [
    [
      'word-builder',
      {
        target: 'MIKSERI',
        emoji: '🐻',
        shuffled: letters('SIKREIMÕŽW'),
        preFilledPositions: [0, 6],
        uid: 'longest',
      },
      8,
    ],
    [
      'syllable-builder',
      {
        target: 'KAELKIRJAK',
        emoji: '🦒',
        syllables: ['KA', 'EL', 'KIR', 'JAK'],
        shuffled: ['JAK', 'KA', 'KIR', 'EL'].map((text) => ({ text, id: text })),
        uid: 'giraffe',
      },
      4,
    ],
  ] as const;
  for (const [slug, task, count] of cases) {
    await openOak(page, slug);
    await changeProblem(page, task);
    await expect(page.locator('.oak-block:not([data-laid])')).toHaveCount(count);
    for (const viewport of SCREENS) {
      await page.setViewportSize(viewport);
      await expect
        .poll(() => outOfReach(page, CONTROLS, 44), { message: `${slug} at ${viewport.width}` })
        .toEqual([]);
      const { bottom, covered, cut } = await promptBox(page);
      expect({ covered, cut }, `the prompt at ${viewport.width}`).toEqual({
        covered: false,
        cut: false,
      });
      const asked = await page
        .locator('[data-testid="word-builder-emoji"], [data-testid="syllable-builder-picture"]')
        .evaluate((el) => el.getBoundingClientRect().top);
      expect(bottom, `over the picture at ${viewport.width}`).toBeLessThan(asked);
    }
  }
});
