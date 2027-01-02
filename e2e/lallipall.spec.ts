import { APP_KEY } from '../src/games/appKey';
import { EMPTY_CLIMB, firstOf, type Climb } from '../src/engine/lallipall';
import { localDay } from '../src/meta/path';
import {
  aims,
  card,
  carry,
  clear,
  finger,
  middleOf,
  pull,
  SLOW,
  throwByKeys,
  track,
} from './lalliPlay';
import {
  expect,
  feedLater,
  goHome,
  learnerAtLevel,
  outOfReach,
  pressMain,
  SCREENS,
  seedForPlay,
  test,
  type Page,
} from './fixtures';

const map = (page: Page) => page.getByTestId('lalli-map');
const duel = (page: Page) => page.getByTestId('lalli-duel');
const stone = (page: Page, number: number) => map(page).locator(`[data-track="${number}"]`);

test.describe.configure({ timeout: 180_000 });
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

interface Seeded {
  /** What the child has on the map, or everything else its profile keeps. */
  ladder?: Partial<Climb>;
  learner?: object;
  path?: string[];
  soundEnabled?: boolean;
  address?: string;
}
/** The game on its map, as this child has left it. */
async function openGame(
  page: Page,
  { ladder = {}, learner: more = {}, path, address = '/games/lallipall', ...rest }: Seeded = {},
): Promise<void> {
  const seed = learnerAtLevel('lallipall', 1);
  const base = seed.activeLearnerProfile;
  const day = localDay(Date.now());
  const slots = path?.map((gameId) => ({ gameId, done: false }));
  const learner = {
    ...base,
    ladder: { ...EMPTY_CLIMB, ...ladder },
    ...(slots && { meta: { ...base.meta, path: { day, slots } } }),
    ...more,
  };
  await seedForPlay(
    page,
    { ...seed, ...rest, learners: [learner], activeLearnerProfile: learner },
    { once: true },
  );
  await page.goto(address);
  await expect(map(page)).toBeVisible(SLOW);
}
const readLadder = (page: Page) =>
  page.evaluate((key) => {
    const { state } = JSON.parse(localStorage.getItem(key)!) as {
      state: { activeLearnerProfile: { ladder: Climb } };
    };
    return state.activeLearnerProfile.ladder;
  }, APP_KEY);
/** Goes to a button with Tab alone, and presses it. */
async function pressByKeys(page: Page, button: ReturnType<Page['getByRole']>): Promise<void> {
  const isOn = () => button.evaluate((one) => one === document.activeElement);
  for (let i = 0; i < 80 && !(await isOn()); i++) await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  await page.keyboard.press('Enter');
}

const beside = (page: Page) => throwByKeys(page, -10, 18);

/** On every screen each of the controls is there to be pressed. */
async function within(page: Page, controls: string): Promise<void> {
  for (const viewport of SCREENS) {
    await page.setViewportSize(viewport);
    await expect
      .poll(() => outOfReach(page, controls, 44), {
        ...SLOW,
        message: `${controls} at ${viewport.width}`,
      })
      .toEqual([]);
  }
}

const wonTo = (tracks: number) =>
  Object.fromEntries(Array.from({ length: tracks }, (_, i) => [i, 3]));
