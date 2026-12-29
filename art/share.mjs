/**
 * The picture a chat shows for the app's link, `public/share-lallipall-games.jpg`: the summer camp, the logo, a
 * line that says what it is, and Lallipall, drawn large by `him.py`: `node art/share.mjs HIM.png`. Chat apps keep a
 * picture by its address, so a changed one gets a new name, also in `index.html` and `LICENSE`.
 */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const root = new URL('..', import.meta.url);
const data = (from, type) => `data:image/${type};base64,${readFileSync(from).toString('base64')}`;
const camp = data(new URL('src/components/camp/art/summer.webp', root), 'webp');
const logo = data(new URL('src/components/lallipall/logo.svg', root), 'svg+xml');
const him = data(process.argv[2], 'png');
const lilita = data(new URL('src/assets/fonts/lilita-one-latin-400-normal.woff2', root), 'woff2');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>
  @font-face { font-family: Lilita; src: url(${lilita}); }
  body { margin: 0; background: url(${camp}) 50% 58% / 1500px; }
  img { position: absolute; }
  .logo { left: 56px; top: 92px; width: 660px; }
  p { position: absolute; left: 62px; top: 412px; margin: 0; font: 62px Lilita; color: #17324d;
    -webkit-text-stroke: 14px #fff; paint-order: stroke fill; stroke-linejoin: round; }
  .him { right: 24px; bottom: -34px; height: 640px; }
  .shade { position: absolute; right: 60px; bottom: 26px; width: 440px; height: 92px; border-radius: 50%;
    background: radial-gradient(closest-side, rgb(16 38 22 / 0.6) 35%, transparent); }
</style><div class="shade"></div><img class="him" src="${him}"><img class="logo" src="${logo}"><p>õppemängud lastele</p>`);
await page.waitForFunction(() => [...document.images].every((one) => one.complete));
await page.evaluate(() => document.fonts.ready);
await page.screenshot({
  path: new URL('public/share-lallipall-games.jpg', root).pathname,
  type: 'jpeg',
  quality: 86,
});
await browser.close();
