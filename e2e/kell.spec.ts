import {
  expect,
  learnerAtLevel,
  outOfReach,
  promptBox,
  SCREENS,
  seedForPlay,
  stepToLevel,
  test,
  type Page,
} from './fixtures';

async function openDay(page: Page): Promise<void> {
  await page.goto('/study/games/time-match?seed=3');
  await expect(page.getByTestId('world-stage')).toHaveAttribute('data-ready', 'true', {
    timeout: 10_000,
  });
}

const dial = (page: Page) => page.getByTestId('day-dial');
const status = (page: Page) => page.getByTestId('world-stage').getByRole('status');
/** The minutes since midnight that the running clock or the sentence asks for. */
const goal = async (page: Page) =>
  Number((await page.locator('[data-qa-goal]').getAttribute('data-qa-goal'))?.split(' ')[1]);
const phase = (page: Page, name: string) =>
  expect(page.locator('[data-qa-goal]')).toHaveAttribute('data-qa-goal', new RegExp(`^${name} `), {
    timeout: 10_000,
  });

test('the hands bring five things of the day, and a clock stopped too early costs a life', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await seedForPlay(page);
  await openDay(page);
  const lives = page.getByTestId('round-lives');

  // A finger takes the short hand from its end and leaves it an hour on: no life for a wrong time.
  const box = (await dial(page).boundingBox())!;
  const [x, y, r] = [box.x + box.width / 2, box.y + box.height / 2, box.width * 0.13];
  await page.mouse.move(x, y - r);
  await page.mouse.down();
  await page.mouse.move(x + r * 0.5, y - r * 0.87);
  await page.mouse.move(x + r * 0.87, y - r * 0.5);
  await page.mouse.up();
  await expect(status(page)).toContainText('Praegu on kell');
  await expect(lives).toHaveAccessibleName('Elusid alles: 3');

  for (let thing = 1; thing <= 5; thing++) {
    await phase(page, 'set');
    await dial(page).focus();
    const now = Number(await dial(page).getAttribute('aria-valuenow'));
    const hours = ((await goal(page)) - now) / 60;
    for (let i = 0; i < Math.abs(hours); i++) {
      await page.keyboard.press(hours > 0 ? 'ArrowUp' : 'ArrowDown');
    }
    await page.keyboard.press('Enter');
    await phase(page, 'came');
  }
  await page.getByTestId('day-skip').click({ timeout: 10_000 });

  await phase(page, 'run');
  await dial(page).click();
  await expect(status(page)).toContainText('liiga vara');
  await expect(lives).toHaveAccessibleName('Elusid alles: 2');
  for (let stop = 1; stop <= 3; stop++) {
    await phase(page, 'run');
    const at = (await goal(page)) % 720;
    await page.waitForFunction(
      (minutes) => {
        const stage = document.querySelector<HTMLElement>('[style*="--hour"]')!;
        const now = parseFloat(stage.style.getPropertyValue('--hour')) * 2;
        return Math.abs(now - minutes) < 6;
      },
      at,
      { timeout: 30_000 },
    );
    await dial(page).click();
    await phase(page, 'stopped');
  }
  await expect(page.getByTestId('round-end').getByRole('heading')).toHaveText('Ring tehtud!', {
    timeout: 6_000,
  });
});

const CONTROLS = '[data-testid="day-dial"], [data-testid^="paid-hint"], [data-tip] button';

test('the clock, the hint and the tip can be reached on every screen', async ({ page }) => {
  await seedForPlay(page, { ...learnerAtLevel('time_match', 3, 3), stars: 9 });
  await openDay(page);
  for (const viewport of SCREENS) {
    await page.setViewportSize(viewport);
    await expect
      .poll(() => outOfReach(page, CONTROLS, 44), { message: `${viewport.width}` })
      .toEqual([]);
    const { covered, cut } = await promptBox(page);
    expect({ covered, cut }, `the prompt at ${viewport.width}`).toEqual({
      covered: false,
      cut: false,
    });
  }
});

test('level 7 writes the time where level 6 says it in words', async ({ page }) => {
  await seedForPlay(page, learnerAtLevel('time_match', 6, 7));
  await openDay(page);
  await expect(status(page)).not.toContainText(/\d:\d\d/);
  await stepToLevel(page, 7);
  await expect(status(page)).toContainText(/kell \d{1,2}:\d\d/);
});

test('from level 13 a thing is said by how much later it comes', async ({ page }) => {
  await seedForPlay(page, learnerAtLevel('time_match', 13));
  await openDay(page);
  const from = Number(await dial(page).getAttribute('aria-valuenow'));
  const said = await status(page).innerText();
  const [, hour, minute] = /Kell oli (\d+):(\d+)/.exec(said) ?? [];
  expect(Number(hour) * 60 + Number(minute)).toBe(from);
  const [, hours = 0] = /(\d+) h/.exec(said) ?? [];
  const [, minutes = 0] = /(\d+) min/.exec(said) ?? [];
  expect((from + Number(hours) * 60 + Number(minutes)) % (24 * 60)).toBe(await goal(page));
});
