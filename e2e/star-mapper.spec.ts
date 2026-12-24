import {
  changeProblem,
  expect,
  learnerAtLevel,
  outOfReach,
  seedForPlay,
  taskKey,
  test,
  type Page,
} from './fixtures';
import { ASTRONOMY_VISIBLE_CONSTELLATIONS_SKILL } from '../src/curriculum/skills/astronomy';

const SCREENS = [
  { width: 320, height: 568 },
  { width: 390, height: 664 },
  { width: 844, height: 390 },
  { width: 1480, height: 924 },
];

const sky = (page: Page) => page.getByTestId('star-sky');
const phase = (page: Page) => sky(page).getAttribute('data-phase');

interface Way {
  id: string;
  away: number;
  /** Which way the stars are on the screen, and how many pixels off. */
  x: number;
  y: number;
  px: number;
}
const look = (page: Page) =>
  page
    .locator('[data-qa-way]')
    .getAttribute('data-qa-way')
    .then((way) => JSON.parse(way!) as Way);

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

/** A real finger, which `page.mouse` is not: it is what the browser may take over to scroll. */
async function finger(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: { x: number; y: number }) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
  return {
    send,
    drag: async (from: { x: number; y: number }, to: { x: number; y: number }) => {
      await send('touchStart', from);
      for (let i = 1; i <= 10; i++) {
        await send('touchMove', {
          x: from.x + ((to.x - from.x) * i) / 10,
          y: from.y + ((to.y - from.y) * i) / 10,
        });
        await page.waitForTimeout(16);
      }
      // Held a moment, so that the sky is laid down and not thrown.
      await page.waitForTimeout(110);
      await send('touchEnd');
    },
    tap: async (at: { x: number; y: number }) => {
      await send('touchStart', at);
      await send('touchEnd');
    },
  };
}

/** Turns the sky towards the figure until it is within `near` degrees, or home; says in how many drags. */
async function turnTo(page: Page, near = 0): Promise<number> {
  const { width, height } = page.viewportSize()!;
  const { drag } = await finger(page);
  await expect.poll(() => phase(page)).not.toBe('rise');
  for (let drags = 0; drags < 16; drags++) {
    if ((await phase(page)) !== 'seek') return drags;
    const { away, x, y, px } = await look(page);
    if (away < near) return drags;
    const reach = Math.min(width, height) * 0.3;
    const share = Math.min(1, px / (2 * reach));
    const at = (side: number) => ({
      x: width / 2 + side * x * reach * share,
      y: height / 2 + side * y * reach * share,
    });
    await drag(at(1), at(-1));
  }
  throw new Error('The figure did not come home');
}

const openGame = async (page: Page) => {
  await page.goto('/study/games/star-mapper');
  await expect(sky(page)).toBeVisible({ timeout: 10_000 });
};

/** Deals these figures instead, at a moment of a winter evening. */
const deal = (page: Page, ids: string[], kind: 'carry' | 'find') =>
  page
    .evaluate(
      async ([wanted, how]) => {
        const path = '/study/src/curriculum/packs/astronomy/visibleFromEstonia.ts';
        const pack = (
          (await import(/* @vite-ignore */ path)) as {
            ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK: { items: { id: string }[] };
          }
        ).ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK.items;
        const one = (id: string) => pack.find((item) => item.id === id);
        return {
          uid: wanted.join(),
          sceneUtc: Date.UTC(2026, 11, 24, 19),
          tasks: wanted.map((id) => ({ constellation: one(id), kind: how, turn: 45 })),
          others: [
            'ursa_major',
            'ursa_minor',
            'cassiopeia',
            'cepheus',
            'pegasus',
            'andromeda',
            'cygnus',
            'lyra',
            'gemini',
          ].map(one),
        };
      },
      [ids, kind] as const,
    )
    .then((problem) => changeProblem(page, problem));

