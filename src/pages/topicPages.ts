/**
 * The pages a parent's search finds (ADR 0009 point 9): plain HTML beside the app, a subject each, with
 * a way into the right game for each class. They take the app's stylesheet and no script.
 */
import { GAME_CONFIG } from '../games/data';
import { menuObject } from '../games/menuObject';
import { et } from '../i18n/locales/et';
import { CLASS_PARAM, type ClassName } from '../learner/classParam';
import { gameIdToSlug } from '../utils/gameSlug';
import { LIST, TOPICS, type Topic } from './topics';

export interface Site {
  origin: string;
  oldOrigin: string;
  /** The built address of a source file. */
  file: (source: string) => string;
  css: readonly string[];
}

const CLASS_NAME: Record<ClassName, string> = {
  lasteaed: 'Lasteaed',
  '1': '1. klass',
  '2': '2. klass',
  '3': '3. klass',
};

const PLAY = `<span class="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sun"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 3l14 9-14 9z"/></svg></span>`;

const escaped = (text: string): string =>
  text.replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt(0)};`);

type Copy = Record<string, { title: string; desc: string } | undefined>;

/** A game's name and line; where it stands for its mechanic's card, the card's line says more. */
const gameCopy = (gameId: string): { title: string; desc: string } => {
  const copy = (et.games as Copy)[gameId];
  if (!copy || !GAME_CONFIG[gameId]) throw new Error(`topic pages: no game ${gameId}`);
  return { title: copy.title, desc: ((et.mechanics as Copy)[gameId] ?? copy).desc };
};

/** In Estonian whatever language the device was left in, since the page is. */
const gameUrl = (gameId: string, klass?: ClassName): string =>
  `/games/${gameIdToSlug(gameId)}?lang=et${klass ? `&${CLASS_PARAM}=${klass}` : ''}`;

const thing = ({ file }: Site, gameId: string): string =>
  `<img src="${file(`src/components/pictures/objects/${menuObject(gameId)}.webp`)}" alt="" width="64" height="64" class="h-16 w-16 shrink-0 object-contain">`;

const row = (href: string, before: string, name: string, line: string, after = ''): string =>
  `<li class="ui-row"><a href="${escaped(href)}" class="flex min-h-16 items-center gap-3 px-4 py-2.5 focus-visible:-outline-offset-3">${before}<span class="min-w-0 flex-1"><span class="block text-[18px] font-bold">${escaped(name)}</span> <span class="block text-ink-2">${escaped(line)}</span></span>${after}</a></li>`;

const rows = (items: readonly string[]): string =>
  `<ul class="ui-card overflow-hidden">${items.join('')}</ul>`;

function page(
  site: Site,
  { slug, title, description, heading, text }: Pick<Topic, keyof typeof LIST>,
  picture: string,
  body: string,
): string {
  const { origin, oldOrigin, css, file } = site;
  const url = `${origin}/${slug}/`;
  const fullTitle = escaped(`${title} | ${et.menu.title}`);
  const about = escaped(description);
  const links = [
    ...(slug === LIST.slug ? [] : [{ label: 'Kõik õppemängud', href: `/${LIST.slug}/` }]),
    { label: et.siteFooter.privacy, href: `${oldOrigin}/privacy?lang=et` },
    { label: 'KHE.ee', href: 'https://khe.ee/?lang=et' },
  ];
  return `<!doctype html>
<html lang="et" data-theme="light">
<head>
<meta charset="UTF-8">
<title>${fullTitle}</title>
<meta name="description" content="${about}">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" content="#cfe3ea">
<link rel="canonical" href="${url}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/icon-180.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="${et.menu.title}">
<meta property="og:title" content="${fullTitle}">
<meta property="og:description" content="${about}">
<meta property="og:image" content="${origin}/${picture}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${css.map((href) => `<link rel="stylesheet" href="${href}">`).join('\n')}
</head>
<body class="app-bg min-h-dvh font-sans text-[17px] leading-normal">
<div class="mx-auto w-full max-w-2xl px-4 pb-10 pt-4">
<header class="mb-6"><a href="/" class="inline-block"><img src="${file('src/components/lallipall/logo.svg')}" alt="${et.menu.title}" class="w-40"></a></header>
<main>
<h1 class="ui-title">${escaped(heading)}</h1>
<p class="mb-6 mt-3 text-[18px]">${escaped(text)}</p>
${body}
</main>
<footer class="mt-10 text-center text-[15px] text-ink-2">
<p>Tasuta, ilma reklaamide ja kontota.</p>
<nav aria-label="${et.siteFooter.linksLabel}" class="flex flex-wrap justify-center gap-x-1">${links
    .map(
      ({ label, href }) =>
        `<a href="${href}" class="inline-flex min-h-11 items-center px-2.5 underline underline-offset-4">${label}</a>`,
    )
    .join('')}</nav>
</footer>
</div>
</body>
</html>
`;
}

function topicPage(site: Site, topic: Topic): string {
  const { gameId, slug, classes, more } = topic;
  const picture = `pages/${slug}.jpg`;
  const playing = escaped(`Pilt mängust „${gameCopy(gameId).title}“`);
  const others = more.map((id) => {
    const { title, desc } = gameCopy(id);
    return row(gameUrl(id), thing(site, id), title, desc);
  });
  return page(
    site,
    topic,
    picture,
    `<img src="/${picture}" alt="${playing}" width="1200" height="630" class="ui-card mb-6 h-auto w-full">
<h2 class="ui-heading mb-2.5">Vali klass ja mängi</h2>
${rows(classes.map(({ klass, gameId: id = gameId, practises }) => row(gameUrl(id, klass), '', CLASS_NAME[klass], practises, PLAY)))}${
      others.length > 0
        ? `\n<h2 class="ui-heading mb-2.5 mt-8">Veel mänge</h2>\n${rows(others)}`
        : ''
    }`,
  );
}

/** Every page by its file in the build. */
export function topicPages(site: Site): Record<string, string> {
  const list = rows(
    TOPICS.map(({ slug, gameId, heading, line }) =>
      row(`/${slug}/`, thing(site, gameId), heading, line),
    ),
  );
  return Object.fromEntries([
    [`${LIST.slug}/index.html`, page(site, LIST, 'share-lallipall-games.jpg', list)],
    ...TOPICS.map((topic) => [`${topic.slug}/index.html`, topicPage(site, topic)]),
  ]) as Record<string, string>;
}
