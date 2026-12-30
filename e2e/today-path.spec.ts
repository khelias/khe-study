import {
  answerLetterMatch,
  expect,
  feedLater,
  learnerProfile,
  LETTER_MATCH_ROUND,
  playNext,
  pressMain,
  seedForPlay,
  seedStore,
  test,
  type Page,
} from './fixtures';
import { APP_KEY, GAME_CONFIG } from '../src/games/data';
import { CAMP_PLACES, CAMPS, createCamps } from '../src/meta/camps';
import { NO_GUESTS } from '../src/meta/guests';
import { localDay } from '../src/meta/path';

function seedLearner(
  page: Page,
  meta: Record<string, unknown>,
  {
    camps = createCamps(),
    guests = NO_GUESTS,
    play = false,
  }: { camps?: unknown; guests?: unknown; play?: boolean } = {},
) {
  const base = learnerProfile('Mia', 'mia');
  const learner = { ...base, meta: { ...base.meta, ...meta }, camps, guests };
  const state = { learners: [learner], activeLearnerId: 'mia', activeLearnerProfile: learner };
  return (play ? seedForPlay : seedStore)(page, state, { once: true });
}

const storedPath = (page: Page) =>
  page.evaluate((key) => {
    const store = JSON.parse(window.localStorage.getItem(key) ?? '{}') as {
      state: { activeLearnerProfile: { meta: { path: { slots: { gameId: string }[] } } } };
    };
    return store.state.activeLearnerProfile.meta.path.slots.map((s) => s.gameId);
  }, APP_KEY);