test.describe('Tähistaevas', () => {
  for (const viewport of SCREENS) {
    test.describe(`at ${viewport.width}x${viewport.height}`, () => {
      test.use({ viewport, hasTouch: true });

      test('a figure is brought home with a finger, and the next one comes', async ({ page }) => {
        const errors = trackErrors(page);
        await seedForPlay(page);
        await openGame(page);
        await turnTo(page);
        const next = page.getByTestId('star-next');
        await expect(next).toBeVisible({ timeout: 8000 });
        // Once the card has come up.
        await expect
          .poll(() => outOfReach(page, '[data-testid^="star-"]:is(button)', 44))
          .toEqual([]);
        const task = await taskKey(page);
        await next.tap();
        await expect.poll(() => taskKey(page)).not.toBe(task);
        await expect(next).toBeHidden();
        expect(errors).toEqual([]);
      });
    });
  }

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 664 }, hasTouch: true });

    test('a round of finding: a wrong one says its name and costs nothing', async ({ page }) => {
      test.setTimeout(60_000);
      await seedForPlay(page, learnerAtLevel('star_mapper', 6));
      await openGame(page);
      await deal(page, ['cassiopeia', 'ursa_minor', 'cygnus'], 'find');
      const prompt = page.getByTestId('world-prompt');
      await expect(prompt).toHaveText('Kus on Kassiopeia?');
      await expect.poll(() => phase(page)).toBe('seek');
      const { tap } = await finger(page);
      const placeOf = async (id: string) => {
        const box = (await page.locator(`[data-pinned="${id}"]`).boundingBox())!;
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      };
      for (const [i, id] of ['cassiopeia', 'ursa_minor', 'cygnus'].entries()) {
        await expect.poll(async () => (await look(page)).id).toBe(id);
        // By the camera's edge to its middle there are others to be tapped by mistake.
        await turnTo(page, i === 0 ? 30 : 12);
        if (i === 0) {
          // The first one in sight that is not asked for, clear of the prompt.
          const others = page.locator(`[data-pinned]:not([data-pinned="${id}"])`);
          const wrong = await others.evaluateAll((buttons) =>
            buttons
              .filter((button) => (button as HTMLElement).style.visibility === 'visible')
              .map((button) => ({
                name: button.ariaLabel,
                box: button.getBoundingClientRect().toJSON() as DOMRect,
              })),
          );
          const other = wrong.find(
            ({ box }) => box.y > 150 && box.x > 0 && box.right < 390 && box.bottom < 560,
          );
          expect(other, 'another figure in sight').toBeDefined();
          await tap({ x: other!.box.x + 22, y: other!.box.y + 22 });
          await expect(prompt).toHaveText(`See on ${other!.name}`);
          await turnTo(page, 12);
        }
        await tap(await placeOf(id));
        await page.getByTestId('star-next').tap({ timeout: 8000 });
      }
      await expect(page.getByTestId('star-next')).toBeHidden({ timeout: 8000 });
      await expect(page).toHaveURL(/star-mapper/);
      await expect(sky(page)).toBeHidden();
    });

    test('found earlier, a figure stands in Minu taevas and tells its story', async ({ page }) => {
      const { learners } = learnerAtLevel('star_mapper', 9);
      const [learner] = learners;
      const fact = { attempts: 3, correct: 2, avgResponseMs: 900, lastSeen: 1 };
      const before = {
        ...learner!,
        skillMastery: {
          [ASTRONOMY_VISIBLE_CONSTELLATIONS_SKILL.id]: {
            attempts: 6,
            correct: 4,
            streak: 0,
            avgResponseMs: 900,
            factsKnown: { orion: fact, taurus: fact },
          },
        },
      };
      await seedForPlay(page, {
        learners: [before],
        activeLearnerId: before.id,
        activeLearnerProfile: before,
      });
      await openGame(page);
      await page.getByTestId('star-my-sky').tap();
      await expect(page.getByTestId('star-shelf')).toContainText('2/38');
      await page.getByRole('button', { name: 'Orion' }).tap();
      await page.getByTestId('star-book').tap();
      await expect(page.getByTestId('star-story')).toContainText('Koodid ja Rehad');
      await expect(page.getByTestId('star-story')).toContainText('Allikas:');
      await page.getByTestId('star-close').tap();
      await page.getByTestId('star-shelf-close').tap();
      await expect.poll(() => phase(page)).toBe('seek');
    });

    test('plays without WebGL, on stars of its own', async ({ page }) => {
      await page.addInitScript(() => {
        type GetContext = (this: HTMLCanvasElement, type: string, ...rest: unknown[]) => unknown;
        const proto = HTMLCanvasElement.prototype as unknown as { getContext: GetContext };
        const real = proto.getContext;
        proto.getContext = function (type, ...rest) {
          return type.startsWith('webgl') ? null : real.call(this, type, ...rest);
        };
      });
      await seedForPlay(page);
      await openGame(page);
      await expect(page.locator('[data-webgl="failed"]')).toBeAttached();
      await turnTo(page);
      await expect(page.getByTestId('star-next')).toBeVisible({ timeout: 8000 });
    });

    test('for less motion the sky stays where the finger leaves it', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await seedForPlay(page);
      await openGame(page);
      await expect.poll(() => phase(page)).toBe('seek');
      const before = (await look(page)).away;
      const { send } = await finger(page);
      // Thrown: let go while it moves.
      await send('touchStart', { x: 200, y: 300 });
      for (const x of [215, 230, 245, 260]) await send('touchMove', { x, y: 300 });
      await send('touchEnd');
      const { away } = await look(page);
      expect(away).not.toBeCloseTo(before, 1);
      await page.waitForTimeout(400);
      expect((await look(page)).away).toBeCloseTo(away, 5);
      await turnTo(page);
      await expect(page.getByTestId('star-next')).toBeVisible({ timeout: 8000 });
    });
  });
});
