import { cpSync, rmSync } from 'node:fs';
import { build, type Plugin } from 'vite';
import { buildHandover } from '../scripts/build-handover';
import { writeKillSwitch } from '../src/offline/serviceWorkerPlugin';
import {
  BUILD_A,
  BUILD_B,
  BUILD_HANDOVER,
  BUILD_KILLED,
  NEW_ORIGIN,
  OLD_ORIGIN,
} from './offline-paths';

/** Tells two builds of the same source apart, and gives each a worker of its own. */
const marked = (name: string): Plugin => ({
  name: 'e2e-build-mark',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { name: 'e2e-build', content: name }, injectTo: 'head' },
  ],
});

const buildAs = (name: string, outDir: string) =>
  build({ logLevel: 'warn', plugins: [marked(name)], build: { outDir, emptyOutDir: true } });

export default async function globalSetup(): Promise<void> {
  // The move specs' two origins; on the offline port the app is not at its own address.
  process.env.VITE_SITE_ORIGIN = NEW_ORIGIN;
  process.env.VITE_OLD_ORIGIN = OLD_ORIGIN;
  process.env.VITE_HANDOVER_LIVE = '1';
  await buildAs('a', BUILD_A);
  await buildAs('b', BUILD_B);
  delete process.env.VITE_SITE_ORIGIN;
  delete process.env.VITE_OLD_ORIGIN;
  delete process.env.VITE_HANDOVER_LIVE;
  rmSync(BUILD_KILLED, { recursive: true, force: true });
  cpSync(BUILD_A, BUILD_KILLED, { recursive: true });
  await writeKillSwitch(BUILD_KILLED);
  await buildHandover(BUILD_HANDOVER, NEW_ORIGIN);
}
