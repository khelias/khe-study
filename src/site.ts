/**
 * The app is built twice while it moves: at the root of lallipall.ee, and as before under
 * games.khe.ee/study/ (`VITE_APP_ROOT`). The origins are overridden by the e2e builds only.
 */
// Node runs the e2e specs, which reach this file with no `env` at all.
const env = import.meta.env as ImportMetaEnv | undefined;
export const MOVED = env?.BASE_URL === '/';
export const SITE_ORIGIN = env?.VITE_SITE_ORIGIN ?? 'https://lallipall.ee';
/** What the site says of itself in a search and in a shared link, on both addresses. */
export const SITE_DESCRIPTION =
  'Eestikeelsed õppemängud lastele: laps harjutab lugemist, arvutamist ja nuputamist. Tasuta ja ilma reklaamideta.';
/** The list of the pages for a parent (`src/pages/`), outside the app's routes. */
export const TOPIC_LIST = 'oppemangud';
export const OLD_ORIGIN = env?.VITE_OLD_ORIGIN ?? 'https://games.khe.ee';
/** The old address serves the hand-over page, so a trip there comes back (`deploy.yml`). */
export const HANDOVER_LIVE = env?.VITE_HANDOVER_LIVE === '1';

/** The same two for a build plugin, which has the build's own `env`. */
export const siteOrigins = (built: Record<string, unknown>) => ({
  origin: (built.VITE_SITE_ORIGIN as string | undefined) ?? SITE_ORIGIN,
  oldOrigin: (built.VITE_OLD_ORIGIN as string | undefined) ?? OLD_ORIGIN,
});
