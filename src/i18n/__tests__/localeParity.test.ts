import { describe, expect, it } from 'vitest';
import { en } from '../locales/en';
import { et } from '../locales/et';

/** Every text by its path; a list of texts counts as one, since the languages may say it in as many as they need. */
function textsOf(value: unknown, path = ''): [string, string][] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return [[path, Array.isArray(value) ? value.join(' ') : String(value)]];
  }
  return Object.entries(value).flatMap(([key, child]) =>
    textsOf(child, path ? `${path}.${key}` : key),
  );
}

const placeholders = (text: string) => [...new Set(text.match(/\{\w+\}/g))].sort();

// `en` is cast to `Translations` in `src/i18n/index.ts`, so a key missing in
// English compiles and renders blank. This catches it.
describe('the two languages', () => {
  // The words of each language grow harder in their own steps.
  const { news: _en, ...sharedEn } = en;
  const { news: _et, ...sharedEt } = et;
  const english = new Map(textsOf(sharedEn));
  const estonian = new Map(textsOf(sharedEt));

  it('have the same keys', () => {
    expect([...english.keys()].sort()).toEqual([...estonian.keys()].sort());
  });

  it('fill in the same things', () => {
    for (const [path, text] of estonian) {
      // "Veerand kaheksa" names the hour to come, "quarter past seven" the one that was.
      if (/time_match\.(quarter|half)/.test(path)) continue;
      expect(placeholders(english.get(path) ?? ''), path).toEqual(placeholders(text));
    }
  });
});
