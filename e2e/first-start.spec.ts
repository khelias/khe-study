import { aims, card, clear, SLOW, throwByFinger, throwByKeys, track } from './lalliPlay';
import {
  expect,
  learnerProfile,
  onlyLearner,
  outOfReach,
  seedStore,
  storedStage,
  test,
  withoutClass,
  type Page,
} from './fixtures';

/** The first visit (ADR 0009 point 3): the camp, one throw, and only then the question about the class. */

test.describe.configure({ timeout: 120_000 });
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const start = (page: Page) => page.getByTestId('first-start');
const question = (page: Page) => page.getByTestId('stage-question');
const play = (page: Page) => page.getByTestId('start-play');
/** It beats, so a plain press would wait for it to be still. */
const press = (page: Page) => play(page).tap({ force: true });
for (const [width, height] of [
  [320, 568],
  [390, 844],
  [844, 390],
  [1180, 820],
] as const) {
  test(`throws, then says its class, and has two games left at ${width}x${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(play(page)).toHaveText('Mängi');
    expect(await outOfReach(page, '[data-testid="first-start"] > button', 44)).toEqual([]);
    await press(page);
    await aims(page);
    await expect(track(page).getByRole('status')).toHaveText('Tõmba mind ja lase lahti!');
    await expect(page.getByTestId('lalli-hand')).toBeVisible();
    await expect(track(page).getByRole('button', { name: 'Uuesti' })).toHaveCount(0);
    await clear(page, (harder) => throwByFinger(page, harder));
    await expect(card(page).getByRole('heading')).toHaveText('Tabasid!', SLOW);
    await expect(card(page).getByRole('button')).toHaveCount(1);
    await card(page).getByRole('button', { name: 'Edasi' }).tap();

    await expect(question(page)).toBeVisible();
    await expect.poll(() => outOfReach(page, '.stage-choice', 44)).toEqual([]);
    await question(page).getByRole('button', { name: 'Lasteaias' }).tap();
    await expect(question(page).getByRole('heading')).toHaveText('Loe! Kes see on?');
    await expect.poll(() => outOfReach(page, '.stage-choice', 44)).toEqual([]);
    await question(page).getByRole('button', { name: 'Kass' }).tap();
    expect(await storedStage(page)).toBe(1);
    await expect(page.getByTestId('path-slot-0')).toHaveAttribute('data-state', 'done');
    await expect(page.getByTestId('path-slot-1')).toHaveAttribute('data-state', 'next');
    await expect(page.getByTestId('home-panel')).toContainText(
      'Veel kaks mängu, siis valid siia esimese asja!',
    );
    // Once is enough.
    await page.reload();
    await expect(page.getByTestId('path-tray')).toBeVisible();
    await expect(start(page)).toHaveCount(0);
  });
}

test('he is whole and clear of the button on every screen, on its side and upright', async ({
  page,
}) => {
  // Without its beat, so that it is measured at its own size.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [667, 375],
    [844, 390],
    [924, 1480],
    [1024, 1366],
    [1180, 820],
    [1480, 924],
    [2560, 1440],
  ] as const) {
    await page.setViewportSize({ width, height });
    const message = `at ${width}x${height}`;
    await expect
      .poll(
        async () => {
          const him = (await page.getByRole('button', { name: 'Lallipall' }).boundingBox())!;
          const button = (await play(page).boundingBox())!;
          const isApart = him.x + him.width <= button.x + 1 || button.y >= him.y + him.height - 12;
          return him.x >= 0 && him.x + him.width <= width && isApart;
        },
        { message },
      )
      .toBe(true);
    await expect
      .poll(() => outOfReach(page, '[data-testid="start-play"]', 44), { message })
      .toEqual([]);
  }
});

test('in English', async ({ page }) => {
  await page.goto('/?lang=en');
  await expect(play(page)).toHaveText('Play');
  await press(page);
  await clear(page);
  await card(page).getByRole('button', { name: 'Go on' }).tap(SLOW);
  await question(page).getByRole('button', { name: '2nd grade' }).tap();
  await expect(page.getByTestId('path-tray')).toBeVisible();
  expect(await storedStage(page)).toBe(3);
});

test('one who leaves before a hit begins again, and one who leaves after it is asked its class', async ({
  page,
}) => {
  await page.goto('/');
  await press(page);
  await aims(page);
  await throwByKeys(page, -10, 18);
  await expect(track(page)).toHaveAttribute('data-phase', 'fly', SLOW);
  await aims(page);
  await track(page).getByRole('button', { name: 'Koju' }).tap();
  await expect(start(page)).toBeVisible();

  await press(page);
  await clear(page);
  await expect(card(page)).toBeVisible(SLOW);
  // Closed over the card, and opened again another day.
  await page.goto('/');
  await expect(question(page)).toBeVisible();
  await question(page).getByRole('button', { name: 'Lasteaias' }).tap();
  await page.reload();
  await question(page).getByRole('button', { name: '1. klassis' }).tap();
  await expect(page.getByTestId('path-slot-0')).toHaveAttribute('data-state', 'done');
});

test('with little movement and no sound', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const learner = withoutClass();
  await seedStore(page, { ...onlyLearner(learner), soundEnabled: false }, { once: true });
  await page.goto('/');
  // Nothing beats, so a plain press finds it still.
  await play(page).tap();
  await clear(page);
  await expect(card(page).getByRole('heading')).toHaveText('Tabasid!', SLOW);
  await card(page).getByRole('button', { name: 'Edasi' }).tap();
  await question(page).getByRole('button', { name: '1. klassis' }).tap();
  await expect(page.getByTestId('path-slot-0')).toHaveAttribute('data-state', 'done');
});

test('a class in the address of a game is an answer, so home has no first throw', async ({
  page,
}) => {
  await page.goto('/games/lallipall?first&klass=1');
  await expect(page.getByTestId('lalli-map')).toBeVisible(SLOW);
  await page.goto('/');
  await expect(page.getByTestId('path-tray')).toBeVisible();
  await expect(start(page)).toHaveCount(0);
});

test('another learner is one press away, and each has its own first screen', async ({ page }) => {
  const known = learnerProfile('Mari', 'mari');
  const fresh = withoutClass('uus');
  await seedStore(page, { ...onlyLearner(fresh), learners: [fresh, known] });
  await page.goto('/');
  await expect(start(page)).toBeVisible();
  await page.getByRole('button', { name: 'Kes mängib?' }).tap();
  await expect(page.getByRole('link', { name: 'Vanemale' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Mari' }).tap();
  await expect(page.getByTestId('path-tray')).toBeVisible();
  await page.getByTestId('learner-chip').tap();
  await page.getByRole('dialog').getByRole('button', { name: 'Mängija' }).tap();
  await expect(start(page)).toBeVisible();
});

test('without 3D the way leads on to the class, and no game asks for it any more', async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await press(page);
  await page.getByRole('alert').getByRole('button', { name: 'Edasi' }).tap();
  await question(page).getByRole('button', { name: '1. klassis' }).tap();
  await expect(page.getByTestId('path-tray')).toBeVisible();
  await expect(page.getByTestId('path-tray')).not.toContainText('Lallipall');
});

test('a path dealt before this begins with the throw too', async ({ page }) => {
  const base = withoutClass('uus');
  const slots = ['pattern', 'robo_path', 'letter_match'].map((gameId) => ({ gameId, done: false }));
  const learner = { ...base, meta: { ...base.meta, path: { day: '2026-12-01', slots } } };
  await seedStore(page, onlyLearner(learner), { once: true });
  await page.goto('/');
  await press(page);
  await clear(page);
  await card(page).getByRole('button', { name: 'Edasi' }).tap(SLOW);
  await question(page).getByRole('button', { name: '1. klassis' }).tap();
  await expect(page.getByTestId('path-slot-0')).toContainText('Lallipall');
  await expect(page.getByTestId('path-slot-0')).toHaveAttribute('data-state', 'done');
});