/** The first camp with everything in it, the raft still there. */
const FULL_SUMMER = {
  ...createCamps(),
  things: { ...createCamps().things, summer: [...CAMPS.summer.small, CAMPS.summer.big] },
};

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('three games bring a thing for the camp, somebody moves in, and three new games are there', async ({
    page,
  }) => {
    // Two whole games take nearly the usual 30 seconds.
    test.slow();
    await seedLearner(
      page,
      {
        path: {
          day: localDay(Date.now()),
          slots: [
            { gameId: 'balance_scale', done: true },
            { gameId: 'letter_match', done: false },
            { gameId: 'letter_match', done: false },
          ],
        },
      },
      { play: true },
    );
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Lallipall' })).toBeVisible();
    await expect(page.getByTestId('path-slot-0')).toHaveAttribute('data-state', 'done');
    await expect(page.locator('[data-camp-thing]')).toHaveCount(0);

    await playNext(page);
    await expect(page).toHaveURL(/\/games\/letter-match\?path=1/);
    await answerLetterMatch(page, LETTER_MATCH_ROUND);
    const progress = page.getByTestId('round-end').getByTestId('path-progress');
    await expect(progress.locator('[data-state="done"]')).toHaveCount(2, { timeout: 5_000 });

    await pressMain(page, 'Järgmine mäng');
    await expect(page).toHaveURL(/\?path=2/);
    await answerLetterMatch(page, LETTER_MATCH_ROUND);
    await expect(progress).toContainText('Nüüd saad laagrisse uue asja valida!', {
      timeout: 5_000,
    });

    await pressMain(page, 'Mine laagrisse');
    const sheet = page.getByTestId('camp-pick');
    await expect(sheet.getByRole('button')).toHaveCount(3);
    const picked = sheet.getByRole('button').first();
    const thing = (await picked.getAttribute('data-testid'))!.replace('pick-', '');
    await picked.click();
    await expect(page.locator('[data-camp-thing]')).toHaveCount(1);
    await expect(page.locator(`[data-camp-thing="${thing}"]`)).toBeVisible();
    await expect(sheet).toHaveCount(0);
    await feedLater(page);
    await expect(page.getByTestId('path-tray').locator('[data-state="done"]')).toHaveCount(0);
    expect(await storedPath(page)).not.toContain('letter_match');

    await page.reload();
    await expect(page.locator(`[data-camp-thing="${thing}"]`)).toBeVisible();
    await expect(sheet).toHaveCount(0);
  });

  test('from a full camp the raft sails on to the next one, and the full one can be looked at', async ({
    page,
  }) => {
    await seedLearner(page, {}, { camps: FULL_SUMMER });
    await page.goto('/');
    await expect(page.getByTestId('camp-full')).toContainText('Meie laager on valmis!');
    await pressMain(page, 'Sõida edasi');
    await expect(page).toHaveURL(/\/map$/);
    await expect(page.getByTestId('map')).toHaveAttribute('data-sailing', 'false', {
      timeout: 10_000,
    });

    await pressMain(page, 'Mine laagrisse');
    await expect(page.getByTestId('path-tray')).toBeVisible();
    await expect(page.locator('[data-camp-thing]')).toHaveCount(0);

    await page.getByRole('link', { name: 'Kleepsud' }).click();
    await page.getByRole('link', { name: 'Suvelaager' }).click();
    await expect(page.locator('[data-camp-thing]')).toHaveCount(8);
    await page.getByRole('link', { name: 'Tagasi' }).click();
    await expect(page.getByRole('heading', { name: 'Minu kleepsud' })).toBeVisible();
  });

  /** The second game of a set is next, and the third is the child's own pick. */
  const seedFree = (page: Page) =>
    seedLearner(
      page,
      {
        path: {
          day: localDay(Date.now()),
          slots: [
            { gameId: 'balance_scale', done: true },
            { gameId: 'letter_match', done: false },
            { gameId: 'pattern', done: false, free: true },
          ],
        },
      },
      { camps: { ...createCamps(), sets: 1 }, play: true },
    );

  test("the free place is reached by a round's end button and filled by the game the child picks", async ({
    page,
  }) => {
    test.slow();
    await seedFree(page);
    await page.goto('/');
    await expect(page.getByTestId('path-slot-2')).toContainText('Vali ise!');
    await playNext(page);
    await answerLetterMatch(page, LETTER_MATCH_ROUND);
    const progress = page.getByTestId('round-end').getByTestId('path-progress');
    await expect(progress.locator('[data-state="done"]')).toHaveCount(2, { timeout: 5_000 });

    await pressMain(page, 'Vali ise!');
    await expect(page).toHaveURL(/\/choose\?path=2/);
    await expect(page.getByRole('heading', { name: 'Vali ise!' })).toBeVisible();
    await page.getByRole('button', { name: /^Tähedetektiiv/ }).click();
    await expect(page).toHaveURL(/letter-match\?path=2/);
    await answerLetterMatch(page, LETTER_MATCH_ROUND);
    await expect(progress).toContainText('Nüüd saad laagrisse uue asja valida!', {
      timeout: 5_000,
    });
  });

  test('playing the same game again leaves the free place open', async ({ page }) => {
    test.slow();
    await seedFree(page);
    await page.goto('/');
    await playNext(page);
    await answerLetterMatch(page, LETTER_MATCH_ROUND);
    await page.getByRole('button', { name: 'Mängi uuesti' }).click({ timeout: 10_000 });
    await answerLetterMatch(page, LETTER_MATCH_ROUND);
    await expect(page.getByTestId('round-end')).toBeVisible({ timeout: 5_000 });
    await page.goto('/');
    await feedLater(page);
    await expect(page.getByTestId('path-slot-2')).toHaveAttribute('data-state', 'next');
    await playNext(page);
    await expect(page).toHaveURL(/\/choose\?path=2/);
  });

  test('a guest is asked over to the full camps and stands there after a reload', async ({
    page,
  }) => {
    const things = Object.fromEntries(
      CAMP_PLACES.map((place) => [place, [...CAMPS[place].small, CAMPS[place].big]]),
    );
    await seedLearner(
      page,
      {},
      { camps: { ...createCamps(), things, at: 3 }, guests: { here: [], owed: 1 } },
    );
    await page.goto('/');
    const sheet = page.getByTestId('camp-pick');
    await expect(sheet).toContainText('Kelle kutsume külla?');
    await sheet.getByRole('button').first().click();
    await expect(sheet).toHaveCount(0, { timeout: 6_000 });
    await expect(page.locator('[data-camp-guest]')).toHaveCount(1);
    await page.reload();
    await expect(page.locator('[data-camp-guest]')).toHaveCount(1);

    await page.getByRole('link', { name: 'Kleepsud' }).click();
    await page.getByRole('link', { name: 'Merelaager' }).click();
    await expect(page.locator('[data-camp-guest]')).toHaveCount(1);
  });

  test('stickers of the time before the camps are picks now, and stay in the album', async ({
    page,
  }) => {
    const album = ['fox', 'hedgehog', 'owl', 'bear', 'frog', 'hare'].map((stickerId, index) => ({
      stickerId,
      gameId: 'balance_scale',
      earnedAt: index + 1,
    }));
    await seedLearner(page, { album }, { camps: null });
    await page.goto('/');
    const sheet = page.getByTestId('camp-pick');
    await expect(sheet).toBeVisible();
    // Another child gets to its own camp without picking for this one.
    await page.getByTestId('learner-chip').click();
    await expect(page.getByRole('dialog', { name: 'Kes mängib?' })).toBeVisible();
    await page.keyboard.press('Escape');
    for (const things of [1, 2]) {
      await sheet.getByRole('button').first().click();
      await expect(page.locator('[data-camp-thing]')).toHaveCount(things);
    }
    await expect(page.getByTestId('path-tray')).toBeVisible();
    await expect(sheet).toHaveCount(0);

    await page.getByRole('link', { name: 'Kleepsud' }).click();
    await expect(page.getByTestId('album-sticker')).toHaveCount(6);
  });
});

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("a parent's focus behind the PIN changes the path", async ({ page }) => {
    await seedLearner(page, {});
    await page.goto('/');
    await expect(page.getByTestId('path-slot-2').locator('[data-thing]')).toBeVisible();
    // Without a focus the day begins with no sums, and has them once at most.
    const own = (await storedPath(page)).map((id) => !!GAME_CONFIG[id]?.sums);
    expect(own[0]).toBe(false);
    expect(own.filter(Boolean).length).toBeLessThanOrEqual(1);

    await page.getByTestId('learner-chip').click();
    await page.getByRole('link', { name: 'Lapsevanemale' }).click();
    await page.getByRole('button', { name: /^Mida laps harjutab/ }).click();
    const dialog = page.getByTestId('parent-modal');
    const type = async (pin: string) => {
      for (const digit of pin)
        await dialog.getByRole('button', { name: digit, exact: true }).click();
    };
    await type('1357');
    await type('1357');
    await dialog.getByRole('radio', { name: 'Matemaatika' }).check();
    await expect(dialog.getByTestId('parent-preview')).toContainText('Harjutad: Matemaatika');
    await dialog.getByRole('button', { name: 'Sulge' }).click();

    await page.getByRole('link', { name: 'Tagasi avalehele' }).click();
    await expect(page.getByTestId('path-focus')).toHaveText('Harjutad: Matemaatika');
    const games = await storedPath(page);
    expect(games.slice(0, 2).map((id) => GAME_CONFIG[id]?.category)).toEqual(['math', 'math']);

    await page.reload();
    await page.getByTestId('learner-chip').click();
    await page.getByRole('link', { name: 'Lapsevanemale' }).click();
    await page.getByRole('button', { name: /^Mida laps harjutab/ }).click();
    await expect(dialog.getByText('Sisesta PIN')).toBeVisible();
    await type('1357');
    await expect(dialog.getByRole('radio', { name: 'Matemaatika' })).toBeChecked();
  });
});
