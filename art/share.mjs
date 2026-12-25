/**
 * The picture a chat shows for the app's link, `public/share-lallipall.jpg`: the summer camp, the logo and Lallipall,
 * drawn large by `him.py`: `node art/share.mjs HIM.png`. Chat apps keep a picture by its address, so a changed one gets
 * a new name, also in `index.html`.
 */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const root = new URL('..', import.meta.url);
const data = (from, type) => `data:image/${type};base64,${readFileSync(from).toString('base64')}`;
const camp = data(new URL('src/components/camp/art/summer.webp', root), 'webp');
const logo = data(new URL('src/components/lallipall/logo.svg', root), 'svg+xml');
const him = data(process.argv[2], 'png');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>
  body { margin: 0; background: url(${camp}) 50% 58% / 1500px; }
  img { position: absolute; }
  .logo { left: 56px; top: 118px; width: 660px; }
  .him { right: 24px; bottom: -34px; height: 640px; }
  .shade { position: absolute; right: 60px; bottom: 26px; width: 440px; height: 92px; border-radius: 50%;
    background: radial-gradient(closest-side, rgb(16 38 22 / 0.6) 35%, transparent); }
</style><div class="shade"></div><img class="him" src="${him}"><img class="logo" src="${logo}">`);
await page.waitForFunction(() => [...document.images].every((one) => one.complete));
await page.screenshot({
  path: new URL('public/share-lallipall.jpg', root).pathname,
  type: 'jpeg',
  quality: 86,
});
await browser.close();
