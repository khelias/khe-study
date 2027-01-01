import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_CONFIG, getMechanicIdForGame } from '../data';

const FOLDER = 'docs/games';
const HEADINGS = [
  'Idea',
  'The move',
  'Keep',
  'Ladder',
  'Measured against',
  'Seen',
  'Tried',
  'Next',
];
const read = (file: string) => readFileSync(`${FOLDER}/${file}`, 'utf8');
const games = [...new Set(Object.keys(GAME_CONFIG).map(getMechanicIdForGame))].sort();

describe('the page of every game', () => {
  it('is there for each game, and for no game that is gone', () => {
    const pages = readdirSync(FOLDER)
      // only the pages: a folder a tool leaves here, such as the sandbox's .claude, is none
      .filter((file) => file.endsWith('.md') && file !== 'README.md')
      .map((file) => file.replace(/\.md$/, ''));
    expect(pages.sort()).toEqual(games);
  });

  it.each(games)('of %s has its parts in order, and one to three next steps', (game) => {
    expect(existsSync(`${FOLDER}/${game}.md`)).toBe(true);
    const page = read(`${game}.md`);
    expect(page.split('\n')[0]).toContain(`(\`${game}\`)`);
    expect([...page.matchAll(/^## (.+)$/gm)].map(([, heading]) => heading)).toEqual(HEADINGS);
    const steps = page.split('## Next\n')[1]!.match(/^\d\. .+$/gm) ?? [];
    expect(steps.length).toBeGreaterThan(0);
    expect(steps.length).toBeLessThanOrEqual(3);
    for (const step of steps) expect(step).toMatch(/Why: .+ Worked, if /);
  });

  it('has a line in the list of games', () => {
    const linked = [...read('README.md').matchAll(/^\| \[[^\]]+\]\((\w+)\.md\)/gm)];
    expect(linked.map(([, game]) => game).sort()).toEqual(games);
  });
});
