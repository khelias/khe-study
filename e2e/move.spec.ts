import { APP_KEY } from '../src/games/data';
import { ASKED_KEY } from '../src/move/arrival';
import { SITE_DESCRIPTION } from '../src/site';
import { GAME_STORE_VERSION } from '../src/stores/gameStoreMigration';
import { expect, learnerProfile, test, type Page } from './fixtures';
import { card, clear, SLOW } from './lalliPlay';
import { NEW_ORIGIN, OLD_ORIGIN } from './offline-paths';

/** The move to lallipall.ee: progress follows from the old address, and nothing is lost on the way. */

type Learner = ReturnType<typeof learnerProfile>;

function learner(name: string, rounds: number, id = name): Learner {
  const one = learnerProfile(name, id);
  one.meta.stats.gamesPlayed = rounds;
  return one;
}

const stored = (learners: Learner[], version: number = GAME_STORE_VERSION) =>
  JSON.stringify({
    state: {
      learners,
      activeLearnerId: learners[0]!.id,
      activeLearnerProfile: learners[0],
      hasSeenTutorial: true,
    },
    version,
  });

/** Stores `save` at `origin` before the tab's first page there. */
const seedAt = (page: Page, origin: string, save: string) =>
  page.addInitScript(
    ({ origin, key, save }) => {
      if (location.origin !== origin || sessionStorage.getItem('e2e_seeded')) return;
      sessionStorage.setItem('e2e_seeded', '1');
      localStorage.setItem(key, save);
    },
    { origin, key: APP_KEY, save },
  );

const here = (page: Page) =>
  page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key) ?? 'null') as {
      state?: { learners?: { displayName: string }[] };
    } | null;
    return save?.state?.learners?.map((one) => one.displayName) ?? [];
  }, APP_KEY);

/** The address the browser remembers this document by, which later scripts can read. */
const loadedAs = (page: Page) =>
  page.evaluate(() => performance.getEntriesByType('navigation')[0]!.name);

/**
 * Waits for the page an arrival loads again: the first one is dropped before the app runs, and
 * asking it anything fails.
 */
const arrived = (page: Page) =>
  page.waitForFunction(
    () =>
      document.readyState === 'complete' &&
      !performance.getEntriesByType('navigation')[0]!.name.includes('seis='),
  );

const asked = (page: Page) => page.evaluate((key) => localStorage.getItem(key), ASKED_KEY);

/** Counts the visits the tab makes to the old address. */
function oldVisits(page: Page): { count: number } {
  const visits = { count: 0 };
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.url().startsWith(OLD_ORIGIN)) visits.count += 1;
  });
  return visits;
}

async function pressGame(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^Kaalud - / }).click();
  await expect(page).toHaveURL(new RegExp(`^${NEW_ORIGIN}/games/balance-scale`));
  await expect(page.getByTestId('game-bar')).toBeVisible();
}

test('with no save, the first press fetches from the old address, once', async ({ page }) => {
  await seedAt(page, OLD_ORIGIN, stored([learner('Mari', 5)]));
  const visits = oldVisits(page);
  await page.goto(`${NEW_ORIGIN}/choose`);
  expect(visits.count).toBe(0);
  await pressGame(page);
  expect(visits.count).toBe(1);
  await expect.poll(() => here(page)).toEqual(['Mari']);
  expect(await asked(page)).toBe('asked');
  expect(new URL(page.url()).hash).toBe('');

  await page.goto(`${NEW_ORIGIN}/choose`);
  await pressGame(page);
  expect(visits.count).toBe(1);
});

/** What a child who is new here does before any other game. */
async function throwFirst(page: Page): Promise<void> {
  await page.getByTestId('start-play').click({ force: true });
  await clear(page);
  await card(page).getByRole('button', { name: 'Edasi' }).click(SLOW);
  await page.getByRole('button', { name: '1. klassis' }).click();
  await expect(page.getByTestId('stage-question')).toHaveCount(0);
}

