import type { RoboCard, RoboPathProblem } from '../src/types/game';
import {
  expect,
  learnerAtLevel,
  SCREENS,
  seedForPlay,
  takeHint,
  test,
  type Page,
} from './fixtures';

const lives = (page: Page, count: number) =>
  expect(page.getByTestId('round-lives')).toHaveAccessibleName(`Elusid alles: ${count}`);
const cards = (page: Page) => page.getByTestId('robo-card');
const go = (page: Page) => page.getByTestId('robo-go').click();
const key = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function openRobo(page: Page): Promise<void> {
  await page.goto('/study/games/robo-path?seed=3');
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
}

const problemOf = (page: Page): Promise<RoboPathProblem> =>
  page.evaluate(async () => {
    const path = '/study/src/stores/playSessionStore.ts';
    const { usePlaySessionStore } = (await import(/* @vite-ignore */ path)) as {
      usePlaySessionStore: { getState: () => { problem: RoboPathProblem } };
    };
    return usePlaySessionStore.getState().problem;
  });

const WAYS = ['Paremale', 'Alla', 'Vasakule', 'Üles'];
async function lay(page: Page, answer: readonly RoboCard[]): Promise<void> {
  for (const card of answer) {
    if (card.kind !== 'go') continue;
    for (let i = 0; i < card.steps; i++) await key(page, WAYS[card.way]!).click();
  }
}
const nextBoard = (page: Page, turn: number) =>
  expect(page.getByTestId('world-stage')).toHaveAttribute('data-task', new RegExp(` ${turn}$`), {
    timeout: 8_000,
  });

test('a bump costs a life and keeps the cards; five boards end the round', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 390, height: 664 });
  await seedForPlay(page);
  await openRobo(page);
  const { tasks } = await problemOf(page);

  // Off the board: more steps one way than there are slabs.
  const { start, slots } = tasks[0]!;
  await lay(
    page,
    Array.from({ length: slots }, () => ({ kind: 'go', way: 2, steps: 1 }) as const),
  );
  expect(start.x).toBeLessThan(slots);
  await go(page);
  await lives(page, 2);
  await expect(cards(page)).toHaveCount(slots);
  await expect(cards(page).and(page.locator('[aria-pressed="true"]'))).toHaveCount(1);
  await expect(page.getByTestId('world-prompt')).toContainText('Vii robot laadijani');
  for (let i = 0; i < slots; i++) await key(page, 'Võta kaart ära').click();
  await expect(cards(page)).toHaveCount(0);

  for (const [turn, { answer }] of tasks.entries()) {
    await nextBoard(page, turn);
    await lay(page, answer);
    await go(page);
  }
  await expect(page.getByTestId('round-end')).toBeVisible({ timeout: 12_000 });
});

test('the hint lays the next card', async ({ page }) => {
  await seedForPlay(page, { stars: 5 });
  await openRobo(page);
  await takeHint(page, 'next_card');
  await expect(cards(page)).toHaveCount(1);
});

test('where the cards lead is said by tapping the slab', async ({ page }) => {
  await seedForPlay(page, learnerAtLevel('robo_path', 6));
  await openRobo(page);
  const { tasks } = await problemOf(page);
  await lay(page, tasks[0]!.answer);
  await go(page);
  await nextBoard(page, 1);
  await expect(page.getByTestId('robo-go')).toHaveCount(0);
  const slab = (cell: string) => page.locator(`[data-testid="robo-slab"][data-cell="${cell}"]`);
  await slab(`${tasks[1]!.start.x} ${tasks[1]!.start.y}`).click();
  await lives(page, 2);
  await expect(page.getByTestId('world-prompt')).toContainText('kollased');
  const right = JSON.parse(
    (await page.locator('[data-qa-answer]').first().getAttribute('data-qa-answer')) ?? '{}',
  ) as { x: number; y: number };
  await slab(`${right.x} ${right.y}`).click();
  await nextBoard(page, 2);
});

test('the board and the keys stay on every screen, apart from each other', async ({ page }) => {
  await seedForPlay(page, learnerAtLevel('robo_path', 19));
  await openRobo(page);
  for (const size of [...SCREENS, { width: 667, height: 375 }]) {
    await page.setViewportSize(size);
    await expect
      .poll(async () => {
        const slabs = await page
          .getByTestId('robo-board')
          .locator('> *')
          .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON() as DOMRect));
        const keys = await Promise.all(
          ['Üles', 'Vasakule', 'Käivita robot'].map((name) => key(page, name).boundingBox()),
        );
        const strip = await page.getByTestId('robo-cards').boundingBox();
        const right = Math.max(...slabs.slice(0, 36).map((b) => b.x + b.width));
        const under = Math.max(...slabs.slice(0, 36).map((b) => b.y + b.height));
        const inside = keys.every(
          (b) =>
            b &&
            b.height >= 44 &&
            b.x >= 0 &&
            b.x + b.width <= size.width &&
            b.y + b.height <= size.height,
        );
        return `${inside} ${strip !== null && (right <= strip.x + 1 || under <= strip.y + 4)}`;
      }, `${size.width}x${size.height}`)
      .toBe('true true');
  }
});
