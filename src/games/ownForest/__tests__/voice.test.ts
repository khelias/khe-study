import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createRng } from '../../../engine/rng';
import { aboutIn } from '../cast';
import { VOICED, voiceMs, voiceUrl } from '../../../components/animals/voices';
import { CALLS, callsIn, hasVoice } from '../calls';
import { dealListening, facesAt, hiddenAt } from '../calling';
import { ANIMAL_ITEMS } from '../../../curriculum/packs/nature/forest';
import { FOREST_ANIMALS, YEAR } from '../../../engine/ownForest';
import { canPlay, winnable } from '../needs';
import { nothingMet } from '../../../engine/rested';

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const LEVELS = [1, 2, 3, 4, 5, 6];
const STEPS = YEAR.map((_, i) => i);
const callersIn = (step: number) =>
  aboutIn(YEAR[step]!.month, YEAR[step]!.dark)
    .map(({ id }) => id)
    .filter((id) => callsIn(id, YEAR[step]!.month));

describe('the voices', () => {
  it('go out with the author and licence of each recording', () => {
    const text = readFileSync('public/licenses/animal-voices.txt', 'utf8');
    for (const id of VOICED)
      expect(text, id).toMatch(
        new RegExp(`^${id}\\n  \\S.*\\n  (public domain|CC.*https.*)\\n  https:`, 'm'),
      );
  });

  it('have a recording, a word and a source each, and can be won', () => {
    for (const id of FOREST_ANIMALS) {
      const { call } = ANIMAL_ITEMS[id];
      expect(call !== undefined, id).toBe(hasVoice(id));
      if (!call) continue;
      expect(voiceUrl(id), id).toBeTruthy();
      expect(voiceMs(id)).toBeGreaterThan(1000);
      expect(voiceMs(id)).toBeLessThan(6000);
      expect(call.does.et).toMatch(/^[a-zõäöüšž]+b$/);
      expect(winnable(id), id).toContain('voice');
    }
    expect(hasVoice('snail')).toBe(false);
    expect(winnable('snail')).not.toContain('voice');
  });

  it('are enough in every season, by day and in the dark', () => {
    for (const step of STEPS) expect(callersIn(step).length, `${step}`).toBeGreaterThan(5);
  });

  it('call one by one from among others, and the one who asks hides with those just heard', () => {
    for (const seed of SEEDS.slice(0, 10))
      for (const level of LEVELS)
        for (const step of STEPS)
          for (const id of callersIn(step)) {
            expect(canPlay('voice', id, step)).toBe(true);
            const { unseen, hidden } = dealListening(
              id,
              level,
              step,
              nothingMet(),
              createRng(seed),
            );
            const [a, b] = unseen.map(({ caller }) => caller);
            expect(new Set([a, b, id]).size).toBe(3);
            for (const { caller, faces } of unseen) {
              expect(faces).toContain(caller);
              expect(faces).not.toContain(id);
              expect(new Set(faces).size).toBe(facesAt(level));
            }
            const who = hidden.map((one) => one.id);
            expect(who).toEqual(expect.arrayContaining([a, b, id]));
            expect(new Set(who).size).toBe(hiddenAt(level));
            expect(new Set(hidden.map(({ by }) => by)).size).toBe(hidden.length);
          }
  });

  it('begin with calls that differ, and grow alike', () => {
    const alike = (level: number) => {
      let same = 0;
      for (const seed of SEEDS)
        for (const { caller, faces } of dealListening(
          'fox',
          level,
          0,
          nothingMet(),
          createRng(seed),
        ).unseen)
          same += faces.filter((one) => CALLS[one]!.like === CALLS[caller]!.like).length - 1;
      return same;
    };
    expect(alike(1)).toBe(0);
    expect(alike(4)).toBeGreaterThan(SEEDS.length);
  });
});
