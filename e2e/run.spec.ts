import {
  changeProblem,
  expect,
  learnerAtLevel,
  outOfReach,
  promptBox,
  SCREENS,
  seedForPlay,
  test,
  type Page,
} from './fixtures';

const jump = (page: Page) => page.getByTestId('shape-dash-jump');
const plate = (page: Page, correct: boolean) =>
  page.locator(`[data-testid^="shape-dash-plate-"][data-qa-correct="${correct}"]:enabled`).first();

async function openRun(page: Page, seed = 2): Promise<void> {
  await page.goto(`/study/games/shape-dash?seed=${seed}`);
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
}

/** Taps before each thing in the way, as the squirrel comes to it, like a child who has the idea. */
const jumpForMe = (page: Page) =>
  page.evaluate(async () => {
    const path = '/study/src/stores/playSessionStore.ts';
    const { usePlaySessionStore } = (await import(/* @vite-ignore */ path)) as {
      usePlaySessionStore: { getState: () => { problem: unknown } };
    };
    const { obstacles, scrollSpeed } = usePlaySessionStore.getState().problem as {
      obstacles: { x: number; type: string }[];
      scrollSpeed: number;
    };
    let last = 0;
    const look = () => {
      const x = Number(document.querySelector<HTMLElement>('canvas[data-qa-x]')?.dataset.qaX);
      const near = obstacles.some(
        (one) => one.type !== 'branch' && one.x > x + 8 && one.x - x < scrollSpeed * 0.33 + 4,
      );
      const button = document.querySelector('[data-testid="shape-dash-jump"]');
      if (near && button && performance.now() - last > 600) {
        last = performance.now();
        button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      }
      requestAnimationFrame(look);
    };
    look();
  });

test('a stumble costs no life; a wrong shape does, and five gates end the round', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await seedForPlay(page);
  await openRun(page);
  const lives = page.getByTestId('round-lives');
  const status = page.getByTestId('world-stage').getByRole('status');

  await expect(status).toHaveText('Orav komistas. Tagasi viimase värava juurde.', {
    timeout: 15_000,
  });
  await expect(lives).toHaveAccessibleName('Elusid alles: 3');

  await jumpForMe(page);
  await plate(page, false).click({ timeout: 30_000 });
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  for (let gate = 1; gate <= 5; gate++) {
    await plate(page, true).click({ timeout: 30_000 });
    if (gate < 5) {
      await expect(page.getByTestId('round-goal').locator('.bg-study')).toHaveCount(gate);
      await expect(jump(page)).toBeVisible();
    }
  }
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Ring tehtud!', {
    timeout: 5_000,
  });
});

const CONTROLS =
  '[data-testid^="shape-dash-plate-"], [data-testid^="paid-hint"], [data-tip] button';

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
  await changeProblem(page, {
    gates: [{ x: 700, contentItemId: 'row', prompt: 'Mis tuleb järgmisena?', row, shapes }],
  });
  await jumpForMe(page);
  await expect(plate(page, true)).toBeVisible({ timeout: 30_000 });
  for (const viewport of SCREENS) {
    await page.setViewportSize(viewport);
    await expect
      .poll(() => outOfReach(page, CONTROLS, 44), { message: `${viewport.width}` })
      .toEqual([]);
    const { covered, cut } = await promptBox(page);
    expect({ covered, cut }, `the row at ${viewport.width}`).toEqual({
      covered: false,
      cut: false,
    });
  }
});

test('Space jumps, and at a gate presses the plate', async ({ page }) => {
  test.setTimeout(60_000);
  await seedForPlay(page);
  await openRun(page);
  await page.keyboard.press('Space');
  await expect(page.getByText('Puuduta, et hüpata')).toBeHidden();
  await jumpForMe(page);
  await expect(plate(page, true)).toBeVisible({ timeout: 30_000 });
  await plate(page, true).focus();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('round-goal').locator('.bg-study')).toHaveCount(1);
});
