import {
  checkEveryScreen,
  changeProblem,
  expect,
  learnerAtLevel,
  outOfReach,
  SCREENS,
  seedForPlay,
  test,
  type Page,
} from './fixtures';
import { STAGE } from '../src/learner';
import { APP_KEY } from '../src/games/data';

async function openTrain(page: Page, more = ''): Promise<void> {
  await page.goto(`/games/pattern?seed=5${more}`);
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
}

const cars = (page: Page) => page.getByTestId('train-car');
const singer = (page: Page, who: string) => page.locator(`[data-qa-who="${who}"]`);
const go = (page: Page) => page.getByTestId('train-go');
/** The phase, and the right singers or the car the magpie swapped. */
const now = async (page: Page) =>
  ((await page.locator('[data-qa-goal]').getAttribute('data-qa-goal')) ?? '').split(' ');
const waitFor = (page: Page, phase: string) =>
  expect.poll(async () => (await now(page))[0], { timeout: 20_000 }).toBe(phase);

async function fill(page: Page, choose = (right: string[], car: number) => right[car]!) {
  const right = (await now(page))[1]!.split(',');
  for (let car = 0; car < right.length; car++) {
    const label = await cars(page).nth(car).getAttribute('aria-label');
    if (label?.endsWith('on tühi')) await singer(page, choose(right, car)).click();
  }
}

test('a wrong singer costs a life, and seven trains with a song between them end the round', async ({
  page,
}) => {
  test.setTimeout(150_000);
  const { activeLearnerProfile } = learnerAtLevel('pattern', 3, 3);
  const learner = { ...activeLearnerProfile, records: { echo: 9 } };
  await seedForPlay(page, {
    learners: [learner],
    activeLearnerProfile: learner,
    activeLearnerId: learner.id,
  });
  await openTrain(page);
  const lives = page.getByTestId('round-lives');
  const status = page.getByTestId('world-stage').getByRole('status');
  const done = page.getByTestId('round-goal').locator('.bg-study');

  await expect(status).toContainText('Kuula laulu!');
  await fill(page, (right, car) => right.find((who) => who !== right[car])!);
  await go(page).click();
  await expect(status).toHaveText('Laul läks sassi!', { timeout: 10_000 });
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  await waitFor(page, 'seat');

  for (let train = 1; train <= 4; train++) {
    await fill(page);
    await go(page).click();
    await expect(done).toHaveCount(train, { timeout: 15_000 });
    if (train < 4) await waitFor(page, 'listen');
  }
  await expect(status).toHaveText('Tee oma laul!');
  await singer(page, 'owl').click();
  await go(page).click();
  await waitFor(page, 'ride');
  await waitFor(page, 'seat');
  await page.getByTestId('train-on').click();

  for (let train = 5; train <= 7; train++) {
    await waitFor(page, 'find');
    const bad = Number((await now(page))[1]);
    await cars(page).nth(bad).click();
    await expect(done).toHaveCount(train);
  }
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Tehtud!', {
    timeout: 6_000,
  });
  // One that this round did not break.
  await expect(page.getByTestId('round-end-record')).toHaveText(
    'Sinu pikim järele lauldud laul: 9 looma',
  );
});

const CONTROLS = '[data-testid^="train-"]:not(div), [data-testid="hint-lamp"], [data-tip] button';

test('every car, singer and button can be reached on every screen', async ({ page }) => {
  await seedForPlay(page, { ...learnerAtLevel('pattern', 5, 5), stars: 9 });
  await openTrain(page);
  const right = ['bear', 'duck', 'owl', 'mouse', 'bear', 'duck', 'owl', 'mouse'];
  await changeProblem(page, {
    uid: 'four',
    tasks: [{ kind: 'fill', right, empty: [0, 1, 2, 3, 4] }],
  });
  await expect(page.getByTestId('train-singer')).toHaveCount(4);
  await checkEveryScreen(page, CONTROLS, 'the train');
});

/** A learner of grade 2, who has the board and the song to repeat. */
const inGrade2 = (level: number, more: Record<string, unknown> = {}) => {
  const { activeLearnerProfile } = learnerAtLevel('pattern', level, level);
  const learner = { ...activeLearnerProfile, schoolStage: STAGE.grade2, ...more };
  return { learners: [learner], activeLearnerId: learner.id, activeLearnerProfile: learner };
};
const FILL = {
  uid: 'one',
  tasks: [
    {
      kind: 'fill',
      right: ['bear', 'duck', 'bear', 'duck', 'bear', 'duck', 'bear', 'duck'],
      empty: [6, 7],
    },
  ],
};

test('three sizes and every car can be reached on every screen', async ({ page }) => {
  await seedForPlay(page, { ...inGrade2(5), stars: 9 });
  await openTrain(page);
  const right = ['bear', 'duck', 'owl', 'duck', 'bear', 'duck', 'owl', 'duck'];
  const cast = Object.fromEntries(
    ['bear', 'duck', 'owl'].map((part, i) => [part, { who: 'rooster', height: i * 2 }]),
  );
  await changeProblem(page, {
    uid: 'three',
    tasks: [{ kind: 'fill', right, empty: [4, 5, 6, 7], cast }],
    families: [],
  });
  await expect(singer(page, 'owl')).toHaveAccessibleName('väike kukk');
  await checkEveryScreen(page, CONTROLS, 'the family');
});

