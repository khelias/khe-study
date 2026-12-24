/**
 * Content pack: multiplication facts with factors 1–5.
 *
 * Foundation pack for Estonian põhikool 2. klass: the tables of 2 to 5, by
 * 2 to 10, opened one after another (`src/engine/numberLadder.ts`).
 */

import type { ContentPack } from '../../types';
import type { ArithmeticSpec } from './types';
import { MATH_MULTIPLICATION_1_TO_5_SKILL } from '../../skills/math';

const SPECS: readonly ArithmeticSpec[] = [
  { op: 'mul_result', upTo: 5 },
  { op: 'mul_missing', unlockLevel: 3, upTo: 5 },
];

export const MATH_MULTIPLICATION_1_5_PACK: ContentPack<ArithmeticSpec> = {
  id: 'math.multiplication_1_5',
  skillId: MATH_MULTIPLICATION_1_TO_5_SKILL.id,
  locale: 'et',
  version: '1.0.0',
  title: {
    et: 'Korrutustabel 1–5',
    en: 'Multiplication 1–5',
  },
  items: SPECS,
};