test('the first throw stays on the page, and the next game brings the progress in its place', async ({
  page,
}) => {
  test.slow();
  await seedAt(page, OLD_ORIGIN, stored([learner('Mari', 5)]));
  await page.goto(`${NEW_ORIGIN}/`);
  const visits = oldVisits(page);
  // A page loaded anew would be silent on an iPhone, where a pull is no tap.
  await page.evaluate(() => Object.assign(window, { tapped: true }));
  await throwFirst(page);
  expect(await page.evaluate(() => 'tapped' in window)).toBe(true);
  expect(visits.count).toBe(0);

  await page.getByRole('link', { name: 'Kõik mängud' }).click();
  await pressGame(page);
  expect(visits.count).toBe(1);
  await expect.poll(() => here(page)).toEqual(['Mari']);
});

test('the address of a first throw that is over brings the progress too', async ({ page }) => {
  test.slow();
  await seedAt(page, OLD_ORIGIN, stored([learner('Mari', 5)]));
  await page.goto(`${NEW_ORIGIN}/`);
  const visits = oldVisits(page);
  await page.getByTestId('start-play').click({ force: true });
  await clear(page);
  await expect(card(page)).toBeVisible(SLOW);
  await page.goBack();
  await expect(page.getByTestId('stage-question')).toBeVisible();
  await page.goForward();
  await expect.poll(() => visits.count).toBe(1);
  await arrived(page);
  await expect(page.getByTestId('lalli-map')).toBeVisible(SLOW);
  expect(await here(page)).toEqual(['Mari']);
});

test('with nothing at the old address the game opens all the same', async ({ page }) => {
  const visits = oldVisits(page);
  await page.goto(`${NEW_ORIGIN}/choose`);
  await pressGame(page);
  expect(visits.count).toBe(1);
  expect(await asked(page)).toBe('asked');
});

test('a home-screen icon is never sent away', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'standalone', { value: true });
  });
  const visits = oldVisits(page);
  await page.goto(`${NEW_ORIGIN}/choose`);
  await pressGame(page);
  expect(visits.count).toBe(0);
});

test('a save here is joined with the arriving one, and again changes nothing', async ({ page }) => {
  await seedAt(page, NEW_ORIGIN, stored([learner('Juku', 2), learner('Learner', 0)]));
  await seedAt(page, OLD_ORIGIN, stored([learner('Mari', 5), learner('Juku', 1)]));
  await page.goto(`${NEW_ORIGIN}/`);
  for (let visit = 0; visit < 2; visit++) {
    await page.goto(`${OLD_ORIGIN}/study/`);
    await expect(page).toHaveURL(`${NEW_ORIGIN}/`);
    await arrived(page);
    await expect.poll(() => here(page)).toEqual(['Juku', 'Mari']);
    expect(await loadedAs(page)).not.toContain('seis=');
  }
});

test('a link to the old address is shared with the picture and description of the new one', async ({
  request,
}) => {
  const page = await (await request.get(`${OLD_ORIGIN}/study/`)).text();
  expect(page).toContain(`content="${NEW_ORIGIN}/share-lallipall-games.jpg"`);
  expect(page).toContain(`property="og:description" content="${SITE_DESCRIPTION}"`);
  expect(page).not.toMatch(/%[A-Z_]+%/);
});

test('what was deleted here does not come back from the old copy', async ({ page }) => {
  await seedAt(page, OLD_ORIGIN, stored([learner('Mari', 5), learner('Juku', 2)]));
  await page.goto(`${OLD_ORIGIN}/study/`);
  await expect(page).toHaveURL(`${NEW_ORIGIN}/`);
  await arrived(page);
  expect(await here(page)).toEqual(['Mari', 'Juku']);
  await page.evaluate(
    ([key, save]) => localStorage.setItem(key!, save!),
    [APP_KEY, stored([learner('Mari', 5)])],
  );
  await page.goto(`${OLD_ORIGIN}/study/`);
  await expect(page).toHaveURL(`${NEW_ORIGIN}/`);
  await arrived(page);
  await expect.poll(() => here(page)).toEqual(['Mari']);
});

test('a save of an older version arrives', async ({ page }) => {
  await seedAt(page, OLD_ORIGIN, stored([learner('Mari', 5)], 0));
  await page.goto(`${OLD_ORIGIN}/study/`);
  await expect(page).toHaveURL(`${NEW_ORIGIN}/`);
  await arrived(page);
  await expect.poll(() => here(page)).toEqual(['Mari']);
});

