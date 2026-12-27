import { beforeEach, expect, test } from 'vitest';
import { createLearnerProfileFromLegacyProgress } from '../index';
import { classStage, stageFromAddress } from '../classParam';
import { STAGE } from '../schoolStage';

const learner = (id: string) =>
  createLearnerProfileFromLegacyProgress({
    id,
    displayName: id,
    legacyProfileId: '__active__',
    levelsByProfile: { __active__: {} },
    locale: 'et',
    now: 0,
  });

beforeEach(() => sessionStorage.clear());

test('a class in the address is one of ours or none', () => {
  expect(classStage('1')).toBe(STAGE.grade1);
  expect(classStage('lasteaed')).toBe(STAGE.kindergarten);
  expect([null, '', '4', 'toString'].map(classStage)).toEqual(Array(4).fill(undefined));
});

test('a stage somebody has said stays, and one from an address gives way to the next', () => {
  const said = { ...learner('a'), schoolStage: STAGE.grade1 };
  expect(stageFromAddress('3', said)).toBeUndefined();

  const fresh = learner('b');
  expect(stageFromAddress(null, fresh)).toBeUndefined();
  expect(stageFromAddress('lasteaed', fresh)).toBe(STAGE.kindergarten);
  expect(stageFromAddress('3', { ...fresh, schoolStage: STAGE.kindergarten })).toBe(STAGE.grade3);
  expect(stageFromAddress('3', said)).toBeUndefined();
});
