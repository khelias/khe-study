// Writes what games.khe.ee/study/ holds once the app has moved: the hand-over page, and the
// kill-switch as `sw.js`, so installed workers go away (estate ADR-041).
//
//   node scripts/build-handover.ts <out-dir>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP_KEY, LOCALE_KEY } from '../src/games/appKey.ts';
import { writeKillSwitch } from '../src/offline/serviceWorkerPlugin.ts';
import { SITE_DESCRIPTION, SITE_ORIGIN } from '../src/site.ts';

export async function buildHandover(outDir: string, siteOrigin: string): Promise<void> {
  mkdirSync(outDir, { recursive: true });
  const page = readFileSync('handover/index.html', 'utf8')
    .replace(/%SITE_ORIGIN%/g, siteOrigin)
    .replace(/%DESCRIPTION%/g, SITE_DESCRIPTION)
    .replace(/%APP_KEY%/g, APP_KEY)
    .replace(/%LOCALE_KEY%/g, LOCALE_KEY);
  writeFileSync(join(outDir, 'index.html'), page);
  await writeKillSwitch(outDir);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const outDir = process.argv[2];
  if (!outDir) throw new Error('usage: build-handover.ts <out-dir>');
  await buildHandover(outDir, SITE_ORIGIN);
}
