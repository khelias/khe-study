import {
  checkEveryScreen,
  expect,
  goHome,
  learnerAtLevel,
  outOfReach,
  SCREENS,
  seedForPlay,
  test,
  type Page,
} from './fixtures';
import { EMPTY_BALL, type BallState } from '../src/engine/lallipall';
import { TRACKS } from '../src/games/lallipall/tracks';

const round = (page: Page) => page.getByTestId('lalli-round');
const duel = (page: Page) => page.getByTestId('lalli-duel');
const hearts = (page: Page) => page.getByTestId('round-lives');
/** Without a graphics card, as in CI, the field moves slower than the clock. */
const SLOW = { timeout: 45_000 };

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

async function openGame(
  page: Page,
  {
    ball = {},
    level = 1,
    shown = true,
    keys = false,
    ...more
  }: {
    ball?: Partial<BallState>;
    level?: number;
    shown?: boolean;
    keys?: boolean;
    soundEnabled?: boolean;
  } = {},
): Promise<void> {
  const seed = learnerAtLevel('lallipall', level);
  const base = seed.activeLearnerProfile;
  const learner = {
    ...base,
    ball: { ...EMPTY_BALL, ...ball },
    meta: { ...base.meta, movesShown: shown ? ['lallipall'] : [] },
  };
  await seedForPlay(
    page,
    { ...seed, ...more, learners: [learner], activeLearnerProfile: learner },
    { once: true },
  );
  await page.goto('/study/choose');
  if (!keys) return pick(page);
  await pressByKeys(page, page.getByRole('button', { name: /^Lenda, Lallipall/ }));
  await waits(page);
}
/** Goes to a button with Tab alone, and presses it. */
async function pressByKeys(page: Page, button: ReturnType<Page['getByRole']>): Promise<void> {
  const isOn = () => button.evaluate((one) => one === document.activeElement);
  for (let i = 0; i < 80 && !(await isOn()); i++) await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await page.keyboard.press('Enter');
}
const pick = async (page: Page) => {
  await page.getByRole('button', { name: /^Lenda, Lallipall/ }).click();
  await waits(page);
};
const waits = (page: Page) => expect(round(page)).toHaveAttribute('data-phase', 'aim', SLOW);

/** Aims by the arrow keys, from half strength straight ahead, and lets go. */
async function throwByKeys(page: Page, harder: number, right: number): Promise<void> {
  const press = async (key: string, times: number) => {
    for (let i = 0; i < times; i++) await page.keyboard.press(key);
  };
  await press(harder < 0 ? 'ArrowDown' : 'ArrowUp', Math.abs(harder));
  await press(right < 0 ? 'ArrowLeft' : 'ArrowRight', Math.abs(right));
  await page.keyboard.press('Space');
}
const beside = (page: Page) => throwByKeys(page, -10, 18);
/** What clears the first track of each place at once. */
const CLEARS = [
  ['bog-1', 0],
  ['ice-1', 0],
  ['beach-1', -1],
] as const;

/** Pulls him back with a finger, the way a child does. */
async function pull(page: Page, down: number, across = 0): Promise<void> {
  const finger = await page.context().newCDPSession(page);
  const { width, height } = page.viewportSize()!;
  const touch = (type: 'touchStart' | 'touchMove', k: number) =>
    finger.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: [{ x: width / 2 + across * k, y: height * 0.55 + down * k }],
    });
  await touch('touchStart', 0);
  for (let i = 1; i <= 6; i++) await touch('touchMove', i / 6);
  await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('by keys alone: three cleared tracks, a hat with the third, and the round ends', async ({
  page,
}) => {
  await openGame(page, { keys: true });
  for (const [track, right] of CLEARS) {
    await expect(round(page)).toHaveAttribute('data-track', track, SLOW);
    await waits(page);
    await throwByKeys(page, 2, right);
    await expect(round(page)).toHaveAttribute('data-phase', 'joy', SLOW);
  }
  await expect(page.getByTestId('lalli-new-hat')).toContainText('Said tutimütsi!', SLOW);
  await pressByKeys(page, page.getByRole('button', { name: 'Edasi' }));
  await expect(page.getByTestId('round-end')).toBeVisible(SLOW);
});

test('a lost track costs a life and is laid again', async ({ page }) => {
  await openGame(page);
  await expect(hearts(page)).toHaveAccessibleName(/3/);
  for (let i = 0; i < 3; i++) {
    await waits(page);
    await beside(page);
    await expect(round(page)).toHaveAttribute('data-phase', 'fly');
  }
  await expect(round(page)).toHaveAttribute('data-phase', 'lost', SLOW);
  await expect(hearts(page)).toHaveAccessibleName(/2/, SLOW);
  await waits(page);
  await expect(round(page)).toHaveAttribute('data-track', 'bog-1');
});

