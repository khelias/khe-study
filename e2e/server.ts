// Serves production builds as the homelab's nginx does: the SPA fallback under the app's path, a
// 404 for a missing hashed file or worker, `no-cache` on everything but the hashed files.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import {
  BUILD_A,
  BUILD_HANDOVER,
  LIVE,
  MOVE_PORT,
  OFFLINE_PORT,
  OLD_PORT,
} from './offline-paths.ts';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

function serve(dir: string, base: string, port: number): void {
  const root = resolve(dir);
  createServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname;
    const inside = path.startsWith(base);
    let relative = path.slice(base.length);
    if (relative.endsWith('/') && existsSync(join(root, relative, 'index.html'))) {
      relative += 'index.html';
    }
    let file = join(root, relative);
    const found = inside && existsSync(file) && statSync(file).isFile();
    const noFallback = relative.startsWith('assets/') || relative === 'sw.js';
    if (!inside || (!found && noFallback)) {
      response.statusCode = 404;
      response.end();
      return;
    }
    if (!found) file = join(root, 'index.html');
    response.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
    response.setHeader(
      'Cache-Control',
      relative.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    );
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    createReadStream(file).pipe(response);
  }).listen(port, '127.0.0.1');
}

serve(LIVE, '/', OFFLINE_PORT);
serve(BUILD_A, '/', MOVE_PORT);
serve(BUILD_HANDOVER, '/study/', OLD_PORT);
