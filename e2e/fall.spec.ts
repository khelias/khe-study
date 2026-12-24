import type { Fall } from '../src/engine/leafFall';
import type { WordCascadeProblem } from '../src/types/game';
import {
  expect,
  learnerAtLevel,
  promptFits,
  SCREENS,
  seedForPlay,
  takeHint,
  test,
  type Page,
} from './fixtures';

const lives = (page: Page, count: number) =>
  expect(page.getByTestId('round-lives')).toHaveAccessibleName(`Elusid alles: ${count}`);

async function openFall(page: Page, id = 'word-cascade', seed = 3): Promise<void> {
  await page.goto(`/study/games/${id}?seed=${seed}`);
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
  await expect(page.getByTestId('fall-squirrel')).toBeAttached();
}

/** Leads the squirrel with a finger as a child who can spell does; in word `errs` to a wrong leaf first. */
const playForMe = (page: Page, errs = -1) =>
  page.evaluate(async (errs) => {
    const load = <T>(path: string) => import(/* @vite-ignore */ `/study/src/${path}`) as Promise<T>;
    const { usePlaySessionStore, keptOf } = await load<
      typeof import('../src/stores/playSessionStore')
    >('stores/playSessionStore.ts');
    const { leadSquirrel } =
      await load<typeof import('../src/test/fallPlayer')>('test/fallPlayer.ts');
    const look = () => {
      requestAnimationFrame(look);
      const { problem, round } = usePlaySessionStore.getState();
      const field = document.querySelector('[data-testid="fall-field"]')?.getBoundingClientRect();
      const world = problem && keptOf<Fall>('round', problem.uid);
      if (!field || !world || round?.status !== 'playing') return;
      const wrong = world.word === errs && !world.missed;
      const aim = leadSquirrel(world, problem as WordCascadeProblem, wrong);
      if (!('to' in aim)) return;
      document.querySelector('[data-testid="fall-field"]')!.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          pointerId: 1,
          pointerType: 'touch',
          clientX: field.x + (aim.to / world.field.width) * field.width,
          clientY: field.y + field.height * 0.8,
        }),
      );
    };
    look();
  }, errs);

test('a wrong letter costs a life, and five words end the round', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 390, height: 664 });
  await seedForPlay(page);
  await openFall(page);
  await lives(page, 3);
  await playForMe(page, 1);
  const status = page.getByTestId('world-stage').getByRole('status');
  await expect(status).toContainText('ei sobi siia', { timeout: 60_000 });
  await lives(page, 2);
  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Ring tehtud!', {
    timeout: 180_000,
  });
});

test('it falls at once, goes by the keys, and waits for the child after the menu', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await seedForPlay(page);
  await openFall(page);
  await expect(page.getByTestId('fall-leaf').first()).toBeAttached();
  const squirrel = page.getByTestId('fall-squirrel');
  const x = async () => (await squirrel.boundingBox())!.x;
  const before = await x();

  await page.keyboard.down('ArrowRight');
  await expect.poll(x).toBeGreaterThan(before + 40);
  await page.keyboard.up('ArrowRight');

  await page.getByRole('button', { name: 'Seaded' }).click();
  const leaf = page.getByTestId('fall-leaf').first();
  const held = (await leaf.boundingBox())!;
  await page.waitForTimeout(300);
  expect((await leaf.boundingBox())!).toEqual(held);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.waitForTimeout(300);
  expect((await leaf.boundingBox())!).toEqual(held);
});

for (const locale of ['et', 'en'] as const) {
  test(`deals the words of ${locale} with their pictures`, async ({ page }) => {
    await seedForPlay(page);
    await page.addInitScript((locale) => localStorage.setItem('app_locale', locale), locale);
    await openFall(page, 'word-cascade-long');
    await expect(page.getByTestId('word-cascade-emoji')).toBeVisible();
    expect(await page.getByTestId('fall-place').count()).toBeGreaterThanOrEqual(8);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
  });
}

test('the hint shows the next letter when the word does not', async ({ page }) => {
  await seedForPlay(page, { ...learnerAtLevel('word_cascade', 8), stars: 9 });
  await openFall(page);
  await playForMe(page);
  const caught = page.locator('[data-testid="fall-place"][data-there="true"]');
  await expect(caught).not.toHaveCount(0, { timeout: 30_000 });
  const faint = page.locator('[data-testid="fall-place"][data-there="false"]');
  const letters = async () => (await faint.allInnerTexts()).join('');
  await expect.poll(letters).toBe('');
  await takeHint(page, 'reveal_next');
  await expect.poll(letters).toHaveLength(1);
});

test('the word and the prompt fit every screen', async ({ page }) => {
  await seedForPlay(page, learnerAtLevel('word_cascade', 3));
  await openFall(page, 'word-cascade-long', 5);
  for (const viewport of [...SCREENS, { width: 568, height: 320 }, { width: 667, height: 375 }]) {
    await page.setViewportSize(viewport);
    await promptFits(page, `${viewport.width}`);
    const outside = async () => {
      const word = await page.getByTestId('fall-word').boundingBox();
      return !word || word.x < 0 || word.x + word.width > viewport.width;
    };
    await expect.poll(outside, { message: `the word at ${viewport.width}` }).toBe(false);
  }
});

test('a mouse that only passes by does not lead the squirrel', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await seedForPlay(page);
  await openFall(page);
  const x = async () => (await page.getByTestId('fall-squirrel').boundingBox())!.x;
  const start = await x();
  await page.mouse.move(200, 500);
  await page.mouse.move(260, 520, { steps: 5 });
  await page.waitForTimeout(600);
  expect(Math.abs((await x()) - start)).toBeLessThan(12);
  await page.mouse.down();
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await x()) - start)).toBeGreaterThan(60);
  // From the click on it follows the mouse.
  await page.mouse.move(1000, 520, { steps: 5 });
  await expect.poll(x).toBeGreaterThan(start);
});
