/** Writes Lallipall's model with every hat and face for `him.py`: `node art/him.mjs OUT_DIR [HAT...]` */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const [out, ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 5207, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (error) => console.error(error.message));
await page.goto('http://localhost:5207/study/art/him-model.ts');
const { poses, hats } = await page.evaluate(async () => {
  const { poses, hats } = await import('/study/art/him-model.ts');
  return { poses, hats };
});
for (const hat of only.length > 0 ? only : hats)
  for (let at = 0; at < poses; at++) {
    const file = await page.evaluate(
      async ([hat, at]) => (await import('/study/art/him-model.ts')).model(hat, at),
      [hat, at],
    );
    writeFileSync(`${out}/${hat}@${at}.glb`, Buffer.from(file, 'base64'));
  }
await browser.close();
await server.close();
