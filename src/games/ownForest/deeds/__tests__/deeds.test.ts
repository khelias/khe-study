import { describe, expect, it } from 'vitest';
import { createRng } from '../../../../engine/rng';
import { acornsAt, layWood, SPOTS } from '../acorns';
import { aboutIn, CAST } from '../cast';
import { BITES, flow, gnaw, isHeld, markOf, plug, startDam, type Dam } from '../dam';
import { dealNight, HIDES, soughtAt } from '../night';

const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
const LEVELS = [1, 2, 3, 4, 5, 6];

describe('the cast', () => {
  it('is forty different animals, each with a fact and a page that says it', () => {
    expect(new Set(CAST.map(({ id }) => id)).size).toBe(40);
    expect(new Set(CAST.map(({ fact }) => fact)).size).toBe(40);
    for (const { source } of CAST) expect(source).toMatch(/^https:\/\//);
  });

  it('has enough about in every month, by day and by night', () => {
    for (let month = 1; month <= 12; month += 1) {
      expect(aboutIn(month, true).length).toBeGreaterThanOrEqual(12);
      expect(aboutIn(month, false).length).toBeGreaterThanOrEqual(12);
    }
  });
});

describe('the night', () => {
  it('hides as many as the level asks, each in a place of its kind and none twice', () => {
    for (const seed of SEEDS)
      for (const level of LEVELS) {
        const night = dealNight(level, 12, [], createRng(seed));
        expect(night).toHaveLength(soughtAt(level));
        const places = night.flatMap(({ at, runs }) => (runs === undefined ? [at] : [at, runs]));
        expect(new Set(places).size).toBe(places.length);
        for (const { who, at } of night) expect(HIDES[at]!.haunt).toBe(who.haunt);
        expect(night.some(({ runs }) => runs !== undefined) && level < 2).toBe(false);
      }
  });

  it('brings others the next time', () => {
    for (const seed of SEEDS) {
      const rng = createRng(seed);
      const first = dealNight(4, 12, [], rng).map(({ who }) => who.id);
      const second = dealNight(4, 12, first, rng).map(({ who }) => who.id);
      const third = dealNight(4, 12, [...first, ...second], rng).map(({ who }) => who.id);
      expect(second.filter((id) => first.includes(id)).length).toBeLessThanOrEqual(2);
      expect(third.filter((id) => second.includes(id)).length).toBeLessThanOrEqual(3);
    }
  });
});

describe('the dam', () => {
  /** One who does one thing every `pace` seconds: stops the worst leak, or gets what that takes. */
  const play = (level: number, seed: number, pace: number): number => {
    const rng = createRng(seed);
    let dam: Dam = startDam(level, rng);
    for (let t = 0; t < 1200; t += 0.25) {
      dam = flow(dam, 0.25, level, rng);
      if (isHeld(dam)) return t;
      if (t % pace !== 0) continue;
      const worst = [...dam.leaks].sort((a, b) => b.size - a.size)[0];
      if (!worst) continue;
      if (worst.size === 1) dam = plug(dam, worst.id, 'mud').dam;
      else dam = dam.logs > 0 ? plug(dam, worst.id, 'log').dam : gnaw(dam);
    }
    return Infinity;
  };

  it('can always be finished, also by a slow child', () => {
    const slow = SEEDS.map((seed) => play(1, seed, 3.5));
    expect(Math.max(...slow)).toBeLessThan(300);
    for (const level of LEVELS)
      expect(Math.max(...SEEDS.map((seed) => play(level, seed, 1.5)))).toBeLessThan(300);
  });

  it('keeps what is past a mark when nobody does anything', () => {
    const rng = createRng(3);
    let dam: Dam = { ...startDam(3, rng), water: 40 };
    for (let i = 0; i < 400; i += 1) dam = flow(dam, 0.25, 3, rng);
    expect(dam.water).toBeGreaterThanOrEqual(33);
    expect(markOf(dam.water)).toBe(1);
  });

  it('holds a trickle with mud and more only with a log, which takes bites at a tree', () => {
    const dam: Dam = {
      ...startDam(1, createRng(1)),
      logs: 0,
      leaks: [{ id: 5, at: 2, size: 3, grows: 9 }],
    };
    expect(plug(dam, 5, 'mud').holds).toBe(false);
    expect(plug(dam, 5, 'log').holds).toBe(false);
    const fed = Array.from({ length: BITES }).reduce<Dam>((one) => gnaw(one), dam);
    expect(fed.logs).toBe(1);
    const trickle = plug(fed, 5, 'log').dam;
    expect(trickle.leaks[0]!.size).toBe(1);
    expect(plug(trickle, 5, 'mud').dam.leaks).toHaveLength(0);
  });
});

describe('the acorns', () => {
  it('has places apart from each other and from the things, and more than there are acorns', () => {
    for (const seed of SEEDS) {
      const { things, spots } = layWood(createRng(seed));
      expect(spots).toHaveLength(SPOTS);
      expect(things).toHaveLength(5);
      const all = [...spots, ...things.map(({ at }) => at)];
      for (const [i, a] of all.entries())
        for (const b of all.slice(i + 1))
          expect(Math.hypot((a[0] - b[0]) * 5, (a[1] - b[1]) * 4)).toBeGreaterThan(0.6);
    }
    expect(acornsAt(9)).toBeLessThan(SPOTS);
  });

  it('lays another forest each time', () => {
    const rng = createRng(1);
    const goes = [1, 2, 3].map(() =>
      JSON.stringify(
        layWood(rng).things.map(({ thing, at }) => [
          thing,
          Math.floor(at[0] * 5),
          Math.floor(at[1] * 4),
        ]),
      ),
    );
    expect(new Set(goes).size).toBe(3);
  });
});
