import { beforeEach, describe, expect, it } from 'vitest';
import '../registrations';
import { stageAt } from '../../curriculum/levelLadder';
import { createRng } from '../../engine/rng';
import { setLocale } from '../../i18n';
import { generateUnitConversion } from '../unitConversion/generator';
import { generateMemoryMath } from '../magpieMemory/generator';
import { generateSyllableBuilder } from '../syllableBuilder/generator';
import { generateRoboPath } from '../roboPath/generator';
import { generateBattleLearn } from '../battlelearn/generator';
import { generatePattern } from '../pattern/generator';

describe('the stages of a level', () => {
  beforeEach(() => setLocale('et'));

  it('is the last one reached, and none below the first', () => {
    const stages = [{ fromLevel: 3 }, { fromLevel: 5 }];
    expect([2, 3, 4, 5, 40].map((level) => stageAt(stages, level)?.fromLevel)).toEqual([
      undefined,
      3,
      3,
      5,
      5,
    ]);
  });

  it('serves a stored level past the last authored stage without throwing', () => {
    for (const generate of [
      generateUnitConversion,
      generateMemoryMath,
      generateSyllableBuilder,
      generateRoboPath,
      generateBattleLearn,
      generatePattern,
    ]) {
      expect(() => generate(40, createRng(9))).not.toThrow();
    }
  });
});
