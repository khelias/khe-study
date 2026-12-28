import type { Plugin } from 'vite';
import { APP_KEY, LOCALE_KEY } from '../games/appKey';
import { et } from '../i18n/locales/et';
import { siteOrigins, TOPIC_LIST } from '../site';
import { ARRIVAL, ASKED_KEY, TAKEN_KEY, takeArrival } from './arrival';
import { readSave } from './readSave';

const DESCRIPTION =
  'Eestikeelsed õppemängud lastele: laps harjutab lugemist, arvutamist ja nuputamist. Tasuta ja ilma reklaamideta.';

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
    PAGE_TITLE: moved ? et.menu.siteTitle : 'Lallipall | KHE Games',
    // One Web Analytics site an address.
    ANALYTICS_TOKEN: moved
      ? 'cb92cc8f224a405a8aa0a6e46df16f30'
      : '81aecd30e30c4e97a4d733334d88775b',
    PRIVACY_URL: moved ? `${oldOrigin}/privacy` : '/privacy',
    JSON_LD: JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': moved ? [website, app] : [app],
    }),
    WITHOUT_SCRIPT: moved
      ? `<noscript><h1>${et.menu.siteTitle}</h1><p>${DESCRIPTION}</p><a href="/${TOPIC_LIST}/">${et.parent.byTopic}</a></noscript>`
      : '',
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
      const { origin, oldOrigin } = siteOrigins(config.env);
      values = pageValues(config.base === '/', origin, oldOrigin);
    },
    transformIndexHtml: {
      order: 'pre',
      // A function as the replacement, so a `$` in a value is not read as a pattern.
      handler: (html) => html.replace(/%([A-Z_]+)%/g, (all, key: string) => values[key] ?? all),
    },
  };
}
