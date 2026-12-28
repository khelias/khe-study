import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { skillRegistry } from '../../curriculum';
import { GAME_CONFIG } from '../../games/data';
import { startLevel } from '../../games/startLevels';
import { classStage } from '../../learner/classParam';
import { slugToGameId } from '../../utils/gameSlug';
import { topicPages } from '../topicPages';
import { LIST, TOPICS } from '../topics';

const ORIGIN = 'https://lallipall.ee';
const pages = topicPages({
  origin: ORIGIN,
  oldOrigin: 'https://games.khe.ee',
  css: ['/assets/index.css'],
  file: (source) => `/${source}`,
});
const all = Object.entries(pages);
const only = (html: string, pattern: RegExp): string => {
  const found = [...html.matchAll(pattern)];
  expect(found).toHaveLength(1);
  return found[0]?.[1] ?? '';
};

describe('the pages for a parent', () => {
  test('each has its own title, description, heading and address', () => {
    expect(all).toHaveLength(TOPICS.length + 1);
    for (const pattern of [
      /<title>(.+?)<\/title>/g,
      /<meta name="description" content="(.+?)">/g,
      /<h1[^>]*>(.+?)<\/h1>/g,
    ]) {
      expect(new Set(all.map(([, html]) => only(html, pattern))).size).toBe(all.length);
    }
    for (const [fileName, html] of all) {
      const url = `${ORIGIN}/${fileName.replace('index.html', '')}`;
      expect(only(html, /<link rel="canonical" href="(.+?)">/g)).toBe(url);
      expect(html).not.toContain('<script');
    }
  });

  test('a search result shows the whole title and description', () => {
    for (const { title, description } of [LIST, ...TOPICS]) {
      expect(`${title} | Lallipall`.length).toBeLessThanOrEqual(60);
      expect(description.length).toBeLessThanOrEqual(160);
    }
  });

  test('every link to a game leads to one, in Estonian and with a class the app knows', () => {
    for (const [, html] of all) {
      for (const [, slug = '', search = ''] of html.matchAll(/href="\/games\/([\w-]+)([^"]*)"/g)) {
        expect(GAME_CONFIG).toHaveProperty(slugToGameId(slug));
        const asked = new URLSearchParams(search.replace('&#38;', '&'));
        expect(asked.get('lang')).toBe('et');
        if (asked.has('klass')) expect(classStage(asked.get('klass'))).toBeDefined();
      }
    }
  });

  test('a class still starts where its line was written for, and every page has its picture', () => {
    for (const { slug, gameId, classes } of TOPICS) {
      for (const { klass, gameId: id = gameId, level } of classes) {
        expect(startLevel(id, classStage(klass)), `${slug}, ${klass}`).toBe(level);
      }
      expect(existsSync(`public/pages/${slug}.jpg`), slug).toBe(true);
    }
  });

  test('a subject has the name the parent picks it by in the app', () => {
    const named = {
      silbid: 'language.syllabification',
      kell: 'math.time_reading',
      mootuhikud: 'math.unit_conversions',
      tekstulesanded: 'math.mixed_problem_solving',
      metsaloomad: 'nature.forest_animals',
    };
    for (const [slug, skillId] of Object.entries(named)) {
      const heading = TOPICS.find((topic) => topic.slug === slug)?.heading;
      expect(heading, slug).toBe(skillRegistry.get(skillId)?.name.et);
    }
  });

  test('the list leads to every subject, and the site map names the front page and these', () => {
    const list = pages[`${LIST.slug}/index.html`] ?? '';
    for (const { slug } of TOPICS) expect(list).toContain(`href="/${slug}/"`);
    const map = readFileSync('public/sitemap.xml', 'utf8');
    expect([...map.matchAll(/<loc>(.+?)<\/loc>/g)].map(([, url]) => url)).toEqual([
      `${ORIGIN}/`,
      ...[LIST, ...TOPICS].map(({ slug }) => `${ORIGIN}/${slug}/`),
    ]);
  });
});
