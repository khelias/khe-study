import type { Plugin } from 'vite';
import { APP_KEY, LOCALE_KEY } from '../games/appKey';
import { OLD_ORIGIN, SITE_ORIGIN } from '../site';
import { ARRIVAL, ASKED_KEY, TAKEN_KEY, takeArrival } from './arrival';
import { readSave } from './readSave';

const DESCRIPTION = 'Lühikesed mängud, millega laps harjutab lugemist, arvutamist ja nuputamist.';

/** What `index.html` says differently at the root of its own domain and under /study/. */
function pageValues(moved: boolean, siteOrigin: string, oldOrigin: string) {
  const url = moved ? `${siteOrigin}/` : `${oldOrigin}/study/`;
  const app = {
    '@type': 'WebApplication',
    '@id': `${url}#app`,
    url,
    name: 'Lallipall',
    description: DESCRIPTION,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
    isPartOf: { '@id': moved ? `${url}#website` : `${oldOrigin}/#website` },
    inLanguage: ['et', 'en'],
  };
  const website = {
    '@type': 'WebSite',
    '@id': `${url}#website`,
    url,
    name: 'Lallipall',
    alternateName: 'lallipall.ee',
    inLanguage: ['et', 'en'],
  };
  const args = [oldOrigin, APP_KEY, ASKED_KEY, ARRIVAL, LOCALE_KEY, TAKEN_KEY].map((arg) =>
    JSON.stringify(arg),
  );
  return {
    PAGE_URL: url,
    DESCRIPTION,
    SITE_NAME: moved ? 'Lallipall' : 'KHE Games',
    PAGE_TITLE: moved ? 'Lallipall' : 'Lallipall | KHE Games',
    // lallipall.ee's Web Analytics site has no token yet, and the banner stays away without one.
    ANALYTICS_TOKEN: moved ? '__lallipall__' : '81aecd30e30c4e97a4d733334d88775b',
    PRIVACY_URL: moved ? `${oldOrigin}/privacy` : '/privacy',
    JSON_LD: JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': moved ? [website, app] : [app],
    }),
    ARRIVAL_SCRIPT: moved
      ? `<script>(${takeArrival.toString()})(${readSave.toString()}, ${args.join(', ')})</script>`
      : '',
  };
}

export function siteHtmlPlugin(): Plugin {
  let values: Record<string, string> = {};
  return {
    name: 'lallipall-site-html',
    configResolved(config) {
      values = pageValues(
        config.base === '/',
        (config.env.VITE_SITE_ORIGIN as string | undefined) ?? SITE_ORIGIN,
        (config.env.VITE_OLD_ORIGIN as string | undefined) ?? OLD_ORIGIN,
      );
    },
    transformIndexHtml: {
      order: 'pre',
      // A function as the replacement, so a `$` in a value is not read as a pattern.
      handler: (html) => html.replace(/%([A-Z_]+)%/g, (all, key: string) => values[key] ?? all),
    },
  };
}
