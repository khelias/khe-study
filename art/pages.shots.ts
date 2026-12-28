/**
 * The pictures on the pages for a parent (`src/pages/`), one a subject: its game with a task on the screen, as a
 * child of the class named here meets it. Written to `public/pages/`.
 */
import { startLevel } from '../src/games/startLevels';
import { getMechanicIdForGame } from '../src/games/data';
import { STAGE, type SchoolStage } from '../src/learner/schoolStage';
import { TOPICS } from '../src/pages/topics';
import { gameIdToSlug } from '../src/utils/gameSlug';
import { expect, learnerAtLevel, seedForPlay, status, test, type Page } from '../e2e/fixtures';
import { playForMe } from '../e2e/leadSnake';
import { layAnswer } from '../e2e/oakLog';

interface Shot {
  stage: SchoolStage;
  seed: number;
  /** Brings the task up, and may say how soon after it the picture is best. */
  act?: (page: Page) => Promise<number | void>;
}

const SHOTS: Readonly<Record<string, Shot>> = {
  korrutustabel: {
    stage: STAGE.grade2,
    seed: 4,
    act: async (page) => {
      await playForMe(page, { until: 'apples' });
      await expect(page.getByTestId('snake-apple').first()).toBeAttached({ timeout: 60_000 });
    },
  },
  'liitmine-ja-lahutamine': {
    stage: STAGE.kindergarten,
    seed: 7,
    act: async (page) => {
      await expect(status(page)).toContainText('Leia paarid', { timeout: 20_000 });
      const heaps = page.getByRole('button', { name: /^Hunnik/ });
      const pair = await heaps.first().getAttribute('data-qa-pair');
      const ids = await heaps.evaluateAll(
        (all, its) =>
          all
            .filter((heap) => heap.dataset.qaPair === its)
            .map(({ dataset }) => dataset.testid ?? ''),
        pair,
      );
      for (const id of ids) await page.getByTestId(id).click();
      return 700;
    },
  },
  silbid: {
    stage: STAGE.grade1,
    seed: 3,
    act: (page) => layAnswer(page, 1),
  },
  'tahed-ja-sonad': {
    stage: STAGE.grade1,
    seed: 1,
    act: (page) => layAnswer(page, 2),
  },
  kell: { stage: STAGE.grade1, seed: 8 },
  mootuhikud: { stage: STAGE.grade1, seed: 2 },
  tekstulesanded: {
    stage: STAGE.grade1,
    seed: 2,
    act: async (page) => {
      const answer = page.locator('[data-testid^="battlelearn-answer-"]').first();
      const empty = page.locator('[data-qa-cell-type="empty"]:enabled');
      for (const at of [6, 9, 12]) {
        await empty.nth(at).click();
        await page.waitForTimeout(1500);
      }
      await expect(answer).toBeVisible();
      await expect(page.getByTestId('battlelearn-prompt')).toHaveText(/\p{L}{3}/u);
    },
  },
  metsaloomad: {
    stage: STAGE.grade1,
    seed: 4,
    // Those who have been found sit by the fire.
    act: async (page) => {
      const choir = page.getByTestId('choir');
      for (let found = 0; found < 4; found++) {
        const target = await expect
          .poll(
            async () => {
              const { phase, target } = await choir.evaluate((one) => ({ ...one.dataset }));
              return phase === 'calls' || phase === 'less' ? target : undefined;
            },
            { timeout: 30_000 },
          )
          .toBeTruthy()
          .then(() => choir.getAttribute('data-target'));
        await page.locator(`[data-testid="choir-who"][data-who="${target}"]`).click();
        await page.waitForTimeout(2500);
      }
    },
  },
};

for (const { slug, gameId } of TOPICS) {
  test(slug, async ({ page }) => {
    const shot = SHOTS[slug];
    if (!shot) throw new Error(`no shot for ${slug}`);
    const { stage, seed, act } = shot;
    const mechanic = getMechanicIdForGame(gameId);
    const only = learnerAtLevel(mechanic, startLevel(gameId, stage));
    const { activeLearnerProfile: base } = only;
    // The hand of the first move dims the whole picture.
    const meta = { ...base.meta, movesShown: [mechanic] };
    const learner = { ...base, meta, schoolStage: stage };
    await seedForPlay(page, { ...only, learners: [learner], activeLearnerProfile: learner });
    await page.goto(`/games/${gameIdToSlug(gameId)}?seed=${seed}`);
    await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
      timeout: 20_000,
    });
    await page.waitForTimeout((await act?.(page)) ?? 1500);
    await page.screenshot({
      path: `public/pages/${slug}.jpg`,
      type: 'jpeg',
      quality: 58,
    });
  });
}
