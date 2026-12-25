import { describe, expect, it } from 'vitest';
import { createRng } from '../../../engine/rng';
import { aboutIn, CAST, memoryOf } from '../cast';
import { allFood, comes, dietOf, DIETS, FOODS, FOUND, paceAt, runs, type Out } from '../foods';
import { caughtAt, dealStorm, homesOf, OUTSIDE } from '../homes';
import { YEAR, type ForestAnimal, type Kind } from '../../../engine/ownForest';
import { et } from '../../../i18n/locales/et';
import { canPlay } from '../needs';
import { dealRiddles, RIDDLES_ASKED, STANDS, standAt } from '../riddles';
import { nothingMet, type Rested } from '../../../engine/rested';
import type { RngFunction } from '../../../types/game';
import { dealListening } from '../calling';

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const LEVELS = [1, 2, 3, 4, 5, 6];
const MONTHS = [1, 5, 7, 9];
const STEPS = YEAR.map((_, i) => i);
const here = (step: number) => aboutIn(YEAR[step]!.month, YEAR[step]!.dark).map(({ id }) => id);

describe('food', () => {
  it('is known of all forty, and nothing is both eaten and left', () => {
    expect(Object.keys(DIETS).sort()).toEqual(CAST.map(({ id }) => id).sort());
    for (const { id } of CAST)
      for (const food of DIETS[id].never) expect(allFood(id)).not.toContain(food);
    for (const food of FOODS) {
      expect(et.games.own_forest.foods[food]).toBeTruthy();
      expect(runs(food) || FOUND[food]!.length > 0).toBe(true);
    }
  });

  it('is there for everyone in some season, with enough beside it that is wrong', () => {
    for (const { id } of CAST) {
      const steps = STEPS.filter((step) => here(step).includes(id) && canPlay('hungry', id, step));
      expect(steps.length).toBeGreaterThan(0);
      for (const step of steps)
        expect(dietOf(id, YEAR[step]!.month).never.length, `${id} ${step}`).toBeGreaterThan(1);
    }
  });

  it('always has something right out, and one at a place', () => {
    let gaps = 0;
    for (const seed of SEEDS)
      for (const level of LEVELS)
        for (const month of MONTHS) {
          const diet = dietOf(CAST[(seed * 7 + level) % CAST.length]!.id, month);
          if (diet.eats.length === 0) continue;
          const pace = paceAt(level);
          const rng = createRng(seed * 13 + level);
          let out: Out[] = [];
          for (let t = 0; t < 40_000; t += 250) {
            out = out.filter(({ until }) => until > t);
            if (out.length < pace.out) {
              const next = comes(out, diet, pace, t, t, rng);
              if (next) out.push(next);
            }
            if (!out.some(({ food }) => diet.eats.includes(food))) gaps += 1;
            const places = out.map(({ at }) => ('by' in at ? at.by : at.lane));
            expect(new Set(places).size).toBe(places.length);
          }
        }
    expect(gaps).toBe(0);
  });
});

describe('foods on a low screen', () => {
  it('never lie where two things are too close', () => {
    const close = (a: string, b: string) =>
      a === b ||
      [a, b].sort().join() === 'meadow,mound' ||
      [a, b].sort().join() === 'berries,stones';
    for (const seed of SEEDS) {
      const rng = createRng(seed);
      let out: Out[] = [];
      for (let t = 0; t < 40_000; t += 250) {
        out = out.filter(({ until }) => until > t);
        const next = comes(out, dietOf('hedgehog', 7), paceAt(5), t, t, rng, close);
        if (next && out.length < 5) out.push(next);
        const things = out.flatMap(({ at }) => ('by' in at ? [at.by] : []));
        for (const [i, a] of things.entries())
          for (const b of things.slice(i + 1)) expect(close(a, b)).toBe(false);
      }
    }
  });
});

describe('the storm', () => {
  it('catches the one who asks and others that are about, not all of one home', () => {
    for (const seed of SEEDS)
      for (const step of STEPS)
        for (const level of LEVELS) {
          const all = here(step);
          const id = all[seed % all.length]!;
          const who = dealStorm(id, level, step, nothingMet(), createRng(seed));
          expect(who).toHaveLength(caughtAt(level));
          expect(who.length).toBeLessThanOrEqual(OUTSIDE.length);
          expect(new Set(who).size).toBe(who.length);
          expect(who).toContain(id);
          for (const one of who) expect(all).toContain(one);
          expect(new Set(who.map((one) => homesOf(one)[0])).size).toBeGreaterThan(2);
        }
  });
});

describe('the riddles', () => {
  it('ask for three others who stand there', () => {
    for (const seed of SEEDS)
      for (const step of STEPS)
        for (const level of LEVELS) {
          const all = here(step);
          const id = all[seed % all.length]!;
          const rounds = dealRiddles(id, level, step, nothingMet(), createRng(seed));
          expect(rounds).toHaveLength(RIDDLES_ASKED);
          expect(new Set(rounds.map(({ meant }) => meant)).size).toBe(RIDDLES_ASKED);
          for (const { stand, meant } of rounds) {
            expect(stand).toHaveLength(standAt(level));
            expect(stand.length).toBeLessThanOrEqual(STANDS.length);
            expect(new Set(stand).size).toBe(stand.length);
            expect(stand).toContain(meant);
            expect(stand).not.toContain(id);
          }
        }
  });
});

describe('one help after another', () => {
  /** How many of those asked of in a go had been asked of in the one before it. */
  const again = (
    kind: Kind,
    ask: (
      id: ForestAnimal,
      level: number,
      step: number,
      rested: Rested,
      rng: RngFunction,
    ) => ForestAnimal[],
  ) => {
    let same = 0;
    for (const seed of SEEDS)
      for (const step of STEPS)
        for (const level of LEVELS) {
          const all = here(step).filter((id) => canPlay(kind, id, step));
          const id = all[seed % all.length];
          if (!id) continue;
          const [rested, rng] = [nothingMet(), createRng(seed)];
          const first = ask(id, level, step, rested, rng);
          rested.note(...first.map(memoryOf(kind)));
          same += ask(id, level, step, rested, rng).filter((one) => first.includes(one)).length;
        }
    return same;
  };

  it('asks of others in the riddles and among the voices', () => {
    expect(again('riddle', (...deal) => dealRiddles(...deal).map(({ meant }) => meant))).toBe(0);
    expect(
      again('voice', (...deal) => dealListening(...deal).unseen.map(({ caller }) => caller)),
    ).toBe(0);
  });
});
