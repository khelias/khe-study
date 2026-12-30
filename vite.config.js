/* global process */
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { siteHtmlPlugin } from './src/move/htmlPlugin';
import { topicPagesPlugin } from './src/pages/topicPagesPlugin';
import { firstPicturePlugin } from './src/offline/firstPicturePlugin';
import { serviceWorkerPlugin } from './src/offline/serviceWorkerPlugin';

const LICENSE_FILE = 'third-party-licenses.md';

/** The star data is not an npm package, so Vite's notice leaves out its licence. */
const skyDataLicensePlugin = () => ({
  name: 'sky-data-license',
  apply: 'build',
  writeBundle(options) {
    const text = readFileSync('src/games/starMapper/sky/data/LICENSE', 'utf8');
    appendFileSync(join(options.dir, LICENSE_FILE), `\n## Star data (d3-celestial)\n\n${text}`);
  },
});

export default defineConfig({
  base: process.env.VITE_APP_ROOT ?? '/',
  // Vite 8.4+ locks its cache folder, so the browser tests keep clear of a dev server started by hand.
  cacheDir: process.env.E2E ? 'node_modules/.vite-e2e' : 'node_modules/.vite',
  plugins: [
    react(),
    tailwindcss(),
    siteHtmlPlugin(),
    firstPicturePlugin(),
    topicPagesPlugin(),
    serviceWorkerPlugin(),
    skyDataLicensePlugin(),
  ],
  // The default .vite/license.md is not published: the deploy's artifact skips dotfiles.
  build: { license: { fileName: LICENSE_FILE } },
  // The consent banner is khe-sites', served by games.khe.ee and lallipall.ee at their root (estate ADR-019).
  server: {
    proxy: {
      '/assets/analytics-consent.js': { target: 'https://games.khe.ee', changeOrigin: true },
    },
  },
});
