import {
  expect,
  outOfReach,
  promptFits,
  SCREENS,
  seedForPlay,
  learnerAtLevel,
  status,
  test,
  type Page,
} from './fixtures';
import {
  EMPTY_FOREST,
  KINDS,
  type Forest,
  type ForestAnimal,
  type Kind,
} from '../src/engine/ownForest';

/** A summer's day, when all three who ask can be fed. */
const SUMMER = 4;
const HUNGRY = (['hedgehog', 'squirrel', 'moose'] as const).map(
  (id) => ({ id, kind: 'hungry' }) as const,
);

async function openForest(page: Page, forest: Partial<Forest>, locale = 'et'): Promise<void> {
  const seed = learnerAtLevel('own_forest', 1);
  const learner = { ...seed.activeLearnerProfile, forest: { ...EMPTY_FOREST, ...forest } };
  await seedForPlay(
    page,
    { ...seed, learners: [learner], activeLearnerProfile: learner },
    {
      once: true,
    },
  );
  await page.goto(`/games/own-forest?seed=3&lang=${locale}`);
  await isReady(page);
}
const isReady = (page: Page) =>
  expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 15_000,
  });

const asks = (page: Page, who: string) =>
  page.locator(`[data-testid="deed-asks"][data-who="${who}"]`);

/** Goes to the one who asks and begins the help. */
async function goHelp(page: Page, who: string): Promise<void> {
  await asks(page, who).click({ force: true });
  await expect(page.getByTestId('deed-task')).toBeVisible();
  await page.getByTestId('deed-play').click({ force: true });
}

/** Feeds the animal until it has had enough; the food runs by and falls, so it is taken where it is. */
async function feed(page: Page): Promise<void> {
  await expect(page.getByTestId('deed-hungry')).toBeVisible({ timeout: 10_000 });
  await expect(async () => {
    const at = await page.evaluate(() => {
      for (const food of document.querySelectorAll(
        '[data-testid="deed-food"][data-right="true"]',
      )) {
        const { left, right, top, bottom } = food.getBoundingClientRect();
        const [x, y] = [(left + right) / 2, (top + bottom) / 2];
        if (document.elementFromPoint(x, y) === food) return { x, y };
      }
      return null;
    });
    if (at) await page.mouse.click(at.x, at.y);
    await expect(page.getByTestId('deed-end')).toBeVisible({ timeout: 300 });
  }).toPass({ timeout: 60_000, intervals: [100] });
}

test('three helps fill the book and end the round, and the forest keeps them', async ({ page }) => {
  test.setTimeout(180_000);
  await openForest(page, { step: SUMMER, needs: HUNGRY, helps: { tracks: 1 } });
  await expect(status(page)).toHaveText('Kellele läheme appi?');
  await goHelp(page, 'hedgehog');
  await feed(page);
  await expect(page.getByTestId('deed-gain')).toContainText('Raamatus on midagi uut!');
  await page.getByTestId('deed-home').click({ force: true });
  await expect(page.getByTestId('deed-asks')).toHaveCount(2);

  await page.reload();
  await isReady(page);
  await expect(page.getByTestId('deed-asks')).toHaveCount(2);
  await page.getByTestId('deed-book').click();
  await page.locator('[data-testid="deed-page"][data-who="hedgehog"]').click();
  await expect(page.locator('[data-part="food"]')).toContainText('Siil sööb');
  await page.getByTestId('deed-page-back').click();
  await page.getByTestId('deed-book-close').click();
  // The phone's "Back" turns the page back first, and then closes the book.
  await page.getByTestId('deed-book').click();
  await page.locator('[data-testid="deed-page"][data-who="hedgehog"]').click();
  await expect(page.locator('[data-part="food"]')).toBeVisible();
  await page.goBack();
  await expect(page.locator('[data-part="food"]')).toHaveCount(0);
  await expect(page.getByTestId('deed-pages')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('deed-pages')).toHaveCount(0);
  await expect(page.getByTestId('deed-asks')).toHaveCount(2);

  for (const who of ['squirrel', 'moose']) {
    await goHelp(page, who);
    await feed(page);
    await page.getByTestId('deed-home').click({ force: true });
  }
  await expect(status(page)).toHaveText('Aitasid kõiki!');
  await page.getByTestId('deed-on').click({ force: true });
  // The round began anew with the page, so one more of it is left.
  await isReady(page);
  await expect(page.getByTestId('deed-asks')).toHaveCount(3);
});

