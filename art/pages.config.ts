/** Takes the pictures on the pages for a parent: `npx playwright test -c art/pages.config.ts`. */
import { defineConfig } from '@playwright/test';

const PORT = 5199;

export default defineConfig({
  testDir: '.',
  testMatch: 'pages.shots.ts',
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  timeout: 90_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    // 1200 by 630 in the file, and close enough for a phone to show what the game asks.
    viewport: { width: 800, height: 420 },
    deviceScaleFactor: 1.5,
    launchOptions: process.platform === 'darwin' ? { args: ['--use-angle=metal'] } : {},
  },
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: true,
  },
});
