import { describe, expect, it } from 'vitest';
import { hasThing } from '../../components/pictures/things';
import { GAME_CONFIG, MECHANICS } from '../data';
import { menuObject } from '../menuObject';

describe('menu objects', () => {
  it('are drawn for every game and mechanic card, a variant through its mechanic', () => {
    for (const id of [...Object.keys(GAME_CONFIG), ...Object.keys(MECHANICS)]) {
      expect(hasThing(menuObject(id)), id).toBe(true);
    }
    expect(menuObject('addition_snake')).toBe('math-snake');
  });
});
