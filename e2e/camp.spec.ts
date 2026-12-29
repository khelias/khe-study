import { expect, learnerProfile, seedForPlay, test, type Page } from './fixtures';
import { APP_KEY } from '../src/games/data';
import { CAMPS, createCamps, type CampPlace } from '../src/meta/camps';
import { GUESTS } from '../src/meta/guests';
import { everyThing } from '../src/meta/__tests__/full';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

/** Every camp full; home shows the one the last guest came to, five to each, the sea first. */
async function openCamp(page: Page, guests: number, food: string[]): Promise<void> {
  const learner = {
    ...learnerProfile('Mia', 'mia'),
    camps: { ...createCamps(), sets: 32, at: 3, things: everyThing },
    guests: { here: GUESTS.slice(0, guests), owed: 0 },
    food,
  };
  await seedForPlay(
    page,
    { learners: [learner], activeLearnerId: 'mia', activeLearnerProfile: learner },
    { once: true },
  );
  await page.goto('/');
  await expect(page.locator('[data-camp-thing]')).toHaveCount(8);
}

const pan = (page: Page) =>
  page
    .locator('.scene-pans')
    .evaluate((scene) => Math.round(Number(getComputedStyle(scene).getPropertyValue('--pan'))));

const storedFood = (page: Page) =>
  page.evaluate((key) => {
    const store = JSON.parse(window.localStorage.getItem(key) ?? '{}') as {
      state: { activeLearnerProfile: { food: string[] } };
    };
    return store.state.activeLearnerProfile.food;
  }, APP_KEY);

/** A finger, since a mouse does not show what a browser does with a touch of its own. */
async function finger(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at: [number, number][]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y]) => ({ x, y })) });
  return async (from: [number, number], to: [number, number]) => {
    await send('touchStart', [from]);
    for (let step = 1; step <= 8; step++) {
      const part = (a: number, b: number) => a + ((b - a) * step) / 8;
      await send('touchMove', [[part(from[0], to[0]), part(from[1], to[1])]]);
      await page.waitForTimeout(16);
    }
    await send('touchEnd', []);
  };
}

const PLACES: [CampPlace, number][] = [
  ['sea', 5],
  ['summer', 10],
  ['autumn', 15],
  ['winter', 20],
];
for (const [place, guests] of PLACES) {
  test(`a full ${place} camp is moved by the finger and by its arrow, and everybody can be reached`, async ({
    page,
  }) => {
    await openCamp(page, guests, []);
    await expect(page.locator(`[data-camp-thing="${CAMPS[place].big}"]`)).toBeAttached();
    await expect.poll(() => pan(page)).toBe(0);

    /** Whose middle is on the screen and not under anything else that is pressed. */
    const reached = () =>
      page.locator('[data-camp-touch]').evaluateAll((all) =>
        all
          .filter((one) => {
            const { left, top, width, height } = one.getBoundingClientRect();
            const hit = document.elementFromPoint(left + width / 2, top + height / 2);
            return hit !== null && one.contains(hit);
          })
          .map((one) => (one as HTMLElement).dataset.campTouch!),
      );
    const seen = new Set(await reached());

    const swipe = await finger(page);
    // Twice, as how far one glides hangs on how quickly the computer moves the finger.
    for (let time = 0; time < 2; time++) await swipe([360, 300], [40, 300]);
    await expect.poll(() => pan(page)).toBe(390);
    for (const who of await reached()) seen.add(who);
    // Those who live there, the squirrel and the guests.
    expect(seen.size).toBe(6 + 1 + 5);

    await page.getByTestId('scene-arrow').tap();
    await expect.poll(() => pan(page)).toBe(0);
  });
}

test('food lies in the camp until somebody who eats it gets it', async ({ page }) => {
  await openCamp(page, 10, ['berries', 'beetle']);
  const panel = page.getByTestId('home-panel');
  const food = page.getByTestId('camp-food');
  await expect(food).toHaveCount(1);
  await expect(panel).toContainText('Kes mida sööb?');

  const middle = async (one: ReturnType<Page['locator']>): Promise<[number, number]> => {
    const box = (await one.boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2];
  };
  // Carried by the finger to one who eats it.
  const carry = await finger(page);
  await carry(await middle(food), await middle(page.locator('[data-camp-touch="bear"]')));
  await expect(panel).toContainText('Nämm, kui hea!');
  await expect.poll(() => storedFood(page)).toEqual(['beetle']);

  // Tapped, and then the one it is for.
  await expect(food).toHaveCount(1, { timeout: 10_000 });
  await food.tap();
  await page.locator('[data-camp-touch="rabbit"]').tap();
  await expect(panel).toContainText('Kes sööb?');
  expect(await storedFood(page)).toEqual(['beetle']);
  await page.locator('[data-camp-touch="hedgehog"]').tap();
  await expect.poll(() => storedFood(page)).toEqual([]);
  await page.reload();
  await expect(page.locator('[data-camp-thing]')).toHaveCount(8);
  await expect(food).toHaveCount(0);
});

test('a swipe that begins on an animal moves the camp and touches nobody', async ({ page }) => {
  await openCamp(page, 10, ['berries']);
  await page.getByTestId('camp-food').tap();
  const bear = (await page.locator('[data-camp-touch="bear"]').boundingBox())!;
  const swipe = await finger(page);
  const y = bear.y + bear.height / 2;
  await swipe([bear.x + bear.width / 2, y], [10, y]);
  await expect.poll(() => pan(page)).toBeGreaterThan(50);
  await page.waitForTimeout(400);
  expect(await storedFood(page)).toEqual(['berries']);
});

test('no screen shows more than the picture, and a mouse let go outside does not hold it', async ({
  page,
}) => {
  await openCamp(page, 10, []);
  for (const [width, height] of [
    [1920, 950],
    [1440, 789],
    [2560, 1300],
    [820, 1180],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(async () => {
        const box = (await page.locator('.scene-pans > img').first().boundingBox())!;
        return box.x <= 0 && box.x + box.width >= width - 1;
      }, `${width}x${height}`)
      .toBe(true);
  }
  await page.setViewportSize({ width: 500, height: 800 });
  await expect(page.getByTestId('scene-arrow')).toBeVisible();
  const start = await pan(page);
  await page.mouse.move(250, 420);
  await page.mouse.down();
  await page.mouse.move(250, 700);
  await page.mouse.up();
  await page.mouse.move(250, 420);
  await page.mouse.move(100, 420, { steps: 5 });
  expect(await pan(page)).toBe(start);
});

test('a tablet shows the whole camp at once, and it stays where it is', async ({ page }) => {
  await page.setViewportSize({ width: 1480, height: 924 });
  await openCamp(page, 10, []);
  await expect(page.getByTestId('scene-arrow')).toHaveCount(0);
  const everybody = page.locator('[data-camp-touch]:not([data-camp-touch="him"])');
  const places = () =>
    everybody.evaluateAll((all) => all.map((one) => Math.round(one.getBoundingClientRect().x)));
  await expect.poll(async () => (await places()).every((x) => x > 0 && x < 1420)).toBe(true);
  const before = await places();
  const swipe = await finger(page);
  await swipe([1000, 300], [400, 300]);
  expect(await places()).toEqual(before);
});