test('the menu holds him in the air, and a round left goes on where it was', async ({ page }) => {
  await openGame(page);
  await throwByKeys(page, 2, 0);
  await expect(round(page)).toHaveAttribute('data-track', 'ice-1', SLOW);
  await waits(page);
  await beside(page);
  await page.getByRole('button', { name: 'Seaded' }).click();
  await page.waitForTimeout(3000);
  await expect(round(page)).toHaveAttribute('data-phase', 'fly');
  await page.keyboard.press('Escape');
  await waits(page);
  await expect(page.getByLabel('Viskeid alles: 2')).toBeVisible();

  await goHome(page);
  await pick(page);
  await expect(round(page)).toHaveAttribute('data-track', 'ice-1');
  await expect(page.getByLabel('Viskeid alles: 2')).toBeVisible();
});

test('a hand shows the first pull, and a finger makes it', async ({ page }) => {
  await openGame(page, { shown: false });
  await expect(page.getByTestId('first-move')).toBeVisible();
  await pull(page, 100);
  await expect(round(page)).toHaveAttribute('data-phase', 'fly');
  await expect(page.getByTestId('first-move')).toHaveCount(0);
});

test('two play by touch to the end, and go back to the round', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Kahekesi' }).click();
  for (let i = 0; i < 6; i++) {
    await expect(duel(page)).toHaveAttribute('data-phase', 'aim', SLOW);
    await expect(duel(page)).toHaveAttribute('data-turn', i % 2 === 0 ? 'green' : 'red');
    await pull(page, 40, -120);
    await expect(duel(page)).toHaveAttribute('data-phase', 'fly');
  }
  await expect(page.getByTestId('lalli-duel-end')).toBeVisible(SLOW);
  await page.getByTestId('lalli-duel-end').getByRole('button', { name: 'Tagasi' }).click();
  await waits(page);
  await expect(hearts(page)).toHaveAccessibleName(/3/);
});

test('the hats, the signs and the prompt are in reach on every screen', async ({ page }) => {
  const cleared = TRACKS.slice(0, 7).map(({ id }) => id);
  await openGame(page, { ball: { cleared, hat: 'goggles' }, level: 2 });
  await checkEveryScreen(page, '[data-testid="lalli-round"] button', 'the round');
  await page.getByRole('button', { name: 'Mütsid' }).click();
  for (const viewport of SCREENS) {
    await page.setViewportSize(viewport);
    await expect.poll(() => outOfReach(page, '[data-testid="lalli-hats"] button', 44)).toEqual([]);
  }
  await page.getByRole('button', { name: 'Järgmine' }).click();
  await expect(page.getByText('Läbi veel 3 uut rada')).toBeVisible();
  await page.getByRole('button', { name: 'Valmis' }).click();
  await waits(page);
});

test('a cleared track is played again by itself, from the frog too, for its golden crate', async ({
  page,
}) => {
  await openGame(page, { ball: { cleared: ['bog-1', 'bog-2'] }, level: 2 });
  await page.getByRole('button', { name: 'Rajad' }).click();
  const tracks = page.getByTestId('lalli-tracks');
  await expect(
    tracks.getByRole('button', { name: 'Rada 3, veel läbimata' }).first(),
  ).toBeDisabled();
  for (const viewport of SCREENS) {
    await page.setViewportSize(viewport);
    const open = '[data-testid="lalli-tracks"] button:not(:disabled)';
    await expect.poll(() => outOfReach(page, open, 44)).toEqual([]);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await tracks.getByRole('button', { name: 'Rada 2', exact: true }).click();
  const solo = page.getByTestId('lalli-solo');
  await expect(solo).toHaveAttribute('data-phase', 'aim', SLOW);
  await throwByKeys(page, -2, 0);
  await expect(solo).toHaveAttribute('data-phase', 'again', SLOW);
  await throwByKeys(page, 8, 5);
  await expect(solo).toHaveAttribute('data-phase', 'golden', SLOW);
  await expect(page.getByText('Kuldne! Kõik ühe viskega!')).toBeVisible();
  await page.getByRole('button', { name: 'Tagasi' }).click();
  await expect(tracks.getByRole('button', { name: 'Rada 2, kuldne kast' })).toBeVisible();
  await expect(tracks).toContainText('1 / 24');
  await page.getByRole('button', { name: 'Tagasi' }).click();
  await waits(page);
  await expect(hearts(page)).toHaveAccessibleName(/3/);
});

test('the frog waits for a second pull of the finger in a round', async ({ page }) => {
  await openGame(page, { level: 2 });
  await pull(page, 110);
  await expect(round(page)).toHaveAttribute('data-phase', 'again', SLOW);
  await pull(page, 190, -40);
  await expect(round(page)).toHaveAttribute('data-phase', 'fly');
});

test('plays with little movement and no sound', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openGame(page, { soundEnabled: false });
  await throwByKeys(page, 2, 0);
  await expect(round(page)).toHaveAttribute('data-track', 'ice-1', SLOW);
});

test('says so where there is no 3D', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await seedForPlay(page);
  await page.goto('/study/games/lallipall');
  await expect(page.getByRole('alert')).toContainText('ei tööta');
});