test('a save in the address from anywhere else is dropped', async ({ page }) => {
  const data = encodeURIComponent(JSON.stringify({ s: stored([learner('Mari', 5)]), l: 'en' }));
  await page.goto(`${NEW_ORIGIN}/choose#seis=${data}`);
  await arrived(page);
  await expect(page.getByRole('button', { name: /^Kaalud - / })).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
  expect(await here(page)).not.toContain('Mari');
});

test('broken data changes nothing', async ({ page }) => {
  await seedAt(page, NEW_ORIGIN, stored([learner('Juku', 2)]));
  await seedAt(page, OLD_ORIGIN, 'not a save');
  await page.goto(`${NEW_ORIGIN}/`);
  await page.goto(`${OLD_ORIGIN}/study/`);
  await expect(page).toHaveURL(`${NEW_ORIGIN}/`);
  await arrived(page);
  await expect.poll(() => here(page)).toEqual(['Juku']);
});

test('a deep link keeps its page and query', async ({ page }) => {
  await seedAt(page, OLD_ORIGIN, stored([learner('Mari', 5)]));
  await page.goto(`${OLD_ORIGIN}/study/games/balance-scale?lang=en`);
  await expect(page).toHaveURL(`${NEW_ORIGIN}/games/balance-scale?lang=en`);
  await arrived(page);
  await expect(page.getByTestId('game-bar')).toBeVisible();
  expect(await here(page)).toEqual(['Mari']);
  await expect.poll(() => loadedAs(page)).not.toContain('seis=');
});

test('a full save with several learners arrives whole', async ({ page }) => {
  const names = ['Mari', 'Juku', 'Kati', 'Peeter', 'Anu', 'Ott'];
  const met = Object.fromEntries(
    Array.from({ length: 400 }, (_, item) => [`sõna-${item}`, { at: 1, day: '2026-01-01' }]),
  );
  const many = names.map((name) => ({
    ...learner(name, 50),
    seen: { word_builder: met, syllable_builder: met },
  }));
  await seedAt(page, OLD_ORIGIN, stored(many));
  await page.goto(`${OLD_ORIGIN}/study/`);
  await expect(page).toHaveURL(`${NEW_ORIGIN}/`);
  await arrived(page);
  await expect.poll(() => here(page)).toEqual(names);
});

test('an icon on the old address copies the progress, and the parent view takes it', async ({
  page,
}) => {
  await seedAt(page, OLD_ORIGIN, stored([learner('Mari', 5)]));
  // Both engines keep the real clipboard behind a permission a test cannot always grant.
  await page.addInitScript((oldOrigin) => {
    if (location.origin === oldOrigin) {
      Object.defineProperty(navigator, 'standalone', { value: true });
    }
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: (text: string) => {
          window.name = text;
          return Promise.resolve();
        },
        readText: () => Promise.resolve(window.name),
      },
    });
  }, OLD_ORIGIN);

  await page.goto(`${OLD_ORIGIN}/study/`);
  await expect(page.getByText(/^Lallipall kolis aadressile lallipall\.ee\./)).toBeVisible();
  await page.getByRole('button', { name: 'Kopeeri mänguseis' }).click();
  await expect(page.getByRole('button', { name: 'Kopeeri mänguseis ✓' })).toBeVisible();
  const copied = await page.evaluate(() => window.name);

  await page.goto(`${NEW_ORIGIN}/parent`);
  // WebKit empties the tab's name across origins.
  await page.evaluate((text) => (window.name = text), copied);
  await page.getByRole('button', { name: 'Kleebi mänguseis' }).click();
  await expect(page.getByRole('status')).toHaveText('Mänguseis on nüüd siin.');
  expect(await here(page)).toEqual(['Mari']);

  await page.evaluate(() => (window.name = 'shopping list'));
  await page.getByRole('button', { name: 'Kleebi mänguseis' }).click();
  await expect(page.getByRole('status')).toHaveText(
    'Kopeeritud tekst ei ole Lallipalli mänguseis.',
  );
  expect(await here(page)).toEqual(['Mari']);
});

test('a save too long for an address is copied by hand', async ({ page }) => {
  const long = { ...learner('Mari', 5), note: 'õ'.repeat(300_000) };
  await seedAt(page, OLD_ORIGIN, stored([long]));
  await page.goto(`${OLD_ORIGIN}/study/`);
  await expect(page.getByRole('button', { name: 'Kopeeri mänguseis' })).toBeVisible();
});
