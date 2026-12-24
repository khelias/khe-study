import { describe, expect, it } from 'vitest';
import '../../games/registrations';
import { gameRegistry } from '../../games/registry';
import { leadSnake } from '../../test/snakePlayer';
import type { MathSnakeProblem } from '../../types/game';
import { createRng } from '../rng';
import {
  burst,
  beadsOf,
  dangersAt,
  decoysOf,
  freshMeadow,
  MOST_BEADS,
  RADIUS,
  refit,
  START_BEADS,
  step,
  takeDecoy,
  type Aim,
  type Happening,
  type Meadow,
} from '../snakeMeadow';

const PHONE = { width: 390, height: 600 };
const TABLET = { width: 700, height: 400 };
const DT = 1 / 30;

const deal = (level: number, seed = 1, id = 'addition_snake') =>
  gameRegistry.get(id)!.generator(level, createRng(seed)) as MathSnakeProblem;

/** Leads the snake through the round, or gives up after `most` seconds. */
function playOut(problem: MathSnakeProblem, field: typeof PHONE, most = 400) {
  const rng = createRng(problem.seed);
  const world = freshMeadow(problem, { ...field }, rng);
  const happened: Happening[] = [];
  let seconds = 0;
  let aim: Aim = null;
  for (let frame = 0; seconds < most && !world.over; frame++, seconds += DT) {
    if (frame % 4 === 0) aim = leadSnake(world, problem);
    happened.push(...step(world, problem, DT, aim, rng));
  }
  return { world, happened, seconds };
}
const count = (happened: Happening[], what: Happening['what']) =>
  happened.filter((one) => one.what === what).length;

/** A meadow with nothing on it but the snake. */
const bare = (level = 1): [Meadow, MathSnakeProblem] => {
  const problem = deal(level);
  const world = freshMeadow(problem, { ...PHONE }, createRng(1));
  Object.assign(world, { apples: [], berries: [], stones: [], burrows: [], hedgehogs: [] });
  return [world, problem];
};
const go = (world: Meadow, problem: MathSnakeProblem, seconds: number, aim: Aim) => {
  const happened: Happening[] = [];
  for (let t = 0; t < seconds; t += DT) {
    happened.push(...step(world, problem, DT, aim, createRng(1)));
  }
  return happened;
};

