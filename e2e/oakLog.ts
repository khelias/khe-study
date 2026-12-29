import type { Page } from './fixtures';

const log = (page: Page) => page.getByTestId('oak-log');
/** A loose block with this text. */
export const loose = (page: Page, text: string) =>
  page
    .locator('.oak-block:not([data-laid])')
    .filter({ hasText: new RegExp(`^${text}$`) })
    .first();

/** Lays the task's answer on the log, or its first `count` parts. */
export async function layAnswer(page: Page, count?: number): Promise<void> {
  const parts = ((await log(page).getAttribute('data-qa-answer')) ?? '').split('|').slice(0, count);
  const filled = await page
    .locator('.oak-block[data-laid]')
    .evaluateAll((blocks) => blocks.map((block) => Number(block.getAttribute('data-laid'))));
  for (const [place, part] of parts.entries())
    if (!filled.includes(place)) await loose(page, part).click();
}
