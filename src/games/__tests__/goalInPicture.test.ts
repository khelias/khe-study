import { describe, expect, it } from 'vitest';
import { createRng } from '../../engine/rng';
import { STAGE } from '../../learner';
import { generateSentenceLogic } from '../sentenceLogic/generator';
import { generateTimeMatch } from '../timeMatch/generator';

const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);

describe('the goal in the picture', () => {
  it('goes over from the picture to the words in Peitus, but not for who does not read', () => {
    const tells = (stage?: 0 | 2) =>
      LEVELS.map((level) => generateSentenceLogic(level, createRng(level), { stage }).tells);
    const reads = LEVELS.map((level) => (level < 3 ? 'picture' : level < 5 ? 'both' : 'words'));
    expect(tells(STAGE.grade1)).toEqual(reads);
    expect(tells(STAGE.kindergarten)).toEqual(LEVELS.map((l) => (l < 3 ? 'picture' : 'both')));
  });

  it('shows the time on a small clock through the first four levels of Päev kellaga', () => {
    expect(LEVELS.filter((level) => generateTimeMatch(level, createRng(level)).showsGoal)).toEqual([
      1, 2, 3, 4,
    ]);
  });
});
