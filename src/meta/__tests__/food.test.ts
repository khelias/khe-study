import { describe, expect, it } from 'vitest';
import { createRng } from '../../engine/rng';
import { runs } from '../../games/ownForest/foods';
import { CAMP_ANIMALS, createCamps } from '../camps';
import {
  answerOf,
  askerOf,
  bringFood,
  dinersIn,
  eatenBy,
  eatUp,
  lyingFor,
  MOST_FOOD,
  normalizeFood,
  type Diner,
} from '../food';
import { GUESTS, NO_GUESTS } from '../guests';

const EVERYONE: readonly Diner[] = ['squirrel', ...CAMP_ANIMALS, ...GUESTS];

describe('food for the camp', () => {
  it('everyone who lives there eats something, and nobody eats another animal of the camp', () => {
    for (const who of ['squirrel', ...CAMP_ANIMALS] as const)
      expect(eatenBy(who).length, who).toBeGreaterThan(0);
    for (const who of EVERYONE) expect(eatenBy(who).some(runs), who).toBe(false);
  });

  it('nothing is both eaten and surely left alone', () => {
    for (const who of EVERYONE)
      for (const food of eatenBy(who)) expect(answerOf(who, food), `${who} ${food}`).toBe('eats');
    expect(answerOf('hare', 'worm')).toBe('never');
    // Of a rooster nothing is written, so nothing is said.
    expect(answerOf('rooster', 'worm')).toBe('later');
  });

  it('a new camp has the squirrel alone, and it eats all that is brought', () => {
    const diners = dinersIn(createCamps(), NO_GUESTS, 'summer');
    expect(diners).toEqual(['squirrel']);
    const food = bringFood([], diners, createRng(1));
    expect(food).toHaveLength(MOST_FOOD);
    expect(lyingFor(food, diners)).toEqual(food);
  });

  it('three different things for three different animals, and what lies there stays', () => {
    const diners: readonly Diner[] = ['squirrel', ...CAMP_ANIMALS];
    for (let seed = 1; seed <= 200; seed++) {
      const food = bringFood([], diners, createRng(seed));
      expect(new Set(food).size).toBe(MOST_FOOD);
      const left = eatUp(food, food[1]!);
      expect(left).toEqual([food[0], food[2]]);
      const again = bringFood(left, diners, createRng(seed + 1));
      expect(again.slice(0, 2)).toEqual(left);
      expect(again).toHaveLength(MOST_FOOD);
    }
  });

  it('what nobody there eats makes room, and what is stored wrong is dropped', () => {
    expect(bringFood(['worm'], ['squirrel'], createRng(3))).not.toContain('worm');
    expect(normalizeFood(['nut', 'nut', 'mouse', 7, 'cake', 'worm'])).toEqual(['nut', 'worm']);
    expect(normalizeFood('nut')).toEqual([]);
  });

  it('one at a time asks for what there is, and all of it finds an eater, in a camp of one too', () => {
    for (const diners of [['squirrel'], ['squirrel', 'bear', 'hare'], EVERYONE] as const) {
      for (let seed = 1; seed < 40; seed++) {
        let food = bringFood([], diners, createRng(seed));
        const fed: Diner[] = [];
        while (food.length > 0) {
          const ask = askerOf(food, diners, fed)!;
          expect(answerOf(ask.who, ask.food)).toBe('eats');
          food = eatUp(food, ask.food);
          fed.push(ask.who);
        }
        expect(fed).toHaveLength(MOST_FOOD);
      }
    }
    expect(askerOf([], EVERYONE)).toBeNull();
    expect(askerOf(['worm'], ['squirrel'])).toBeNull();
  });

  it('who has eaten waits for the others, and who has least to choose from goes first', () => {
    // The bear eats both, and the hare only grass.
    expect(askerOf(['berries', 'grass'], ['bear', 'hare'])).toEqual({ who: 'hare', food: 'grass' });
    expect(askerOf(['berries', 'grass'], ['bear', 'hare'], ['hare'])).toEqual({
      who: 'bear',
      food: 'berries',
    });
    expect(askerOf(['berries'], ['bear'], ['bear'])).toEqual({ who: 'bear', food: 'berries' });
  });
});
