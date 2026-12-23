import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../meta/contrast';
import { HEADING_TEXT, SMALL_TEXT, TOKENS } from '../test/tokenValues';

// happy-dom replaces the global URL, which node:fs does not accept, so resolve from the cwd.
const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');

const root = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));

describe('design tokens in src/index.css', () => {
  it.each(Object.entries(TOKENS))('--%s is %s', (name, value) => {
    expect(root).toContain(`--${name}: ${value};`);
  });

  it.each(['paper', 'surface', 'sunken'] as const)('keep text readable on %s', (ground) => {
    expect(contrastRatio(TOKENS[HEADING_TEXT], TOKENS[ground])).toBeGreaterThanOrEqual(7);
    for (const text of SMALL_TEXT) {
      expect(contrastRatio(TOKENS[text], TOKENS[ground]), text).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keep the filled buttons readable', () => {
    expect(contrastRatio(TOKENS.ink, TOKENS.sun)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio('#ffffff', TOKENS.study)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#ffffff', TOKENS.bad)).toBeGreaterThanOrEqual(4.5);
  });
});
