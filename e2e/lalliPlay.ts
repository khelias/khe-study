/** Lallipall's track as a spec plays it. */
import type { Locator } from '@playwright/test';
import { expect, type Page } from './fixtures';

export const track = (page: Page) => page.getByTestId('lalli-track');
export const card = (page: Page) => page.getByTestId('lalli-card');
/** Without a graphics card, as in CI, the field moves slower than the clock. */
export const SLOW = { timeout: 45_000 };

/** Aims by the arrow keys, from half strength straight ahead, and lets go. */
export async function throwByKeys(page: Page, harder: number, right: number): Promise<void> {
  const press = async (key: string, times: number) => {
    for (let i = 0; i < times; i++) await page.keyboard.press(key);
  };
  await press(harder < 0 ? 'ArrowDown' : 'ArrowUp', Math.abs(harder));
  await press(right < 0 ? 'ArrowLeft' : 'ArrowRight', Math.abs(right));
  await page.keyboard.press('Space');
}

/** One finger on the middle of the screen, the way a browser feels it. */
export async function finger(page: Page) {
  const own = await page.context().newCDPSession(page);
  const { width, height } = page.viewportSize()!;
  const at = (across = 0, down = 0) => [{ x: width / 2 + across, y: height * 0.55 + down }];
  const send = (type: string, touchPoints: { x: number; y: number }[]) =>
    own.send('Input.dispatchTouchEvent', {
      type: type as 'touchStart',
      touchPoints,
    });
  return {
    down: (across?: number, up?: number) => send('touchStart', at(across, up)),
    move: (across: number, up: number) => send('touchMove', at(across, up)),
    lift: () => send('touchEnd', []),
    cancel: () => send('touchCancel', []),
  };
}
/** Pulls him back with a finger, the way a child does. */
export async function pull(page: Page, down: number, across = 0): Promise<void> {
  const one = await finger(page);
  await one.down();
  for (let i = 1; i <= 6; i++) await one.move((across * i) / 6, (down * i) / 6);
  await one.lift();
}

type At = { x: number; y: number };
export async function middleOf(one: Locator): Promise<At> {
  const { x, y, width, height } = (await one.boundingBox())!;
  return { x: x + width / 2, y: y + height / 2 };
}
/** Carries what is under a finger from one place of the screen to another. */
export async function carry(page: Page, from: At, to: At): Promise<void> {
  const { width, height } = page.viewportSize()!;
  const [across, down] = [from.x - width / 2, from.y - height * 0.55];
  const one = await finger(page);
  await one.down(across, down);
  for (let i = 1; i <= 6; i++)
    await one.move(across + ((to.x - from.x) * i) / 6, down + ((to.y - from.y) * i) / 6);
  await one.lift();
}

/** The same throw as by the keys, made with a finger: `harder` is a step of theirs (`pull.ts`). */
export async function throwByFinger(page: Page, harder: number): Promise<void> {
  const full = Math.min(190, page.viewportSize()!.height * 0.3);
  await pull(page, 14 + full * (0.5 + harder * 0.04));
}

export const aims = (page: Page) => expect(track(page)).toHaveAttribute('data-phase', 'aim', SLOW);
/** Throws are not counted out: a miss is followed by another, a little harder or softer. */
export async function clear(
  page: Page,
  thrown: (harder: number) => Promise<void> = (harder) => throwByKeys(page, harder, 0),
): Promise<void> {
  await aims(page);
  for (const harder of [1, -1, 2, -2, 3, 4]) {
    await thrown(harder);
    await expect(track(page)).toHaveAttribute('data-phase', 'fly', SLOW);
    await expect(track(page)).toHaveAttribute('data-phase', /aim|done|falls|shut|card/, SLOW);
    if ((await track(page).getAttribute('data-phase')) !== 'aim') return;
  }
}
