import { describe, expect, it } from 'vitest';
import { createRng } from '../../../engine/rng';
import { gameRegistry } from '../../../games/registry';
import '../../../games/registrations';
import { setLocale } from '../../../i18n';
import type {
  LetterMatchProblem,
  SyllableBuilderProblem,
  WordBuilderProblem,
} from '../../../types/game';
import { BLOCK, BLOCK_WIDTH, layOak, STUMP, type OakTask } from '../layout';
import places from '../art/places.json';

const BAR = 56;
/** The prompt's strip under the bar. */
const PROMPT = 52;
const screens = [
  [320, 568],
  [390, 664],
  [390, 844],
  [667, 375],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1280, 800],
] as const;
const tasks: Record<string, OakTask> = {
  'the longest word': { kind: 'letter', places: 7, loose: 8, climb: 6 },
  'a short word': { kind: 'letter', places: 3, loose: 3, climb: 6 },
  'four syllables': { kind: 'syllable', places: 4, loose: 6, climb: 6 },
  'one letter': { kind: 'letter', places: 1, loose: 4, climb: 8 },
};
const lay = (width: number, height: number, task: OakTask) =>
  layOak({ width, height }, { left: 0, top: BAR, width, height: height - BAR }, task);

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
const apart = (a: Box, b: Box) =>
  a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1;

describe.each(Object.entries(tasks))('layOak with %s', (_, task) => {
  const box = ({ x, y, scale }: { x: number; y: number; scale: number }): Box => ({
    left: x - (BLOCK_WIDTH[task.kind] / 2) * scale,
    right: x + (BLOCK_WIDTH[task.kind] / 2) * scale,
    top: y - BLOCK.up * scale,
    bottom: y + BLOCK.down * scale,
  });

  it.each(screens)('keeps every block on a %i by %i screen and apart', (width, height) => {
    const layout = lay(width, height, task);
    const loose = layout.loose.map(box);
    const laid = layout.places.map(box);
    for (const one of [...loose, ...laid]) {
      expect(one.left).toBeGreaterThanOrEqual(0);
      expect(one.right).toBeLessThanOrEqual(width);
      expect(one.top).toBeGreaterThanOrEqual(BAR + PROMPT);
      expect(one.bottom).toBeLessThanOrEqual(height);
    }
    const all = [...loose, ...laid];
    all.forEach((one, i) =>
      all.slice(i + 1).forEach((other) => expect(apart(one, other)).toBe(true)),
    );
    // A finger's room for the smallest child.
    for (const one of loose) expect(one.right - one.left).toBeGreaterThanOrEqual(44);
  });

  it.each(screens)('leaves what is asked clear on a %i by %i screen', (width, height) => {
    const { stump, trunk, steps, nest, loose } = lay(width, height, task);
    expect(stump.x - STUMP.half * stump.scale).toBeGreaterThanOrEqual(0);
    expect(stump.y - STUMP.height * stump.scale).toBeGreaterThanOrEqual(BAR + PROMPT);
    // The boughs end right of it.
    expect(stump.x + STUMP.half * stump.scale).toBeLessThanOrEqual(trunk.x - 118 * trunk.scale);
    for (const one of loose.map(box)) {
      expect(one.right <= trunk.x - 100 * trunk.scale || one.top >= trunk.y).toBe(true);
    }
    // The squirrel starts at the foot and ends in the nest, always upwards.
    expect(steps).toHaveLength(task.climb + 1);
    steps.slice(1).forEach((step, i) => expect(step.y).toBeLessThan((steps[i]?.y ?? 0) + 0.01));
    expect(nest.y).toBeGreaterThan(BAR + 60);
  });

  it.each(screens)('covers a %i by %i screen with the clearing', (width, height) => {
    const { clearing, trunk, leaves } = lay(width, height, task);
    expect(clearing.left).toBeLessThanOrEqual(0.01);
    expect(clearing.top).toBeLessThanOrEqual(0.01);
    expect(clearing.left + 1700 * clearing.scale).toBeGreaterThanOrEqual(width - 0.01);
    expect(clearing.top + 1400 * clearing.scale).toBeGreaterThanOrEqual(height - 0.01);
    expect(trunk.y + places.trunk[1]! * trunk.scale).toBeLessThanOrEqual(0);
    expect(leaves.x - 850 * leaves.scale).toBeLessThanOrEqual(0);
    expect(leaves.x + 850 * leaves.scale).toBeGreaterThanOrEqual(width);
  });
});

describe.each(['et', 'en'] as const)('in %s', (locale) => {
  it.each(['word_builder', 'syllable_builder', 'letter_match'])(
    'has a log for everything %s gives, and room for its blocks',
    (gameId) => {
      setLocale(locale);
      const kind = gameId === 'syllable_builder' ? 'syllable' : 'letter';
      const { generator } = gameRegistry.get(gameId)!;
      for (let level = 1; level <= 20; level++) {
        for (let seed = 1; seed <= 60; seed++) {
          const problem = generator(level, createRng(seed)) as
            WordBuilderProblem | SyllableBuilderProblem | LetterMatchProblem;
          const parts =
            problem.type === 'letter_match'
              ? problem.parts
              : problem.type === 'syllable_builder'
                ? problem.syllables
                : (problem.parts ?? Array.from(problem.target));
          expect(places, parts.join('-')).toHaveProperty(`log-${kind}-${parts.length}`);
          const given =
            problem.type === 'word_builder' ? (problem.preFilledPositions?.length ?? 0) : 0;
          const blocks =
            problem.type === 'letter_match' ? problem.options.length : problem.shuffled.length;
          // The longest English words have more, smaller on a small phone on its side.
          if (locale === 'et')
            expect(blocks - given, parts.join('-')).toBeLessThanOrEqual(kind === 'letter' ? 8 : 6);
        }
      }
    },
  );
});
