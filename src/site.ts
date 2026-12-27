/**
 * The app is built twice while it moves: at the root of lallipall.ee, and as before under
 * games.khe.ee/study/ (`VITE_APP_ROOT`). The origins are overridden by the e2e builds only.
 */
// Node runs the e2e specs, which reach this file with no `env` at all.
const env = import.meta.env as ImportMetaEnv | undefined;
export const MOVED = env?.BASE_URL === '/';
export const SITE_ORIGIN = env?.VITE_SITE_ORIGIN ?? 'https://lallipall.ee';
export const OLD_ORIGIN = env?.VITE_OLD_ORIGIN ?? 'https://games.khe.ee';
/** The old address serves the hand-over page, so a trip there comes back (`deploy.yml`). */
export const HANDOVER_LIVE = env?.VITE_HANDOVER_LIVE === '1';
