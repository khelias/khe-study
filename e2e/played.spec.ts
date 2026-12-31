/**
 * What is played reaches our server only while a parent allows it (ADR 0010).
 */
import { answerLetterMatch, expect, seedForPlay, test } from './fixtures';

test('a round is told of while a parent allows it, and not after', async ({ page }) => {
  const lines: string[] = [];
  await page.route('**/played/**', (route) => {
    lines.push(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
    return route.fulfill({ status: 204 });
  });
  await seedForPlay(page, {}, { once: true });
  const share = page.getByRole('switch', { name: 'Aita mänge paremaks teha' });
  const play = async () => {
    await page.goto('/games/letter-match');
    await answerLetterMatch(page, 8);
    await expect(page.getByTestId('round-end')).toBeVisible();
  };

  await page.goto('/parent');
  await share.click();
  await page.getByRole('button', { name: 'Olen lapsevanem ja luban' }).click();
  await expect(share).toBeChecked();
  await play();
  expect(lines).toEqual([
    expect.stringMatching(/^POST \/played\/letter_match\/\d+\/\d+\/reached$/),
  ]);

  await page.goto('/parent');
  await share.click();
  await expect(share).not.toBeChecked();
  await play();
  expect(lines).toHaveLength(1);
});
