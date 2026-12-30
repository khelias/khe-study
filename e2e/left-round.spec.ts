import { localDay } from '../src/meta/path';
import {
  playNext,
  answerLetterMatch,
  expect,
  goHome,
  learnerProfile,
  onlyLearner,
  seedForPlay,
  test,
  type Page,
} from './fixtures';

/** The dots of the bar that are done. */
const goal = (page: Page) => page.getByTestId('round-goal');
const lives = (page: Page) => page.getByTestId('round-lives');
const stage = (page: Page) => page.getByTestId('world-stage');

async function pick(page: Page, game: string): Promise<void> {
  await page.getByRole('button', { name: new RegExp(`^${game}`) }).click();
}

/** Leaves the game for the page it was picked on, and picks it again. */
async function leaveAndComeBack(page: Page, game: string): Promise<void> {
  await goHome(page);
  await expect(page).toHaveURL(/\/choose/);
  await pick(page, game);
}

test.use({ viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ page }) => {
  await seedForPlay(page);
  await page.goto('/choose');
});

test('a round left halfway goes on, and the list is where it was', async ({ page }) => {
  await pick(page, 'Tähedetektiiv');
  await answerLetterMatch(page, 4);
  await expect(goal(page)).toContainText('4/8');
  await leaveAndComeBack(page, 'Tähedetektiiv');
  await expect(goal(page)).toContainText('4/8');
  await answerLetterMatch(page, 4);
  await expect(page.getByTestId('round-end')).toBeVisible({ timeout: 5_000 });

  await page.getByTestId('round-end').getByRole('button', { name: 'Välju mängust' }).click();
  await expect(page).toHaveURL(/\/choose/);
  await pick(page, 'Tähedetektiiv');
  await expect(goal(page)).toContainText('0/8');
});

test('the list keeps its place, and a game from home goes home', async ({ page }) => {
  const last = page.getByRole('button', { name: /^Kujundite jooks/ });
  await last.scrollIntoViewIfNeeded();
  const top = (await last.boundingBox())!.y;
  await last.click();
  await goHome(page);
  await expect(page).toHaveURL(/\/choose/);
  expect(Math.abs((await last.boundingBox())!.y - top)).toBeLessThan(2);

  // A fixed path, since one dealt for a random learner may begin with Lallipall, whose bar covers the menu.
  const base = learnerProfile();
  const slots = ['letter_match', 'robo_path', 'pattern'].map((gameId) => ({ gameId, done: false }));
  const day = localDay(Date.now());
  await seedForPlay(page, onlyLearner({ ...base, meta: { ...base.meta, path: { day, slots } } }));
  await page.goto('/');
  await playNext(page);
  await expect(page).toHaveURL(/\/games\/letter-match/);
  await goHome(page);
  await expect(page).toHaveURL(/\/(\?|$)/);
});

test('a new game shows its first move in place of a sheet', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto('/games/word-builder');
  await expect(page.getByTestId('first-move')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // The hand goes on from letter to letter until the word is laid.
  const next = page.locator('[data-first-move]').first();
  await next.click();
  await expect(page.locator('.oak-block[data-laid]')).toHaveCount(1);
  await expect(page.getByTestId('first-move')).toBeVisible();
  while ((await next.count()) > 0) await next.click();
  await expect(page.getByTestId('round-goal')).toContainText('1/6');
  await expect(page.getByTestId('first-move')).toHaveCount(0);
});