test('opens on its map: the next track plays, a locked one does not, and there is a way back', async ({
  page,
}) => {
  await openGame(page, { ladder: { won: wonTo(4), opened: [1] } });
  await expect(map(page)).toHaveAttribute('data-next', '5');
  await expect(stone(page, 4)).toHaveAccessibleName('Rada 4, tähti: 3');
  await expect(stone(page, 6)).toHaveAccessibleName('Rada 6, lukus');
  await stone(page, 6).click({ force: true });
  await expect(map(page)).toBeVisible();

  await stone(page, 2).click();
  await expect(track(page)).toHaveAttribute('data-number', '2');
  await aims(page);
  await track(page).getByRole('button', { name: 'Tagasi' }).click();
  await page.getByRole('button', { name: 'Mängi rada 5' }).click();
  await expect(track(page)).toHaveAttribute('data-number', '5');
  await track(page).getByRole('button', { name: 'Tagasi' }).click();
  await map(page).getByRole('button', { name: 'Tagasi' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('a hand shows the first pull, a finger clears the track, and the card leads on', async ({
  page,
}) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Mängi rada 1' }).click();
  await aims(page);
  const hand = page.getByTestId('lalli-hand');
  await expect(hand).toBeVisible();
  // The same strengths as by the keys, told by how far the finger goes.
  await clear(page, (harder) => pull(page, 109 + harder * 7.6));
  await expect(hand).toHaveCount(0);
  await expect(card(page)).toBeVisible(SLOW);
  await expect(card(page).getByRole('heading')).toHaveText('Rada 1 tehtud!');
  await expect(card(page).getByRole('img', { name: 'Kastini on 2 rada' })).toBeVisible();
  expect((await readLadder(page)).won[0]).toBeGreaterThan(0);

  await card(page).getByRole('button', { name: 'Uuesti' }).click();
  await aims(page);
  await expect(hand).toHaveCount(0);
  await clear(page);
  await card(page).getByRole('button', { name: 'Edasi' }).click(SLOW);
  await expect(track(page)).toHaveAttribute('data-number', '2');
});

test('a miss puts out a star, and after many the next track opens', async ({ page }) => {
  // Five were missed on an earlier day, and a throw gets 90 s: one is about 57 frames, and a
  // GitHub machine without a graphics card has drawn barely more than one a second.
  const throwTime = { timeout: 90_000 };
  test.setTimeout(300_000);
  await openGame(page, { ladder: { missed: { 0: 5 } } });
  await page.getByRole('button', { name: 'Mängi rada 1' }).click();
  await aims(page);
  const lit = page.getByTestId('lalli-score').locator('.lalli-lit');
  await expect(lit).toHaveCount(3);
  const on = track(page).getByRole('button', { name: 'Järgmine rada' });
  for (let miss = 0; miss < 2; miss++) {
    await expect(on).toHaveCount(0);
    await beside(page);
    await expect(track(page)).toHaveAttribute('data-phase', 'fly', SLOW);
    await expect(track(page)).toHaveAttribute('data-phase', 'aim', throwTime);
    await expect(lit).toHaveCount(2);
    if (miss > 0) continue;
    await expect(page.getByTestId('lalli-hand')).toBeVisible();
    // To begin anew brings the stars back, and does not take the way past further off.
    await track(page).getByRole('button', { name: 'Uuesti' }).click();
    await expect(lit).toHaveCount(3);
  }
  await on.click();
  await expect(track(page)).toHaveAttribute('data-number', '2');
  expect(await readLadder(page)).toMatchObject({ won: {}, missed: { 0: 7 } });
});

test('a cleared level brings a crate, and the one in it plays on the next level', async ({
  page,
}) => {
  await openGame(page, { ladder: { won: { 1: 3, 2: 1 } } });
  await page.getByRole('button', { name: 'Mängi rada 1' }).click();
  await clear(page);
  await track(page).getByRole('button', { name: 'Ava kast' }).click(SLOW);
  await expect(card(page).getByRole('heading')).toHaveText('Kastis oli konn!', SLOW);
  await card(page).getByRole('button', { name: 'Mängi konnaga' }).click();
  await expect(track(page)).toHaveAttribute('data-number', '4');
  expect(await readLadder(page)).toMatchObject({ opened: [1] });
});

test('a crate that was earned opens from the map, and his hat is on him there', async ({
  page,
}) => {
  await openGame(page, { ladder: { won: wonTo(15), opened: [1, 2, 3, 4] } });
  await map(page).locator('.lalli-map-foot').getByRole('button', { name: 'Ava kast' }).click();
  const crate = track(page).getByRole('button', { name: 'Ava kast' });
  await expect(crate).toBeVisible(SLOW);
  await expect(page.getByTestId('lalli-score')).toHaveCount(0);
  // One that was left unopened is there the next time.
  await page.reload();
  await map(page).locator('.lalli-chest.lalli-earned').click(SLOW);
  await crate.click(SLOW);
  await expect(card(page).getByRole('heading')).toHaveText('Kastis oli tutimüts!', SLOW);
  // Straight on to a track with friends: he is clear of their row, as when it is opened from the map.
  await card(page).getByRole('button', { name: 'Edasi' }).click();
  await expect(track(page)).toHaveAttribute('data-number', '16');
  await aims(page);
  const clear = async () => {
    const him = await track(page).locator('.lalli-mark').first().boundingBox();
    const row = await track(page).locator('.lalli-tray').boundingBox();
    return row!.y - him!.y;
  };
  await track(page).locator('[data-friend=ossu]').click();
  await expect.poll(clear, SLOW).toBeGreaterThan(145);
  await track(page).getByRole('button', { name: 'Tagasi' }).click();
  await expect(map(page)).toHaveAttribute('data-next', '16');
  await expect(map(page).getByRole('button', { name: 'Ava kast' })).toHaveCount(0);
  expect((await readLadder(page)).opened).toContain(5);
});

test('the friends, the stones and the card are in reach on every screen', async ({ page }) => {
  await openGame(page, {
    ladder: { won: wonTo(59), opened: Array.from({ length: 18 }, (_, i) => i + 1) },
  });
  await page.getByRole('button', { name: 'Mängi rada 60' }).click();
  await aims(page);
  await within(page, '.lalli-tray button, .lalli-top button');
  await page.setViewportSize({ width: 390, height: 844 });
  const ossu = track(page).locator('[data-friend=ossu]');
  await ossu.click();
  await expect(ossu).toHaveAttribute('aria-pressed', 'true');
  await within(page, '.lalli-spot');
  await track(page).getByRole('button', { name: 'Rõngas 1' }).click();
  await expect(ossu).toHaveClass(/lalli-placed/);

  await page.setViewportSize({ width: 390, height: 844 });
  await track(page).getByRole('button', { name: 'Tagasi' }).click();
  await stone(page, 1).click();
  await clear(page);
  await expect(card(page)).toBeVisible(SLOW);
  await within(page, '.lalli-card button');
});

test('a friend goes from stone to stone by a finger, and the way there shows after a throw', async ({
  page,
}) => {
  await openGame(page, { ladder: { won: wonTo(29), opened: [1, 2, 3, 4, 5, 6, 7, 8, 9] } });
  await page.getByRole('button', { name: 'Mängi rada 30' }).click();
  await aims(page);
  const nunnu = track(page).locator('[data-friend=nunnu]');
  const stands = track(page).locator('[data-lift=nunnu]');
  await nunnu.click();
  await track(page).getByRole('button', { name: 'Rõngas 1' }).click();
  await expect(track(page).locator('.lalli-arrow-way')).toHaveCount(0);
  await throwByKeys(page, -3, -7);
  await expect(track(page)).toHaveAttribute('data-phase', 'fly', SLOW);
  await aims(page);
  await expect(track(page).locator('.lalli-arrow-way')).toBeVisible();

  const from = await middleOf(stands);
  const to = await middleOf(track(page).locator('.lalli-mark[data-nudge=to]'));
  // A finger that shakes over the head leaves them where they are.
  await carry(page, { x: from.x, y: from.y - 30 }, { x: from.x + 12, y: from.y - 30 });
  await expect(nunnu).toHaveClass(/lalli-placed/);
  // The camera may still be on its way back, so the place is only near.
  expect((await middleOf(stands)).x).toBeLessThan(from.x + 30);
  await carry(page, await middleOf(stands), to);
  await expect(track(page)).toHaveAttribute('data-phase', 'aim');
  await expect(track(page).locator('.lalli-arrow-way')).toHaveCount(0);
  await expect.poll(async () => (await middleOf(stands)).x).toBeGreaterThan(from.x + 60);
  // One picked in the row takes the place of who is touched on the field.
  await track(page).locator('[data-friend=ossu]').click();
  const at = await middleOf(stands);
  await page.touchscreen.tap(at.x, at.y - 30);
  await expect(track(page).locator('[data-lift=ossu]')).toBeVisible();
  await expect(stands).toHaveCount(0);
  await nunnu.click();
  await track(page).getByRole('button', { name: 'Rõngas 1' }).click();
  await expect(stands).toBeVisible();
  // Let go beside the stones they are back in the row.
  await carry(page, await middleOf(stands), { x: 40, y: 640 });
  await expect(stands).toHaveCount(0);
  await expect(nunnu).not.toHaveClass(/lalli-placed/);
});

test('by keys alone: from the map through a track to the next', async ({ page }) => {
  await openGame(page);
  await pressByKeys(page, page.getByRole('button', { name: 'Mängi rada 1' }));
  await clear(page);
  await expect(card(page)).toBeVisible(SLOW);
  await pressByKeys(page, card(page).getByRole('button', { name: 'Edasi' }));
  await expect(track(page)).toHaveAttribute('data-number', '2');
});

test("three cleared tracks are one of the day's games, also over two visits", async ({ page }) => {
  await openGame(page, { path: ['pattern', 'lallipall', 'robo_path'] });
  const again = async () => {
    await clear(page);
    await expect(card(page)).toBeVisible(SLOW);
  };
  await page.getByRole('button', { name: 'Mängi rada 1' }).click();
  await again();
  await card(page).getByRole('button', { name: 'Uuesti' }).click();
  await again();
  await card(page).getByRole('button', { name: 'Kaart' }).click();
  await map(page).getByRole('button', { name: 'Tagasi' }).click();
  await expect(page.getByTestId('path-slot-1')).not.toHaveAttribute('data-state', 'done');
  await page.getByTestId('path-play-1').click();
  await stone(page, 1).click(SLOW);
  await again();
  await card(page).getByRole('button', { name: 'Edasi' }).click();
  const end = page.getByTestId('round-end');
  await expect(end.getByTestId('path-progress')).toBeVisible();
  await expect(end.getByTestId('round-end-level')).toHaveCount(0);
  await pressMain(page, 'Järgmine mäng');
  await expect(page).toHaveURL(/\/games\/pattern/);
  await goHome(page);
  await feedLater(page);
  await expect(page.getByTestId('path-slot-1')).toHaveAttribute('data-state', 'done');
});

test('who played the game before the map begins further on, with the friends and the hat', async ({
  page,
}) => {
  const cleared = ['friend-nunnu', 'friend-ossu', ...Array.from({ length: 10 }, (_, i) => `t${i}`)];
  await openGame(page, {
    learner: { ball: { cleared, hat: 'goggles', since: 0 }, ladder: undefined },
    // The address of the draft leads to the game.
    address: '/games/lallipall?proov',
  });
  await expect(map(page)).toHaveAttribute('data-next', '13', SLOW);
  await expect(stone(page, 5)).toBeEnabled();
  await page.getByRole('button', { name: 'Mütsid' }).click(SLOW);
  await expect(page.getByRole('heading', { name: 'Ujumisprillid' })).toBeVisible(SLOW);
});

test('speaks English', async ({ page }) => {
  await openGame(page);
  await page.evaluate(() => localStorage.setItem('app_locale', 'en'));
  await page.reload();
  await page.getByRole('button', { name: 'Play track 1' }).click();
  await expect(track(page)).toContainText('Pull, aim and let go!', SLOW);
  await clear(page);
  await expect(card(page).getByRole('heading')).toHaveText('Track 1 done!', SLOW);
});

test('two play by touch to the end, and go back to the map', async ({ page }) => {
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
  await expect(map(page)).toBeVisible();
});

test('the map and the hats are in reach on every screen', async ({ page }) => {
  await openGame(page, { ladder: { won: wonTo(28), opened: [5, 9], hat: 'goggles' } });
  await within(page, '.lalli-map-foot button, .lalli-map .lalli-top button');
  await page.getByRole('button', { name: 'Mütsid' }).click();
  await expect(page.getByTestId('lalli-hats')).toBeVisible(SLOW);
  await within(page, '[data-testid="lalli-hats"] button');
  await page.getByRole('button', { name: 'Järgmine' }).click();
  await expect(page.getByText('Kastis pärast 30. rada')).toBeVisible();
  await page.getByRole('button', { name: 'Valmis' }).click();
  await expect(map(page)).toBeVisible();
});

test('the frog waits for a second pull of the finger', async ({ page }) => {
  await openGame(page, { ladder: { won: wonTo(3), opened: [1] } });
  await page.getByRole('button', { name: 'Mängi rada 4' }).click();
  await aims(page);
  await pull(page, 110);
  await expect(track(page)).toHaveAttribute('data-phase', 'again', SLOW);
  await pull(page, 190, -40);
  await expect(track(page)).toHaveAttribute('data-phase', 'fly');
});

/** The first track of a level, with every crate before it opened. */
const openLevel = async (page: Page, level: number) => {
  const opened = Array.from({ length: level }, (_, i) => i + 1);
  await openGame(page, { ladder: { won: wonTo(firstOf(level)), opened } });
  await page.getByRole('button', { name: `Mängi rada ${firstOf(level) + 1}` }).click();
  await aims(page);
};
const flight = (page: Page) => page.getByTestId('lalli-flight-pad');

test('Muki stops the time for a finger that shows the way, also after one that was taken away', async ({
  page,
}) => {
  await openLevel(page, 15);
  await pull(page, 80);
  await expect(flight(page)).toBeVisible(SLOW);
  const one = await finger(page);
  await expect(async () => {
    await one.down();
    await one.lift();
    await expect(track(page)).toHaveAttribute('data-phase', 'point', { timeout: 100 });
  }).toPass(SLOW);
  await one.down();
  await one.move(20, -60);
  await one.cancel();
  await page.waitForTimeout(300);
  await expect(track(page)).toHaveAttribute('data-phase', 'point');
  await one.down();
  await one.move(0, -120);
  await one.lift();
  await expect(track(page)).toHaveAttribute('data-phase', /aim|done|falls|shut|card/, SLOW);
});

test('with the hair of Liisu he is steered by a finger that stays, and falls without it', async ({
  page,
}) => {
  await openLevel(page, 8);
  for (const end of ['lift', 'cancel'] as const) {
    await aims(page);
    await pull(page, 80);
    await expect(track(page)).toContainText('Hoia sõrme ekraanil', SLOW);
    const one = await finger(page);
    // Further away from the crates, so that none falls.
    await one.down(100);
    // He floats, so there is nothing more to say.
    await expect(track(page)).not.toContainText('Hoia sõrme ekraanil', SLOW);
    await one.move(170, 0);
    await page.waitForTimeout(200);
    await one[end]();
    // On a slow machine the finger comes late, and he may have met all three by then.
    await expect(track(page)).toHaveAttribute('data-phase', /aim|card/, SLOW);
    if ((await track(page).getAttribute('data-phase')) === 'card')
      await page.getByRole('button', { name: 'Uuesti' }).last().click();
  }
});

test('a sound that the phone stopped without a word comes back with the next throw', async ({
  page,
}) => {
  // As an iPhone does after a lock or an alarm: it says `running`, and the clock stands until it was suspended.
  await page.addInitScript(() => {
    const own = AudioContext.prototype;
    const clock = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime')!;
    const suspend = Object.getOwnPropertyDescriptor(own, 'suspend')!.value as () => Promise<void>;
    let stoodAt: number | undefined;
    Object.defineProperty(own, 'currentTime', {
      get(this: AudioContext) {
        const now = clock.get!.call(this) as number;
        if (document.documentElement.dataset.sound === 'stops') return (stoodAt ??= now);
        return now;
      },
    });
    own.suspend = function (this: AudioContext) {
      document.documentElement.dataset.sound = 'back';
      return suspend.call(this);
    };
  });
  await openGame(page);
  await page.getByRole('button', { name: 'Mängi rada 1' }).click();
  await aims(page);
  const html = page.locator('html');
  await html.evaluate((one) => (one.dataset.sound = 'stops'));
  // The clock is looked at once a second.
  await page.waitForTimeout(2500);
  await pull(page, 60);
  await expect(html).toHaveAttribute('data-sound', 'back');
});

test('plays with little movement and no sound', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openGame(page, { soundEnabled: false });
  await expect(page.getByRole('button', { name: 'Heli' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Mängi rada 1' }).click();
  await clear(page);
  await expect(card(page)).toBeVisible(SLOW);
});

test('says so where there is no 3D, and the bar leads away', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await seedForPlay(page);
  await page.goto('/games/lallipall');
  await expect(page.getByRole('alert')).toContainText('ei tööta');
  await goHome(page);
});
