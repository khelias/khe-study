import type { ShapeDashProblem } from '../src/types/game';
import type { RunState } from '../src/engine/shapeDash';
import { APP_KEY } from '../src/games/data';
import {
  checkEveryScreen,
  changeProblem,
  expect,
  goHome,
  learnerAtLevel,
  seedForPlay,
  setOff,
  test,
  type Page,
} from './fixtures';

const touchArea = (page: Page) => page.getByTestId('shape-dash-touch');
const plate = (page: Page, correct: boolean) =>
  page.locator(`[data-testid^="shape-dash-plate-"][data-qa-correct="${correct}"]:enabled`).first();

async function openRun(page: Page, seed = 2): Promise<void> {
  await page.goto(`/study/games/shape-dash?seed=${seed}`);
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
  await setOff(page);
}

/** Puts a finger on the run as a child who has the idea does; the gates are left to the test. */
const playForMe = (page: Page) =>
  page.evaluate(async () => {
    const load = <T>(path: string) => import(/* @vite-ignore */ `/study/src/${path}`) as Promise<T>;
    const { usePlaySessionStore } = await load<{
      usePlaySessionStore: { getState: () => { problem: ShapeDashProblem } };
    }>('stores/playSessionStore.ts');
    const { createRunPlayer } =
      await load<typeof import('../src/test/runPlayer')>('test/runPlayer.ts');
    const player = createRunPlayer({ late: 0.05, rng: Math.random });
    const look = () => {
      requestAnimationFrame(look);
      const canvas = document.querySelector<HTMLCanvasElement & { run?: RunState }>('canvas');
      const area = document.querySelector('[data-testid="shape-dash-touch"]');
      if (!canvas?.run || !area) return;
      const { down, pressed } = player(canvas.run, usePlaySessionStore.getState().problem);
      const finger = { bubbles: true, pointerId: 1 };
      if (pressed) area.dispatchEvent(new PointerEvent('pointerdown', finger));
      if (!down) window.dispatchEvent(new PointerEvent('pointerup', finger));
    };
    look();
  });

test('a fall costs no life; a wrong shape does, and the nuts of the round stay in the nest', async ({
  page,
}) => {
  // A slow runner draws few frames, and the run then takes several times as long.
  test.setTimeout(400_000);
  await page.setViewportSize({ width: 390, height: 664 });
  await seedForPlay(page, {}, { once: true });
  await openRun(page);
  const lives = page.getByTestId('round-lives');
  const status = page.getByTestId('world-stage').getByRole('status');

  await expect(status).toHaveText('Orav komistas. Proovi uuesti.', { timeout: 15_000 });
  await expect(lives).toHaveAccessibleName('Elusid alles: 3');

  await playForMe(page);
  await plate(page, false).click({ timeout: 90_000 });
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  for (let gate = 1; gate <= 5; gate++) {
    await plate(page, true).click({ timeout: 90_000 });
    if (gate < 5) {
      await expect(page.getByTestId('round-goal').locator('.bg-study')).toHaveCount(gate);
      await expect(touchArea(page)).toBeVisible();
    }
  }
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Tehtud!', {
    timeout: 10_000,
  });

  const inNest = () =>
    page.evaluate((key) => {
      const { state } = JSON.parse(localStorage.getItem(key)!) as {
        state: { activeLearnerProfile: { meta: { nestNuts: number } } };
      };
      return state.activeLearnerProfile.meta.nestNuts;
    }, APP_KEY);
  const nuts = await inNest();
  expect(nuts).toBeGreaterThan(30);
  await page.reload();
  expect(await inNest()).toBe(nuts);
});

const CONTROLS = '[data-testid^="shape-dash-plate-"], [data-testid="hint-lamp"], [data-tip] button';

test('a run left halfway goes on, and its nuts reach the nest once', async ({ page }) => {
  test.setTimeout(120_000);
  await seedForPlay(page);
  await page.goto('/study/choose');
  const pick = () => page.getByRole('button', { name: /^Kujundite jooks/ }).click();
  const inNest = () =>
    page.evaluate((key) => {
      const { state } = JSON.parse(localStorage.getItem(key)!) as {
        state: { activeLearnerProfile: { meta: { nestNuts: number } } };
      };
      return state.activeLearnerProfile.meta.nestNuts;
    }, APP_KEY);
  const leave = async () => {
    await goHome(page);
    await expect(page).toHaveURL(/\/study\/choose/);
  };

  await pick();
  await setOff(page);
  await playForMe(page);
  // Left as the gate opens, the run is past it.
  await plate(page, true).click({ timeout: 60_000 });
  await leave();
  const nuts = await inNest();
  expect(nuts).toBeGreaterThan(0);
  await pick();
  await expect(page.getByTestId('round-goal').locator('.bg-study')).toHaveCount(1);
  await expect(touchArea(page)).toBeVisible();
  await leave();
  expect(await inNest()).toBe(nuts);
});

test('the plates, the longest row, the hint and the tip can be reached at a gate on every screen', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await seedForPlay(page, { ...learnerAtLevel('shape_dash', 1, 1), stars: 9 });
  await openRun(page);
  const sign = (type: string) => ({ type, label: type });
  const shapes = ['circle', 'square', 'triangle'].map((type, i) => ({
    ...sign(type),
    isCorrect: !i,
  }));
  const row = ['circle', 'circle', 'square', 'circle', 'circle'].map(sign);
  const longest = 'Võrdsete külgedega kolmnurga ümbermõõt on 30 cm. Kui pikk on külg?';
  await changeProblem(page, {
    stretches: [],
    gates: [{ x: 700, contentItemId: 'row', prompt: 'Mis tuleb järgmisena?', row, shapes }],
  });
  await expect(plate(page, true)).toBeVisible({ timeout: 30_000 });
  await checkEveryScreen(page, CONTROLS, 'the row');
  const numbers = ['10', '12', '11'].map((label, i) => ({ type: 'number', label, isCorrect: !i }));
  await changeProblem(page, {
    gates: [{ x: 700, contentItemId: 'long', prompt: longest, shapes: numbers }],
  });
  await expect(page.getByTestId('shape-dash-prompt')).toHaveText(longest);
  await checkEveryScreen(page, CONTROLS, 'the longest question');
});

test('Space jumps, and at a gate presses the plate', async ({ page }) => {
  test.setTimeout(120_000);
  await seedForPlay(page);
  await openRun(page);
  const lift = () =>
    page.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement & { run?: RunState }>('canvas');
      return canvas?.run?.lift ?? 0;
    });
  await page.keyboard.down('Space');
  await expect.poll(lift).toBeGreaterThan(20);
  await page.keyboard.up('Space');
  await playForMe(page);
  await expect(plate(page, true)).toBeVisible({ timeout: 90_000 });
  await plate(page, true).focus();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('round-goal').locator('.bg-study')).toHaveCount(1);
});