test('Peitus goes on with the animals found so far', async ({ page }) => {
  test.setTimeout(60_000);
  await pick(page, 'Peitus');
  const heap = (correct: boolean) =>
    page
      .locator(`[data-testid="hide-heap"][data-qa-correct="${correct}"][aria-disabled="false"]`)
      .first();
  const status = stage(page).getByRole('status');
  await heap(false).click({ timeout: 10_000 });
  await expect(status).toContainText('Mina olen');
  for (let found = 1; found <= 2; found++) {
    await heap(true).click({ timeout: 10_000 });
    await expect(status).toContainText('Siin ma olen!');
  }
  await leaveAndComeBack(page, 'Peitus');
  await expect(goal(page)).toContainText('2/8');
  await expect(lives(page)).toHaveAccessibleName('Elusid alles: 2');
  for (let found = 3; found <= 5; found++) {
    await heap(true).click({ timeout: 10_000 });
    await expect(status).toContainText('Siin ma olen!');
  }
  await expect(status).toContainText('Peida orav mujale!', { timeout: 10_000 });
  await heap(true).click();
  await expect(status).toHaveText('Rebane ei leidnud oravat!', { timeout: 15_000 });
  await leaveAndComeBack(page, 'Peitus');
  for (let hidden = 2; hidden <= 3; hidden++) {
    await expect(status).toContainText('Peida orav mujale!', { timeout: 10_000 });
    await heap(true).click();
    await expect(status).toHaveText('Rebane ei leidnud oravat!', { timeout: 15_000 });
  }
  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Tehtud!', {
    timeout: 5_000,
  });
});

test('Kiirem kui harakas keeps both hoards', async ({ page }) => {
  test.setTimeout(60_000);
  await pick(page, 'Kiirem kui harakas');
  const status = stage(page).getByRole('status');
  const heap = page.locator('[data-testid^="race-"][data-qa-correct="true"]:enabled').first();
  const grab = async () => {
    await expect(status).toHaveText('', { timeout: 10_000 });
    await heap.click({ timeout: 10_000 });
    await expect(status).not.toHaveText('');
  };
  for (let pair = 1; pair <= 3; pair++) await grab();
  const child = page.getByText(/^Sinu pähklid:/);
  const had = await child.textContent();
  await leaveAndComeBack(page, 'Kiirem kui harakas');
  await expect(goal(page)).toContainText('3/8');
  await expect(child).toHaveText(had!);
  for (let pair = 4; pair <= 8; pair++) await grab();
  await expect(page.getByTestId('round-end')).toBeVisible({ timeout: 10_000 });
});

test('Keera kella goes on with the next thing of the day', async ({ page }) => {
  test.setTimeout(60_000);
  await pick(page, 'Keera kella');
  const dial = page.getByTestId('day-dial');
  const asked = page.locator('[data-qa-goal]');
  const phase = (name: string) =>
    expect(asked).toHaveAttribute('data-qa-goal', new RegExp(`^${name} `), { timeout: 10_000 });
  const setHands = async () => {
    await phase('set');
    await dial.focus();
    const now = Number(await dial.getAttribute('aria-valuenow'));
    const goalAt = Number((await asked.getAttribute('data-qa-goal'))!.split(' ')[1]);
    const hours = (goalAt - now) / 60;
    for (let i = 0; i < Math.abs(hours); i++) {
      await page.keyboard.press(hours > 0 ? 'ArrowUp' : 'ArrowDown');
    }
    await page.keyboard.press('Enter');
    await phase('came');
  };
  await setHands();
  await setHands();
  await leaveAndComeBack(page, 'Keera kella');
  await expect(goal(page)).toContainText('2/8');
  for (let thing = 3; thing <= 5; thing++) await setHands();
  // Left while the day runs as a film, the clock gets ready to be stopped.
  await phase('film');
  await leaveAndComeBack(page, 'Keera kella');
  await expect(goal(page)).toContainText('5/8');
  await phase('run');
});

test('Laevade uputamine keeps a board on which only free cones were shot', async ({ page }) => {
  await pick(page, 'Laevade uputamine');
  await page
    .getByRole('button', { name: /^Laevade uputamine(?!:)/ })
    .last()
    .click();
  const status = stage(page).getByRole('status');
  await page.locator('[data-qa-cell-type="empty"]:enabled').first().click({ timeout: 10_000 });
  await expect(status).toContainText('Käbisid alles: 2');
  await goHome(page);
  await pick(page, 'Laevade uputamine');
  await page
    .getByRole('button', { name: /^Laevade uputamine(?!:)/ })
    .last()
    .click();
  await expect(status).toContainText('Käbisid alles: 2', { timeout: 10_000 });
});
