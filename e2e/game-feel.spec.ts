import {
  answerLetterMatch,
  expect,
  learnerWithRounds,
  LETTER_MATCH_ROUND,
  seedForPlay,
  test,
  type Page,
} from './fixtures';

async function openGame(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.getByRole('button', { name: /muuda taset/i })).toBeVisible({
    timeout: 10_000,
  });
}

test.describe('game feel', () => {
  test('a level rises after three rounds that reach their goal', async ({ page }) => {
    await seedForPlay(page, learnerWithRounds('letter_match', 2));
    await openGame(page, '/study/games/letter-match?seed=4');

    await answerLetterMatch(page, LETTER_MATCH_ROUND);

    const end = page.getByTestId('round-end');
    await expect(end.getByText('Uus tase: 2!')).toBeVisible({ timeout: 5_000 });
    await end.getByRole('button', { name: 'Järgmine ring' }).click();
    await expect(page.getByRole('button', { name: /muuda taset/i })).toContainText('2');
  });

  test('the game description sheet holds the shape dash run', async ({ page }) => {
    await seedForPlay(page);
    await openGame(page, '/study/games/shape-dash?seed=2');
    const canvas = page.locator('canvas');
    const frame = () => canvas.evaluate((el) => (el as HTMLCanvasElement).toDataURL());

    await page.getByRole('button', { name: 'Seaded' }).click();
    await page.getByRole('menuitem', { name: 'Kuidas mängida' }).click();
    const sheet = page.getByRole('button', { name: 'Sulge' }).last();
    await expect(sheet).toBeVisible();
    await page.waitForTimeout(300);
    const held = await frame();
    await page.waitForTimeout(1_000);
    expect(await frame()).toBe(held);

    await sheet.click();
    await expect.poll(frame, { timeout: 3_000 }).not.toBe(held);
  });

  test('lives out end a round and the next round starts with all three', async ({ page }) => {
    await seedForPlay(page);
    await openGame(page, '/study/games/letter-match?seed=4');
    const lives = page.getByTestId('round-lives');
    await expect(lives).toHaveAccessibleName('Elusid alles: 3');

    const wrongOptions = async () => {
      const letter = (await page.getByTestId('letter-match-prompt').textContent())?.trim() ?? '';
      return page
        .locator('[data-testid^="standard-answer-"]:not([disabled])')
        .filter({ hasNotText: new RegExp(`^${letter.toLowerCase()}$`) });
    };
    // The same letter stays after a wrong answer, with the wrong one taken out.
    await (await wrongOptions()).first().click();
    await expect(lives).toHaveAccessibleName('Elusid alles: 2');
    await (await wrongOptions()).first().click();
    await expect(lives).toHaveAccessibleName('Elusid alles: 1');
    // Level 1 offers two wrong letters; the third life goes on the next letter.
    const prompt = await page.getByTestId('letter-match-prompt').elementHandle();
    await answerLetterMatch(page, 1);
    await expect(page.getByTestId('round-goal')).toContainText('1/8');
    await expect.poll(() => prompt?.evaluate((el) => el.isConnected)).toBe(false);
    await (await wrongOptions()).first().click();

    const end = page.getByTestId('round-end');
    await expect(end.getByRole('heading', { name: 'Elud said otsa' })).toBeVisible({
      timeout: 5_000,
    });
    await end.getByRole('button', { name: 'Järgmine ring' }).click();
    await expect(page.getByTestId('round-lives')).toHaveAccessibleName('Elusid alles: 3');
    await expect(page.getByTestId('round-goal')).toContainText('0/8');
  });

  test('a wrong answer is marked in place, shows the right one and opens no dialog', async ({
    page,
  }) => {
    await seedForPlay(page);
    await openGame(page, '/study/games/letter-match?seed=4');
    const letter = (await page.getByTestId('letter-match-prompt').textContent())?.trim() ?? '';
    const options = page.locator('[data-testid^="standard-answer-"]');
    const right = options.filter({ hasText: new RegExp(`^${letter.toLowerCase()}$`) });
    const wrong = options.filter({ hasNotText: new RegExp(`^${letter.toLowerCase()}$`) }).first();

    await wrong.click();

    await expect(wrong).toHaveAttribute('data-mark', 'wrong');
    await expect(wrong).toBeDisabled();
    await expect(right).toHaveAttribute('data-mark', 'shown');
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await right.click();
    await expect(page.getByTestId('round-goal')).toContainText('1/8', { timeout: 5_000 });
  });

  test("a round's new achievement waits for the end screen", async ({ page }) => {
    await seedForPlay(page, { unlockedAchievements: [] });
    await openGame(page, '/study/games/letter-match?seed=4');

    const prompt = await page.getByTestId('letter-match-prompt').elementHandle();
    await answerLetterMatch(page, 1);
    await expect(page.getByTestId('round-goal')).toContainText('1/8', { timeout: 5_000 });
    await expect.poll(() => prompt?.evaluate((el) => el.isConnected)).toBe(false);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await answerLetterMatch(page, LETTER_MATCH_ROUND - 1);

    const end = page.getByTestId('round-end');
    await expect(end.getByTestId('round-end-achievement').first()).toBeVisible({
      timeout: 5_000,
    });
    await expect(end.getByTestId('round-end-achievement').first()).toContainText('Uus saavutus');
  });
});
