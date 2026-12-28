import { describe, expect, it } from 'vitest';
import { contentPackRegistry } from '../../curriculum/registry';
import { GAME_CONFIG } from '../data';
import { gameRegistry } from '../registry';
import '../registrations';

const SIGN_OF = { add: '+', sub: '−', mul: '×', div: '÷' };

interface Item {
  op?: string;
  kind?: string;
  within?: number;
  upTo?: number;
}

/** The sign and range of what a pack drills. The ships' tables name no sum, and are learnt by multiplying. */
const drilled = ({ op, kind, within, upTo = within }: Item): string[] => {
  if (upTo === undefined) return [];
  if (op) return [`${SIGN_OF[op.slice(0, 3) as keyof typeof SIGN_OF]}${upTo}`];
  return kind === 'tables' ? [`×${upTo}`] : [];
};

describe('drills', () => {
  it.each(Object.values(GAME_CONFIG).flatMap(({ id, drills }) => (drills ? [{ id, drills }] : [])))(
    'says of $id what its content pack holds',
    ({ id, drills }) => {
      const packId = gameRegistry.get(id)?.contentPackId;
      const items = contentPackRegistry.get(packId ?? '')?.items ?? [];
      expect([...new Set((items as readonly Item[]).flatMap(drilled))]).toEqual([
        `${drills.sign}${drills.to}`,
      ]);
    },
  );
});
