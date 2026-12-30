import { expect, test as base, type Page } from '@playwright/test';
import { ACHIEVEMENTS } from '../src/engine/achievements';
import { createStats } from '../src/engine/stats';
import { createLearnerProfileFromLegacyProgress } from '../src/learner';
import { APP_KEY, GAME_CONFIG } from '../src/games/data';

export { expect, type Page };

// The dev server proxies the consent banner to games.khe.ee (estate ADR-019); an empty one keeps
// every spec off the live site.
export const test = base.extend({
  context: async ({ context }, provide) => {
    await context.route('**/assets/analytics-consent.js', (route) =>
      route.fulfill({ contentType: 'application/javascript', body: '' }),
    );
    await provide(context);
  },
});

/**
 * Seeds the persisted game store, with one learner whose age is known, and the Estonian locale before every load of the page, or with
 * `once` only on the tab's first load, so a reload keeps what the page stored.
 */
export function seedStore(
  page: Page,
  state: Record<string, unknown> = {},
  { once = false }: { once?: boolean } = {},
) {
  return page.addInitScript(
    ({ storeKey, seed, once }) => {
      if (once && window.sessionStorage.getItem('e2e_seeded')) return;
      window.sessionStorage.setItem('e2e_seeded', '1');
      window.localStorage.setItem(
        storeKey,
        JSON.stringify({ state: { hasSeenTutorial: true, ...seed }, version: 0 }),
      );
      window.localStorage.setItem('app_locale', 'et');
    },
    { storeKey: APP_KEY, seed: { ...onlyLearner(learnerProfile()), ...state }, once },
  );
}

/** Every game seen and every badge owned, so no first-time sheet or badge covers the play. */
export function seedForPlay(
  page: Page,
  extra: Record<string, unknown> = {},
  options: { once?: boolean } = {},
) {
  const gameIds = Object.keys(GAME_CONFIG);
  return seedStore(
    page,
    {
      stars: 0,
      unlockedAchievements: Object.keys(ACHIEVEMENTS),
      stats: {
        ...createStats(),
        gamesPlayed: gameIds.length,
        gamesByType: Object.fromEntries(gameIds.map((id) => [id, 1])),
      },
      ...extra,
    },
    options,
  );
}

/** A fresh learner profile, as the store keeps it. */
export function learnerProfile(displayName = 'Learner', id?: string) {
  // Old enough that no one asks, young enough that every game begins at level 1.
  return {
    schoolStage: 0,
    ...createLearnerProfileFromLegacyProgress({
      id,
      displayName,
      legacyProfileId: '__active__',
      levelsByProfile: { __active__: {} },
      locale: 'et',
      now: 0,
    }),
  };
}

/** The store with this learner alone. */
export const onlyLearner = <One extends { id: string }>(learner: One) => ({
  learners: [learner],
  activeLearnerId: learner.id,
  activeLearnerProfile: learner,
});

/** One of whom nobody has said the class. */
export const withoutClass = (id?: string) => ({
  ...learnerProfile('Learner', id),
  schoolStage: undefined,
});

/** The class the store has for the learner who plays. */
export const storedStage = (page: Page) =>
  page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key) ?? 'null') as {
      state?: { activeLearnerProfile?: { schoolStage?: number } };
    } | null;
    return save?.state?.activeLearnerProfile?.schoolStage;
  }, APP_KEY);

/** A learner playing `mechanicId` at `level`, with levels up to `highestLevel` reached. */
export function learnerAtLevel(
  mechanicId: string,
  level: number,
  highestLevel = level,
  roundsReached = 0,
) {
  const base = learnerProfile();
  const learner = {
    ...base,
    mechanicPreference: {
      [mechanicId]: {
        mechanicId,
        difficulty: level,
        highestLevel,
        roundsReached,
        lastUpdatedAt: 0,
      },
    },
  };
  return onlyLearner(learner);
}

/** A learner with `roundsReached` rounds won at level 1 of a mechanic. */
export function learnerWithRounds(mechanicId: string, roundsReached: number) {
  return learnerAtLevel(mechanicId, 1, 1, roundsReached);
}

/** Picks a level the learner has reached from the game's menu. */
export async function stepToLevel(page: Page, level: number): Promise<void> {
  await page.getByRole('button', { name: 'Seaded' }).click();
  await page.getByRole('button', { name: /^Muuda taset/ }).click();
  await page.getByRole('button', { name: String(level), exact: true }).click();
  await page.getByRole('button', { name: 'Kinnita' }).click();
  await expectLevel(page, level);
}

/** Reads the running game's level from its menu. */
export async function expectLevel(page: Page, level: number): Promise<void> {
  await page.getByRole('button', { name: 'Seaded' }).click();
  await expect(page.getByRole('button', { name: `Muuda taset: ${level}` })).toBeVisible();
  await page.keyboard.press('Escape');
}

/** What a game of the lit world tells a screen reader. */
export const status = (page: Page) => page.getByTestId('world-stage').getByRole('status');

/** Which task is on a stage that stays mounted from one to the next. */
export const taskKey = (page: Page) => page.getByTestId('world-stage').getAttribute('data-task');

/** Answers letter-match right `times` times. */
export async function answerLetterMatch(page: Page, times: number): Promise<void> {
  for (let answer = 0; answer < times; answer++) {
    const letter = (await page.getByTestId('letter-match-prompt').textContent())?.trim() ?? '';
    const option = page
      .locator('[data-testid^="standard-answer-"]')
      .filter({ hasText: new RegExp(`^${letter.toLowerCase()}$`) });
    const task = await taskKey(page);
    await option.click();
    if (answer < times - 1) await expect.poll(() => taskKey(page)).not.toBe(task);
  }
}