describe("Numbrimadu's meadow", () => {
  it('asks for three berries before the first big apple and for two before the others', () => {
    const problem = deal(1);
    const rng = createRng(problem.seed);
    const world = freshMeadow(problem, { ...PHONE }, rng);
    const asked = new Map<number, number>();
    for (let frame = 0, aim: Aim = null; frame < 400 / DT && !world.over; frame++) {
      if (!asked.has(world.task)) {
        asked.set(world.task, world.hungry);
        expect([world.big, world.apples]).toEqual([null, []]);
      }
      if (frame % 4 === 0) aim = leadSnake(world, problem);
      step(world, problem, DT, aim, rng);
    }
    expect([...asked.values()]).toEqual([3, 2, 2, 2, 2, 2]);
  });

  it('is played to its end at every level by whoever knows the answers, on a phone and a tablet', () => {
    const slow: string[] = [];
    let wrong = 0;
    for (let level = 1; level <= 20; level++) {
      for (let seed = 1; seed <= 3; seed++) {
        const problem = deal(level, seed, seed % 2 ? 'addition_snake' : 'multiplication_big_snake');
        const { world, happened, seconds } = playOut(problem, seed % 3 ? PHONE : TABLET);
        if (!world.over) slow.push(`${level}/${seed}: ${Math.round(seconds)} s at ${world.task}`);
        wrong += count(happened, 'wrong');
        expect(count(happened, 'done')).toBe(world.over ? problem.tasks.length : world.task);
      }
    }
    expect(slow).toEqual([]);
    // It does not mean to; a crowded meadow has it run into one now and then, less than once a round.
    expect(wrong).toBeLessThan(45);
  }, 30_000);

  it('lays every apple apart from the others, the stones and the burrows, off the head', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const problem = deal(20, seed);
      const world = freshMeadow(problem, { ...PHONE }, createRng(seed));
      burst(world, problem.tasks[0]!, createRng(seed));
      const things = [
        ...world.apples.map((one) => ({ ...one, size: RADIUS.apple })),
        ...world.stones.map((one) => ({ ...one, size: RADIUS.stone })),
        ...world.burrows.flat().map((one) => ({ ...one, size: RADIUS.burrow })),
      ];
      for (const apple of world.apples) {
        expect(Math.hypot(apple.x - world.head.x, apple.y - world.head.y)).toBeGreaterThan(70);
        for (const other of things) {
          if (other.x === apple.x && other.y === apple.y) continue;
          const off = Math.hypot(apple.x - other.x, apple.y - other.y);
          expect(off).toBeGreaterThan((RADIUS.apple + other.size) * 0.8);
        }
      }
    }
  });

  it('stays inside its edges and goes along them, wherever it is led', () => {
    const [world, problem] = bare();
    for (const way of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 0.8, 2.5]) {
      let still = 0;
      for (let t = 0; t < 6; t += DT) {
        const before = { ...world.head };
        step(world, problem, DT, { way }, createRng(1));
        const { x, y } = world.head;
        expect(x >= 18 && x <= PHONE.width - 18 && y >= 18 && y <= PHONE.height - 18).toBe(true);
        still = Math.hypot(x - before.x, y - before.y) < 0.5 ? still + DT : 0;
        expect(still).toBeLessThan(0.6);
      }
    }
  });

  it('goes where the finger is', () => {
    const [world, problem] = bare();
    const to = { x: 70, y: 120 };
    let least = Infinity;
    for (let t = 0; t < 8; t += DT) {
      step(world, problem, DT, { to }, createRng(1));
      least = Math.min(least, Math.hypot(world.head.x - to.x, world.head.y - to.y));
    }
    expect(least).toBeLessThan(20);
  });

  it('draws its body behind it as one even line, and may crawl over it', () => {
    const [world, problem] = bare();
    world.grown = world.beads = 40;
    go(world, problem, 9, { to: { x: 200, y: 300 } });
    const beads = beadsOf(world);
    expect(beads).toHaveLength(40);
    for (let i = 1; i < 40; i++) {
      const [a, b] = [beads[i - 1]!, beads[i]!];
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(13.5);
    }
  });

  it('grows by what it eats and never past its most', () => {
    const [world, problem] = bare();
    world.berries = [{ id: 1, x: world.head.x, y: world.head.y - 60 }];
    expect(go(world, problem, 2, null)).toContainEqual({ what: 'berry' });
    expect(world.grown).toBe(START_BEADS + 1);
    for (let level = 1; level <= 20; level += 6) {
      expect(playOut(deal(level, 2), PHONE).world.longest).toBeLessThanOrEqual(MOST_BEADS);
    }
  });

  it('goes under at one burrow and comes up at the other, its body after it', () => {
    const [world, problem] = bare();
    const [from, to] = [
      { x: world.head.x, y: world.head.y - 90 },
      { x: 80, y: 80 },
    ];
    world.burrows = [[from, to]];
    const happened = go(world, problem, 1.1, null);
    expect(count(happened, 'burrow')).toBe(1);
    expect(Math.hypot(world.head.x - to.x, world.head.y - to.y)).toBeLessThan(60);
    const beads = beadsOf(world).filter((one) => one !== null);
    // Each ball is at one end or at the other, none on its way across.
    for (const { x, y } of beads) {
      const near = Math.min(Math.hypot(x - to.x, y - to.y), Math.hypot(x - from.x, y - from.y));
      expect(near).toBeLessThan(130);
    }
  });

  it('is dizzy for a moment when a hedgehog pricks it, and leaves a bit of its tail as berries', () => {
    const [world, problem] = bare(5);
    world.grown = world.beads = START_BEADS + 6;
    world.hedgehogs = [{ id: 9, x: world.head.x, y: world.head.y - 50, way: 1, away: 0 }];
    expect(count(go(world, problem, 0.6, null), 'prick')).toBe(1);
    expect(world.grown).toBe(START_BEADS + 3);
    expect(world.berries).toHaveLength(3);
    const { x, y } = world.head;
    go(world, problem, 0.2, null);
    expect(world.head).toEqual({ x, y });
  });

  it('is led round a stone', () => {
    const [world, problem] = bare(6);
    const stone = { x: world.head.x + 3, y: world.head.y - 90 };
    world.stones = [stone];
    const to = { x: stone.x, y: stone.y - 120 };
    let least = Infinity;
    for (let t = 0; t < 6; t += DT) {
      step(world, problem, DT, { to }, createRng(1));
      least = Math.min(least, Math.hypot(world.head.x - to.x, world.head.y - to.y));
      expect(Math.hypot(world.head.x - stone.x, world.head.y - stone.y)).toBeGreaterThan(44);
    }
    expect(least).toBeLessThan(20);
  });

  it('has the magpie move an apple, which stays the same apple', () => {
    const problem = deal(9, 4);
    const rng = createRng(3);
    const world = freshMeadow(problem, { ...PHONE }, rng);
    Object.assign(world, { hedgehogs: [], stones: [], burrows: [] });
    burst(world, problem.tasks[0]!, rng);
    const values = () => world.apples.map(({ value }) => value).sort((a, b) => a - b);
    const before = values();
    // Far from every apple, so that it eats none meanwhile.
    world.stun = 100;
    const happened: Happening[] = [];
    for (let t = 0; t < 14; t += DT) happened.push(...step(world, problem, DT, null, rng));
    expect([count(happened, 'magpie'), count(happened, 'drop')]).toEqual([1, 1]);
    expect(values()).toEqual(before);
  });

  it('lays back a number eaten too early, and takes away one that is never needed', () => {
    const problem = deal(4, 2);
    const task = problem.tasks.findIndex(({ kind }) => kind === 'row');
    const row = problem.tasks[task]!;
    if (row.kind !== 'row') throw new Error('no row');
    const world = freshMeadow(problem, { ...PHONE }, createRng(1));
    const feed = (value: number) => {
      world.apples = [
        { id: 50, value, age: 1, x: world.head.x, y: world.head.y - 20 },
        ...row.order
          .filter((n) => n !== value)
          .map((n, i) => ({ id: 60 + i, value: n, age: 0, x: 40, y: 40 })),
      ];
      return step(world, problem, DT, null, createRng(2));
    };
    Object.assign(world, { task, eaten: [], hedgehogs: [], berries: [], nextVisit: 99 });
    expect(feed(row.order[1]!)).toMatchObject([{ what: 'wrong' }]);
    expect(world.apples.map(({ value }) => value)).toContain(row.order[1]);
    expect(feed(row.order[0]!)).toMatchObject([{ what: 'bite' }]);
    expect(world.eaten).toEqual([row.order[0]]);
    expect(world.missed).toBe(true);
  });

  it('has the hint take only apples no answer needs', () => {
    const problem = deal(8, 3);
    const world = freshMeadow(problem, { ...PHONE }, createRng(1));
    const task = problem.tasks[0]!;
    burst(world, task, createRng(1));
    const all = world.apples.length;
    const needless = decoysOf(world, task).length;
    for (let i = 0; i < needless; i++) expect(takeDecoy(world, task)).not.toBeNull();
    expect(takeDecoy(world, task)).toBeNull();
    expect(world.apples).toHaveLength(all - needless);
    if (task.kind === 'answer') expect(world.apples.map((a) => a.value)).toEqual([task.answer]);
  });

  it('keeps everything on the meadow when the screen turns', () => {
    const problem = deal(19, 5);
    const world = freshMeadow(problem, { ...PHONE }, createRng(1));
    refit(world, { ...TABLET });
    const { apples, stones, berries, burrows, head } = world;
    for (const { x, y } of [...apples, ...stones, ...berries, ...burrows.flat(), head]) {
      expect(x > 0 && x < TABLET.width && y > 0 && y < TABLET.height).toBe(true);
    }
  });

  it('brings a new danger at 5, 6, 7 and 9, and more at 11 and 19', () => {
    const kinds = (level: number) => Object.values(dangersAt(level)).filter((n) => n > 0).length;
    expect([4, 5, 6, 7, 8, 9].map(kinds)).toEqual([0, 1, 2, 3, 3, 4]);
    expect(dangersAt(11).hedgehogs).toBeGreaterThan(dangersAt(10).hedgehogs);
    expect(dangersAt(19).magpie).toBeLessThan(dangersAt(18).magpie);
  });
});