test('the draft at ?proov: two trains carry a family, and the second one hides under leaves', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await seedForPlay(page, inGrade2(7));
  await openTrain(page, '&proov');
  const says = page.getByTestId('world-stage').getByRole('status');
  const done = page.getByTestId('round-goal').locator('.bg-study');
  for (let train = 1; train <= 4; train++) {
    await waitFor(page, 'listen');
    if (train === 3) await expect(says).toContainText('Väike laulab kõrgelt, suur madalalt.');
    if (train === 4) {
      await expect(says).toHaveText('Kes laulab lehtede all? Kuula!');
      await expect(page.getByTestId('train-singer')).toHaveCount(2);
      await expect(page.locator('[aria-label$="on keegi lehtede all"]')).not.toHaveCount(0);
    }
    await fill(page);
    await go(page).click();
    await expect(done).toHaveCount(train, { timeout: 15_000 });
  }
  await expect(page.getByTestId('round-lives')).toHaveAccessibleName('Elusid alles: 3');
});
const place = (page: Page, at: number, height: number) =>
  page.locator(`[data-song-place="${at} ${height}"]`);
/** Where a finger comes down, since the board itself takes the tap. */
const touch = async (page: Page, at: number, height: number) => {
  const box = (await place(page, at, height).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};
const stored = (page: Page) =>
  page.evaluate((key) => {
    const { state } = JSON.parse(window.localStorage.getItem(key) ?? '{}') as {
      state: { activeLearnerProfile: { songs: unknown[]; records: Record<string, number> } };
    };
    return state.activeLearnerProfile;
  }, APP_KEY);

test('a song laid on the board is kept, sung at home after a reload, and thrown away', async ({
  page,
}) => {
  await seedForPlay(page, inGrade2(5), { once: true });
  await openTrain(page);
  await changeProblem(page, FILL);
  await page.getByTestId('train-free').click();
  await singer(page, 'owl').click();
  await touch(page, 0, 4);
  await singer(page, 'mouse').click();
  await touch(page, 2, 0);
  await expect(page.locator('[data-song-place][aria-pressed="true"]')).toHaveCount(2);
  await page.getByTestId('song-keep').click();
  await expect(page.getByTestId('world-prompt')).toHaveText('Laul ootab sind laagris!');
  expect((await stored(page)).songs).toHaveLength(1);

  await page.goto('/');
  await page.reload();
  await page.getByTestId('my-song').click();
  await expect(page.getByTestId('choir-singer')).toHaveCount(2);
  await expect(page.locator('[data-testid="choir-singer"][data-sings="true"]')).toHaveCount(1);
  await expect(page.getByTestId('choir-singer')).toHaveCount(0, { timeout: 8_000 });

  await page.getByRole('link', { name: 'Kleepsud' }).click();
  await expect(page.getByTestId('my-song-row')).toHaveCount(1);
  await page.getByRole('button', { name: 'Viska laul ära' }).click();
  await page.getByRole('button', { name: 'Viska ära', exact: true }).click();
  await expect(page.getByTestId('my-song-row')).toHaveCount(0);
  await page.getByRole('link', { name: 'Tagasi avalehele' }).click();
  await expect(page.getByTestId('path-tray')).toBeVisible();
  await expect(page.getByTestId('my-song')).toHaveCount(0);
});

test('a song repeated early keeps its record, and a slip in it costs no life and moves no step', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await seedForPlay(page, inGrade2(5), { once: true });
  await openTrain(page);
  await changeProblem(page, FILL);
  await page.getByTestId('train-echo').click();
  await waitFor(page, 'echoes');
  for (const who of (await now(page))[1]!.split(',')) await singer(page, who).click();
  await waitFor(page, 'sounds');
  await waitFor(page, 'echoes');
  const [first] = (await now(page))[1]!.split(',');
  await singer(page, first === 'owl' ? 'bear' : 'owl').click();
  await expect(page.getByTestId('world-prompt')).toContainText('Siin laulis');
  await waitFor(page, 'seat');
  expect((await stored(page)).records).toEqual({ echo: 3 });
  await expect(page.getByTestId('round-goal').locator('.bg-study')).toHaveCount(0);
  await expect(page.getByTestId('round-lives')).toHaveAccessibleName('Elusid alles: 3');
});

test('the board, its signs and the singers of a song to repeat can be reached on every screen', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await seedForPlay(page, inGrade2(5));
  await openTrain(page);
  await changeProblem(page, FILL);
  await waitFor(page, 'seat');
  await checkEveryScreen(page, CONTROLS, 'the train of grade 2');
  await page.getByTestId('train-free').click();
  await singer(page, 'owl').click();
  await touch(page, 0, 4);
  await checkEveryScreen(
    page,
    '[data-testid="song-singer"], [data-testid="song-keep"], [data-testid="train-go"], [data-testid="train-on"], [data-tip] button',
    'the board',
  );
  // Its places are narrower than a finger, but each is where it is seen.
  for (const viewport of SCREENS) {
    await page.setViewportSize(viewport);
    // The layout meets the new screen a frame later.
    await expect
      .poll(() => outOfReach(page, '[data-testid="song-board"], [data-testid="song-singer"]'))
      .toEqual([]);
    await page.waitForTimeout(200);
    for (const [at, height] of [
      [7, 0],
      [7, 4],
      [0, 0],
    ] as const) {
      await touch(page, at, height);
      await expect(place(page, at, height)).toHaveAttribute('aria-pressed', 'true');
      await touch(page, at, height);
      await expect(place(page, at, height)).toHaveAttribute('aria-pressed', 'false');
    }
  }
  await page.getByTestId('train-on').click();
  await page.getByTestId('train-echo').click();
  await waitFor(page, 'echoes');
  for (const who of (await now(page))[1]!.split(',')) await singer(page, who).click();
  await waitFor(page, 'echoes');
  await checkEveryScreen(
    page,
    '[data-testid="train-singer"], [data-testid="train-hear"], [data-testid="echo-done"], [data-tip] button',
    'a song to repeat',
  );
});