/** Lays `sum` on Kaalud's pan from the largest weights down (a pair per tap at two unknowns). */
export async function loadKaalud(page: Page, sum: number): Promise<void> {
  const weights = await page
    .locator('[data-weight]')
    .evaluateAll((buttons) => buttons.map((b) => Number((b as HTMLElement).dataset.weight)));
  let rest = sum;
  for (const weight of weights.sort((a, b) => b - a)) {
    for (; rest >= weight; rest -= weight) {
      await page.locator(`[data-weight="${weight}"]`).click();
    }
  }
}

/** What one unknown weighs in Kaalud's task on screen. */
export const kaaludAnswer = async (page: Page): Promise<number> =>
  Number(await page.locator('[data-qa-answer]').getAttribute('data-qa-answer'));

/** Letter Match's round: eight letters. */
export const LETTER_MATCH_ROUND = 8;

/** The screens a game of the lit world is laid out for. */
export const SCREENS = [
  { width: 320, height: 568 },
  { width: 390, height: 664 },
  { width: 768, height: 1024 },
  { width: 844, height: 390 },
  { width: 1280, height: 800 },
];

/**
 * The controls a finger cannot hit: outside the screen, under another one, or narrower than
 * `leastWidth`.
 */
export const outOfReach = (page: Page, controls: string, leastWidth = 0) =>
  page.evaluate(
    ([selector, least]) =>
      Array.from(document.querySelectorAll<HTMLElement>(selector))
        .filter((control) => {
          const { left, right, top, bottom } = control.getBoundingClientRect();
          const inside =
            left >= -1 && top >= 0 && right <= innerWidth + 1 && bottom <= innerHeight + 1;
          const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
          return !inside || right - left < least || !hit || !control.contains(hit);
        })
        .map((control) => control.dataset.testid ?? control.ariaLabel ?? control.textContent),
    [controls, leastWidth] as const,
  );

/** Changes the task on screen, for one that no seed is known to give (dev server only). */
export const changeProblem = (page: Page, change: Record<string, unknown>) =>
  page.evaluate(async (over) => {
    const path = '/src/stores/playSessionStore.ts';
    const { usePlaySessionStore } = (await import(/* @vite-ignore */ path)) as {
      usePlaySessionStore: {
        getState: () => { problem: object; setProblem: (problem: object) => void };
      };
    };
    const { problem, setProblem } = usePlaySessionStore.getState();
    setProblem({ ...problem, ...over });
  }, change);

/** What the prompt's pill reaches on the screen, and whether a button of the game lies on it. */
export const promptBox = (page: Page) =>
  page.getByTestId('world-prompt').evaluate((pill) => {
    const box = pill.getBoundingClientRect();
    const covered = Array.from(
      document.querySelectorAll('[data-tip] button, [data-testid="hint-lamp"]'),
    )
      .map((button) => button.getBoundingClientRect())
      .some(
        (b) => b.left < box.right && b.right > box.left && b.top < box.bottom && b.bottom > box.top,
      );
    const cut = pill.scrollWidth > pill.clientWidth + 1 || box.left < 0 || box.right > innerWidth;
    return { bottom: box.bottom, covered, cut };
  });

/** The whole prompt is in sight and clear of the buttons, once the layout has met a new screen. */
export const promptFits = (page: Page, what: string) =>
  expect
    .poll(
      async () => {
        const { covered, cut } = await promptBox(page);
        return { covered, cut };
      },
      { message: `the prompt at ${what}` },
    )
    .toEqual({ covered: false, cut: false });

/** Food a round has brought is put away for later, where a test only passes home. */
export async function feedLater(page: Page) {
  await page.getByTestId('feast-close').click({ timeout: 10_000 });
  await expect(page.getByTestId('path-tray')).toBeVisible();
}

/** Presses the button in the sun's colour, which beats and so is never still enough for a plain click. */
export const pressMain = (page: Page, name: string) =>
  page.locator('.ui-sign-main').and(page.getByRole('button', { name })).click({ force: true });

/** Plays the path's next game from home. */
export const playNext = (page: Page) =>
  page.locator('[data-testid^="path-slot-"][data-state="next"]').getByRole('button').click();

/** Leaves the game by the sign of home in its menu. */
export async function goHome(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Seaded' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Välju mängust' }).click();
}

/** On every screen: each control within reach, and the whole prompt in sight. */
export async function checkEveryScreen(page: Page, controls: string, what: string): Promise<void> {
  for (const viewport of SCREENS) {
    await page.setViewportSize(viewport);
    await expect
      .poll(() => outOfReach(page, controls, 44), { message: `${what} at ${viewport.width}` })
      .toEqual([]);
    await promptFits(page, `${what}, ${viewport.width}`);
  }
}

/** Takes a paid hint: the lamp opens the offer, and the hint's own button there takes the star. */
export async function takeHint(page: Page, id: string): Promise<void> {
  await page.getByTestId('hint-lamp').click();
  await page.getByTestId(`hint-take-${id}`).click();
}

/** The first touch in Kujundite jooks, for which the run waits under the hand. */
export async function setOff(page: Page): Promise<void> {
  await expect(page.getByTestId('first-move')).toBeVisible({ timeout: 10_000 });
  await page.getByTestId('shape-dash-touch').click();
}