describe('a point beside the head', () => {
  it('is reached at any level, however close', () => {
    for (const level of [1, 9, 20]) {
      const problem = deal(level, 4);
      for (const aside of [18, 24, 28, 40]) {
        const world = freshMeadow(problem, { width: 390, height: 600 }, createRng(4));
        Object.assign(world, { apples: [], stones: [], burrows: [], hedgehogs: [], berries: [] });
        const to = {
          x: world.head.x - Math.sin(world.angle) * aside,
          y: world.head.y + Math.cos(world.angle) * aside,
        };
        let least = Infinity;
        for (let i = 0; i < 240; i++) {
          step(world, problem, 1 / 60, { to }, createRng(1));
          least = Math.min(least, Math.hypot(world.head.x - to.x, world.head.y - to.y));
        }
        expect(least, `${level} ${aside}`).toBeLessThan(14);
      }
    }
  });
});

it('asks for no number beyond what the snake is named for', () => {
  for (const id of ['subtraction_snake', 'addition_snake']) {
    for (let level = 1; level <= 20; level++) {
      for (let seed = 1; seed <= 30; seed++) {
        for (const task of deal(level, seed, id).tasks) {
          if (task.kind === 'answer') expect(task.answer, task.equation).toBeLessThanOrEqual(20);
        }
      }
    }
  }
});