test('the round ends after the third help', async ({ page }) => {
  test.setTimeout(180_000);
  await openForest(page, { step: SUMMER, needs: HUNGRY, helps: { tracks: 1, hungry: 1 } }, 'en');
  await expect(status(page)).toHaveText('Who shall we help?');
  for (const { id } of HUNGRY) {
    await goHelp(page, id);
    await feed(page);
    await expect(page.getByTestId('round-end')).toHaveCount(0);
    await page.getByTestId('deed-home').click({ force: true });
  }
  await expect(page.getByTestId('round-end')).toBeVisible({ timeout: 12_000 });
});

/** Runs `check` on every screen, once the layout has met it. */
async function onEveryScreen(page: Page, controls: string, what: string): Promise<void> {
  for (const viewport of SCREENS) {
    await page.setViewportSize(viewport);
    await expect
      .poll(() => outOfReach(page, controls, 40), { message: `${what} at ${viewport.width}` })
      .toEqual([]);
  }
}

test('the forest, a card and the book can be used on every screen', async ({ page }) => {
  test.setTimeout(90_000);
  await openForest(page, { step: SUMMER, needs: HUNGRY, helps: { tracks: 1 } });
  await onEveryScreen(
    page,
    '.deed-bubble, [data-testid="deed-book"], [data-testid="hint-lamp"]',
    'the forest',
  );
  await promptFits(page, 'the forest');
  await asks(page, 'moose').click({ force: true });
  await onEveryScreen(page, '[data-testid="deed-task"] button', 'the card');
  await page.getByTestId('deed-task').getByRole('button').first().click();
  await page.getByTestId('deed-book').click();
  await expect(page.getByTestId('deed-page')).toHaveCount(40);
  await onEveryScreen(page, '[data-testid="deed-book-close"]', 'the book');
});

test('the first leak and the first tree teach the dam before it grows harder', async ({ page }) => {
  await openForest(page, {
    step: 6,
    needs: [{ id: 'beaver', kind: 'dam' }, ...HUNGRY.slice(0, 2)],
    helps: { tracks: 1 },
  });
  await goHelp(page, 'beaver');
  await page.getByTestId('deed-leak').click();
  const says = page.locator('.deed-prompt');
  await expect(says).toHaveText('Näri puu läbi, siis saad palgi.');
  await expect(page.locator('.deed-hand')).toBeVisible();
  await expect(page.locator('.deed-room')).toHaveCount(2);
  for (let bite = 0; bite < 3; bite += 1) await page.getByTestId('deed-tree').click();
  await expect(page.locator('.deed-room')).toHaveCount(1);
  await expect(says).toHaveText('Hoia vesi kinni!');
  await expect(page.locator('.deed-hand')).toHaveCount(0);
});

/** One who can ask for each kind of help, and when. */
const WHO: Readonly<Record<Kind, readonly [who: ForestAnimal, step: number]>> = {
  tracks: ['lynx', 0],
  young: ['roe-deer', 2],
  storm: ['badger', 5],
  hungry: ['hedgehog', 4],
  riddle: ['owl', 5],
  voice: ['lynx', 0],
  night: ['owl', 5],
  dam: ['beaver', 6],
  acorns: ['jay', 6],
  hunt: ['fox', 0],
  glide: ['flying-squirrel', 5],
  dig: ['mole', 2],
  honey: ['bear', 6],
};

for (const kind of KINDS)
  test(`the help "${kind}" opens on every screen and leads back`, async ({ page }) => {
    const [id, step] = WHO[kind];
    await openForest(page, {
      step,
      needs: [{ id, kind }, ...HUNGRY.filter((one) => one.id !== id).slice(0, 2)],
      helps: { tracks: 1 },
    });
    await goHelp(page, id);
    const back = page.getByTestId('deed').getByRole('button', { name: 'Metsa' }).first();
    await expect(back).toBeVisible({ timeout: 15_000 });
    await onEveryScreen(page, '[data-testid="deed"] .deed-top > .ui-icon-btn', kind);
    if (kind === 'dam')
      await onEveryScreen(
        page,
        '[data-testid="deed-tree"], [data-testid="deed-log"], [data-testid="deed-mud"]',
        'what stops the leaks',
      );
    const out = await page.locator('[data-testid="deed"] .deed-prompt').evaluate((plate) => {
      const all = plate.getBoundingClientRect();
      return [...plate.querySelectorAll('p')].filter((line) => {
        const box = line.getBoundingClientRect();
        return box.left < all.left || box.right > all.right || box.bottom > all.bottom;
      }).length;
    });
    expect(out, `${kind}: the words stay on their plate`).toBe(0);
    await back.click();
    await expect(asks(page, id)).toBeAttached();
  });
