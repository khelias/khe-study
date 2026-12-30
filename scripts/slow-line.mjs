/**
 * How long a new child waits on a slow phone line (1.6 Mbit/s, 150 ms), on a production build: for the
 * camp, for the button, and from an immediate press on it for the field where the ball is pulled.
 *
 *   npm run build && node scripts/slow-line.mjs [an earlier build's directory ...]
 *
 * Exits 1 when `dist` is over its limits. The way through the old address (`src/move/detour.ts`) is not
 * in it. Files go over HTTP/2, as on the site, since how they share the line is what is measured.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createSecureServer } from 'node:http2';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';

const LINE = {
  offline: false,
  latency: 150,
  downloadThroughput: 200_000,
  uploadThroughput: 90_000,
};
const LIMITS = { camp: 3, throw: 10 };
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};
const ZIPPED = new Set(['.html', '.js', '.css', '.svg', '.webmanifest']);

/** A certificate for this run alone. */
function certificate() {
  const dir = mkdtempSync(join(tmpdir(), 'slow-line-'));
  const [key, cert] = [join(dir, 'key.pem'), join(dir, 'cert.pem')];
  const asks = ['-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=localhost'];
  execFileSync('openssl', ['req', '-x509', ...asks, '-keyout', key, '-out', cert], {
    stdio: 'ignore',
  });
  const made = { key: readFileSync(key), cert: readFileSync(cert) };
  rmSync(dir, { recursive: true });
  return made;
}

function serve(dir, secrets) {
  const root = resolve(dir);
  const ready = new Map();
  const server = createSecureServer(secrets, (request, response) => {
    const { pathname } = new URL(request.url, 'https://localhost');
    let file = join(root, decodeURIComponent(pathname));
    const found = existsSync(file) && statSync(file).isFile();
    if (!found && pathname.startsWith('/assets/')) {
      response.writeHead(404);
      return response.end();
    }
    if (!found) file = join(root, 'index.html');
    const type = extname(file);
    if (!ready.has(file)) {
      const whole = readFileSync(file);
      ready.set(file, ZIPPED.has(type) ? gzipSync(whole) : whole);
    }
    response.writeHead(200, {
      'content-type': TYPES[type] ?? 'application/octet-stream',
      'cache-control': pathname.startsWith('/assets/') ? 'max-age=31536000, immutable' : 'no-cache',
      ...(ZIPPED.has(type) && { 'content-encoding': 'gzip' }),
    });
    response.end(ready.get(file));
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}

async function measure(browser, dir, secrets) {
  const server = await serve(dir, secrets);
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    ignoreHTTPSErrors: true,
  });
  try {
    const page = await context.newPage();
    const line = await context.newCDPSession(page);
    await line.send('Network.enable');
    await line.send('Network.emulateNetworkConditions', LINE);
    const from = Date.now();
    const since = (then) => Math.round((Date.now() - then) / 100) / 10;
    const times = {};
    // It does not wait for the page to load, which on this line comes long after the camp.
    await page.goto(`https://127.0.0.1:${server.address().port}/`, { waitUntil: 'commit' });
    await page.waitForFunction(
      () => [...document.images].some((i) => /summer/.test(i.src) && i.complete && i.naturalWidth),
      null,
      { timeout: 60_000, polling: 50 },
    );
    times.camp = since(from);
    const play = page.getByTestId('start-play');
    const isThere = await play.waitFor({ timeout: 15_000 }).then(
      () => true,
      () => false,
    );
    // A build from before the first throw.
    if (!isThere) return times;
    times.button = since(from);
    await play.tap({ force: true });
    const pressed = Date.now();
    await page
      .locator('[data-testid="lalli-track"][data-phase="aim"]')
      .waitFor({ timeout: 60_000 });
    times.throw = since(pressed);
    return times;
  } finally {
    await context.close();
    server.close();
  }
}

const secrets = certificate();
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : [],
});
const builds = [...process.argv.slice(2), 'dist'];
let last = {};
// One after another, so that they do not share the machine.
for (const dir of builds) {
  last = await measure(browser, dir, secrets);
  const said = Object.entries(last).map(([what, seconds]) => `${what} ${seconds.toFixed(1)} s`);
  console.log(`${dir}: ${said.join(', ')}`);
}
await browser.close();
const over = Object.entries(LIMITS).filter(([what, limit]) => !(last[what] <= limit));
for (const [what, limit] of over) console.error(`dist: ${what} is over ${limit} s`);
process.exit(over.length > 0 ? 1 : 0);
