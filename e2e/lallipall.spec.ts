import {
  checkEveryScreen,
  expect,
  goHome,
  learnerAtLevel,
  outOfReach,
  promptFits,
  SCREENS,
  seedForPlay,
  test,
  type Page,
} from './fixtures';
import { bringerOf, EMPTY_BALL, FRIENDS, type BallState } from '../src/engine/lallipall';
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
  await page.goto('/choose');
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

/** One finger on the middle of the screen, the way a browser feels it. */
async function finger(page: Page) {
  const own = await page.context().newCDPSession(page);
  const { width, height } = page.viewportSize()!;
  const at = (across = 0, down = 0) => [{ x: width / 2 + across, y: height * 0.55 + down }];
  const send = (type: string, touchPoints: { x: number; y: number }[]) =>
    own.send('Input.dispatchTouchEvent', {
      type: type as 'touchStart',
      touchPoints,
    });
  return {
    down: (across?: number, up?: number) => send('touchStart', at(across, up)),
    move: (across: number, up: number) => send('touchMove', at(across, up)),
    lift: () => send('touchEnd', []),
    cancel: () => send('touchCancel', []),
  };
}
/** Pulls him back with a finger, the way a child does. */
async function pull(page: Page, down: number, across = 0): Promise<void> {
  const one = await finger(page);
  await one.down();
  for (let i = 1; i <= 6; i++) await one.move((across * i) / 6, (down * i) / 6);
  await one.lift();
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
  await expect(tracks).toContainText('1 / 35');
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

const says = (page: Page) => page.getByTestId('world-prompt');
const throwFriend = async (page: Page, name: string, across = 0) => {
  await page.getByRole('button', { name }).tap();
  await expect(page.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
  await pull(page, 80, across);
  await expect(round(page)).toHaveAttribute('data-phase', 'fly');
};
const FRIENDLY = { cleared: FRIENDS.map(bringerOf) };

test('a friend comes at the end of a round, and then the hat that is due', async ({ page }) => {
  await openGame(page, { ball: { cleared: ['a', 'b', 'c'], since: 6 } });
  for (const [track, right] of CLEARS.slice(0, 2)) {
    await expect(round(page)).toHaveAttribute('data-track', track, SLOW);
    await waits(page);
    await throwByKeys(page, 2, right);
    await expect(round(page)).toHaveAttribute('data-phase', 'joy', SLOW);
  }
  await expect(round(page)).toHaveAttribute('data-track', 'friend-nunnu', SLOW);
  await waits(page);
  await expect(says(page)).toContainText('Nunnupalli kiiver lõhub müüri.');
  await throwByKeys(page, 1, 0);
  // His touch counts once, and as soon as he can.
  await expect(async () => {
    await page.keyboard.press('Space');
    await expect(says(page)).not.toContainText('tormab', { timeout: 100 });
  }).toPass(SLOW);
  await expect(page.getByTestId('lalli-arrival')).toContainText('Nunnupall tuli sulle appi!', SLOW);
  await page.getByRole('button', { name: 'Edasi' }).tap();
  // The hat the same track brings comes after.
  await expect(page.getByTestId('lalli-new-hat')).toContainText('Said ujumisprillid!');
  await page.getByRole('button', { name: 'Edasi' }).tap();
  await expect(page.getByTestId('round-end')).toBeVisible(SLOW);
});

test('Muki stops the time for a finger that shows the way, also after one that was taken away', async ({
  page,
}) => {
  await openGame(page, { ball: FRIENDLY });
  await throwFriend(page, 'Mukipall', -40);
  const one = await finger(page);
  await expect(async () => {
    await one.down();
    await one.lift();
    await expect(round(page)).toHaveAttribute('data-phase', 'point', { timeout: 100 });
  }).toPass(SLOW);
  await one.down();
  await one.move(20, -60);
  await one.cancel();
  await page.waitForTimeout(300);
  await expect(round(page)).toHaveAttribute('data-phase', 'point');
  await one.down();
  await one.move(0, -120);
  await one.lift();
  await expect(round(page)).toHaveAttribute('data-phase', /fly|back|joy/, SLOW);
  await expect(round(page)).toHaveAttribute('data-phase', /aim|joy/, SLOW);
});

test('Liisu is steered by a finger that stays, and falls when it is taken away', async ({
  page,
}) => {
  await openGame(page, { ball: FRIENDLY });
  for (const end of ['lift', 'cancel'] as const) {
    await waits(page);
    await throwFriend(page, 'Liisupall', -110);
    await expect(says(page)).toContainText('Hoia sõrme ekraanil');
    const one = await finger(page);
    // Further away from the crates, so that none falls.
    await one.down(60);
    // She floats, so there is nothing more to say.
    await expect(says(page)).not.toContainText('Hoia sõrme ekraanil', SLOW);
    await one.move(120, 0);
    await page.waitForTimeout(200);
    await one[end]();
    await expect(round(page)).toHaveAttribute('data-phase', 'aim', SLOW);
  }
});

test('all who can be thrown are in reach on every screen', async ({ page }) => {
  await openGame(page, { ball: FRIENDLY });
  await expect(page.getByRole('group', { name: 'Keda viskad?' }).getByRole('button')).toHaveCount(
    6,
  );
  await checkEveryScreen(page, '[data-testid="lalli-round"] button', 'the round with the friends');
  // On a phone that lies the longest line stands beside the faces, not on them.
  await page.setViewportSize({ width: 667, height: 375 });
  await page.getByRole('button', { name: 'Krästupall' }).tap();
  await expect(says(page)).toContainText('Kastid jäävad Krästupalli külge kinni.');
  await promptFits(page, 'the round on a phone that lies');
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
  await page.goto('/games/lallipall');
  await expect(page.getByRole('alert')).toContainText('ei tööta');
});

test('the draft at ?proov: a friend is put on the stone, a track is cleared, and there is a way back', async ({
  page,
}) => {
  await openGame(page);
  await page.goto('/games/lallipall?proov');
  const draft = page.getByTestId('lalli-draft');
  await expect(draft).toHaveAttribute('data-phase', 'aim', SLOW);
  // Keys are heard once the track is laid.
  await expect(page.getByTestId('lalli-crates')).toHaveAttribute('data-left', '2', SLOW);
  // Throws are not counted out: a miss is followed by another, a little harder or softer.
  for (const harder of [1, -1, 2, -2, 3, 4]) {
    await throwByKeys(page, harder, 0);
    await expect(draft).toHaveAttribute('data-phase', 'fly', SLOW);
    await expect(draft).toHaveAttribute('data-phase', /aim|done/, SLOW);
    if ((await draft.getAttribute('data-phase')) === 'done') break;
  }
  await expect(page.getByTestId('lalli-draft-end')).toBeVisible();

  for (let level = 1; level < 6; level++)
    await page.getByRole('button', { name: 'Järgmine tase' }).click();
  await expect(draft).toHaveAttribute('data-number', '16');
  await expect(draft).toHaveAttribute('data-phase', 'aim', SLOW);
  const ossu = draft.locator('[data-friend=ossu]');
  await expect(ossu).not.toHaveClass(/lalli-placed/);
  await ossu.click();
  await expect(ossu).toHaveClass(/lalli-placed/);

  await draft.getByRole('button', { name: 'Tagasi' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('the draft: a cleared level brings a crate, and the one in it plays on the next level', async ({
  page,
}) => {
  await openGame(page);
  await page.evaluate(() =>
    localStorage.setItem('lallipall_draft', JSON.stringify({ at: 0, won: { 1: 3, 2: 1 } })),
  );
  await page.goto('/games/lallipall?proov');
  const draft = page.getByTestId('lalli-draft');
  await expect(page.getByTestId('lalli-crates')).toHaveAttribute('data-left', '2', SLOW);
  for (const harder of [1, -1, 2, -2, 3, 4]) {
    await throwByKeys(page, harder, 0);
    await expect(draft).toHaveAttribute('data-phase', 'fly', SLOW);
    await expect(draft).toHaveAttribute('data-phase', /aim|done/, SLOW);
    if ((await draft.getAttribute('data-phase')) === 'done') break;
  }
  await draft.getByRole('button', { name: 'Ava kast' }).click(SLOW);
  await expect(draft.getByRole('heading')).toHaveText('Kastis oli konn!');
  await draft.getByRole('button', { name: 'Mängi konnaga' }).click();
  await expect(draft).toHaveAttribute('data-number', '4');

  // One that was earned but not opened waits for the child.
  const own = await page.evaluate(() =>
    Object.keys(localStorage).find((key) => key.startsWith('lallipall_draft:'))!,
  );
  await page.evaluate(
    (key) => localStorage.setItem(key, JSON.stringify({ at: 1, won: { 0: 3, 1: 3, 2: 1 } })),
    own,
  );
  await page.reload();
  await draft.getByRole('button', { name: 'Ava kast' }).click(SLOW);
  await draft.getByRole('button', { name: 'Mängi konnaga' }).click();

  // Once opened it does not come again.
  await page.reload();
  await expect(draft).toHaveAttribute('data-number', '4', SLOW);
  const kept = await page.evaluate((key) => localStorage.getItem(key), own);
  expect(JSON.parse(kept!)).toMatchObject({ opened: [1] });
});
