import { APP_KEY } from '../src/games/appKey';
import { expect, learnerProfile, onlyLearner, seedStore, test, type Page } from './fixtures';

const CLASSIC_BG = '#cfe3ea';
const SEA_BG = '#e0f2fe';

const appBg = (page: Page) =>
  page.evaluate(() => document.documentElement.style.getPropertyValue('--app-bg').trim());

async function switchLearner(page: Page, name: string) {
  await page.getByTestId('learner-chip').click();
  await page.getByRole('dialog').getByRole('button', { name }).click();
}

test('two learners keep their own stars and themes', async ({ page }) => {
  const mari = learnerProfile('Mari', 'mari');
  const jaan = learnerProfile('Jaan', 'jaan');
  // A store from before v11: the device's stars go to the learner active then.
  await seedStore(page, {
    stars: 100,
    learners: [mari, jaan],
    activeLearnerId: 'mari',
    activeLearnerProfile: mari,
  });
  await page.goto('/');

  await page.getByRole('button', { name: 'Tähti 100' }).click();
  await page.getByRole('button', { name: 'Osta taust Meri, hind 30 tähte' }).click();
  await expect(page.getByRole('button', { name: 'Taust Meri on kasutusel' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Tähti 70' })).toBeVisible();
  expect(await appBg(page)).toBe(SEA_BG);

  await switchLearner(page, 'Jaan');
  await expect(page.getByRole('button', { name: 'Tähti 0' })).toBeVisible();
  await expect.poll(() => appBg(page)).toBe(CLASSIC_BG);
  await page.getByRole('button', { name: 'Tähti 0' }).click();
  await expect(page.getByRole('button', { name: 'Osta taust Meri, hind 30 tähte' })).toBeDisabled();
  await page.keyboard.press('Escape');

  await switchLearner(page, 'Mari');
  await expect(page.getByRole('button', { name: 'Tähti 70' })).toBeVisible();
  await expect.poll(() => appBg(page)).toBe(SEA_BG);
});

test('the shop gives free stars only while the demo switch is on', async ({ page }) => {
  await seedStore(page, { stars: 3 }, { once: true });
  await page.goto('/');

  await page.getByRole('button', { name: 'Tähti 3' }).click();
  await expect(page.getByRole('heading', { name: 'Taustad' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Lisa 50 tähte/ })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await page.goto('/parent');
  const demo = page.getByRole('switch', { name: 'Tasuta tähed poes' });
  await expect(demo).toHaveAttribute('aria-checked', 'false');
  await demo.click();
  await expect(demo).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('link', { name: 'Tagasi avalehele' }).click();

  await page.getByRole('button', { name: 'Tähti 3' }).click();
  await page.getByRole('button', { name: /Lisa 50 tähte/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Tähti 53' })).toBeVisible();

  // The switch belongs to the device: a reload keeps it.
  await page.goto('/parent');
  await expect(demo).toHaveAttribute('aria-checked', 'true');
});

test('stars earned in one tab outlive what an older tab does', async ({ page, context }) => {
  await seedStore(page, { stars: 3, demoStarsEnabled: true }, { once: true });
  await page.goto('/parent');
  // Another tab of the same device, opened later and not seeded.
  const newer = await context.newPage();
  await newer.goto('/');
  await newer.getByRole('button', { name: 'Tähti 3' }).click();
  await newer.getByRole('button', { name: /Lisa 50 tähte/ }).click();
  await newer.keyboard.press('Escape');
  await expect(newer.getByRole('button', { name: 'Tähti 53' })).toBeVisible();

  await page.getByRole('switch', { name: 'Tasuta tähed poes' }).click();
  await page.getByRole('link', { name: 'Tagasi avalehele' }).click();
  await expect(page.getByRole('button', { name: 'Tähti 53' })).toBeVisible();

  await newer.reload();
  await expect(newer.getByRole('button', { name: 'Tähti 53' })).toBeVisible();
});

test('a child deleted in another tab leaves its game for home', async ({ page, context }) => {
  const jaan = onlyLearner(learnerProfile('Jaan', 'jaan'));
  await seedStore(page, onlyLearner(learnerProfile('Mari', 'mari')), { once: true });
  await page.goto('/games/letter-match');
  await expect(page.getByTestId('round-goal')).toBeVisible();
  const other = await context.newPage();
  await other.goto('/parent');
  await other.evaluate(
    ([key, state]) => {
      const save = JSON.parse(localStorage.getItem(key)!) as { state: object; version: number };
      localStorage.setItem(key, JSON.stringify({ ...save, state: { ...save.state, ...state } }));
    },
    [APP_KEY, jaan] as const,
  );
  await expect(page).toHaveURL('/');
  const active = () =>
    page.evaluate((key) => {
      const { state } = JSON.parse(localStorage.getItem(key)!) as {
        state: { activeLearnerId: string; learners: { id: string }[] };
      };
      return [state.activeLearnerId, ...state.learners.map(({ id }) => id)];
    }, APP_KEY);
  await expect.poll(active).toEqual(['jaan', 'jaan']);
});
