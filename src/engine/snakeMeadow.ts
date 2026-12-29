/**
 * Numbrimadu's meadow: the snake that crawls after a finger, the berries it eats until a big apple with
 * a task ripens, the apples with numbers that one bursts into, and what else is there. Lengths are units, a grown snake being about 36 wide; time is seconds. It changes the
 * world it is given and says what happened. Pure otherwise, and without words.
 */
import type { MathSnakeProblem, RngFunction, SnakeTask } from '../types/game';
import { clamp } from '../utils/clamp';
import { bitesOf, fitsNext, mayNeed } from './mathSnake';

export interface Spot {
  x: number;
  y: number;
}
export interface Field {
  width: number;
  height: number;
}

/** What waits on the meadow besides apples, by level. */
export interface Dangers {
  hedgehogs: number;
  stones: number;
  /** Pairs of burrows: in at one, out at the other. */
  burrows: number;
  /** Seconds between the magpie's visits; 0 when it does not come. */
  magpie: number;
}
export const HEDGEHOG_LEVEL = 5;
export const STONE_LEVEL = 6;
export const BURROW_LEVEL = 7;
export const MAGPIE_LEVEL = 9;
export const dangersAt = (level: number): Dangers => ({
  hedgehogs: level < HEDGEHOG_LEVEL ? 0 : level < 11 ? 1 : 2,
  stones: level < STONE_LEVEL ? 0 : level < 10 ? 2 : 3,
  burrows: level < BURROW_LEVEL ? 0 : 1,
  magpie: level < MAGPIE_LEVEL ? 0 : level < 19 ? 9 : 4,
});
export const speedAt = (level: number): number => Math.min(150, 96 + 3 * level);

/** Between two balls of the body, and from the head's middle to the first. */
export const BEAD = 12.5;
const NECK = 12;
/** Between two kept points of the way the head has come. */
const TRACE = 4;
export const START_BEADS = 9;
export const MOST_BEADS = 60;
/** What an apple and a berry add. */
const APPLE_BEADS = 2;
const BERRY_BEADS = 1;
const BERRIES = 6;
/** Berries eaten before the round's first task ripens, and before each of the others. */
const HUNGRY = { first: 3, next: 2 };
/** Beads a hedgehog's prick costs, which turn into berries. */
const PRICKED = 3;

/** Radians a second. */
const TURN = 5.6;
/** The head and what it touches, as distances between their middles. */
const REACH = { apple: 38, big: 66, berry: 30, hedgehog: 42, stone: 48, burrow: 24 };
export const RADIUS = { apple: 27, big: 60, berry: 11, stone: 36, burrow: 40, hedgehog: 26 };
/** An apple is bitten head on, or from very near: one brushed by from the side is not. */
const HEAD_ON = 1;
const VERY_NEAR = 22;
/** No apple can be eaten in its first moments: it may come up where the head is going. */
const RIPE = 0.6;
/** From a task's last bite to the next task's apples. */
export const REST = 1.7;
const STUN = 1.1;
const CALM = 2.4;
export const FLIGHT = { comes: 1.1, carries: 1.5, goes: 1 };

export interface Apple extends Spot {
  id: number;
  value: number;
  age: number;
}
/** The apple that has the task written on it. */
export type BigApple = Omit<Apple, 'value'>;
export interface Berry extends Spot {
  id: number;
}
export interface Hedgehog extends Spot {
  id: number;
  /** 1 to the right, -1 to the left. */
  way: 1 | -1;
  /** Seconds until it comes out again. */
  away: number;
}
export interface MagpieVisit {
  phase: 'comes' | 'carries' | 'goes';
  since: number;
  apple: number;
  from: Spot;
  to: Spot;
}
interface Trace extends Spot {
  /** The snake went underground before this point. */
  jump?: boolean;
}

export interface Meadow {
  field: Field;
  head: Spot;
  /** The way it crawls on the screen: 0 to the right, a quarter turn down. */
  angle: number;
  speed: number;
  /** Where the head has been, the newest first. */
  trace: Trace[];
  /** Crawled since the newest kept point. */
  since: number;
  /** Balls of the body: how many show, and how many it grows to. */
  beads: number;
  grown: number;
  longest: number;
  /** Numbers eaten in this round, the newest first. */
  numbers: number[];
  task: number;
  eaten: number[];
  /** A wrong apple was eaten in this task. */
  missed: boolean;
  /** Berries to eat before the big apple ripens. */
  hungry: number;
  big: BigApple | null;
  apples: Apple[];
  berries: Berry[];
  stones: Spot[];
  burrows: [Spot, Spot][];
  hedgehogs: Hedgehog[];
  magpie: MagpieVisit | null;
  nextVisit: number;
  /** Seconds of rest left after a finished task. */
  rest: number;
  /** Seconds it is still dizzy, and seconds a prick cannot hurt it. */
  stun: number;
  calm: number;
  /** It just came up, and goes under again only once it is clear of the burrow. */
  surfaced: Spot | null;
  over: boolean;
  ids: number;
}

export type Happening =
  | { what: 'bite' | 'done' | 'wrong'; value: number; at: Spot }
  | { what: 'burst'; at: Spot }
  | { what: 'ripe' | 'berry' | 'prick' | 'burrow' | 'magpie' | 'drop' | 'deal' };

/** Where the child wants the snake: a point to go to, or a way to go. */
export type Aim = { to: Spot } | { way: number } | null;

const apart = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y);
/** The berry nearest to its head. */
export const nearestBerry = ({ berries, head }: Meadow): Berry | undefined =>
  [...berries].sort((a, b) => apart(a, head) - apart(b, head))[0];
const turnBetween = (from: number, to: number): number => {
  const by = (to - from) % (2 * Math.PI);
  return by > Math.PI ? by - 2 * Math.PI : by < -Math.PI ? by + 2 * Math.PI : by;
};

/** A free place at least `edge` from the edges; when it is crowded, the freest of those tried. */
function spotFor(
  world: Meadow,
  radius: number,
  rng: RngFunction,
  { edge = 40, clear = 0 }: { edge?: number; clear?: number } = {},
): Spot {
  const { field, head, apples, big, berries, stones, burrows, magpie } = world;
  const taken: [Spot, number][] = [
    ...apples.map((one): [Spot, number] => [one, RADIUS.apple]),
    ...berries.map((one): [Spot, number] => [one, RADIUS.berry]),
    ...stones.map((one): [Spot, number] => [one, RADIUS.stone]),
    ...burrows.flat().map((one): [Spot, number] => [one, RADIUS.burrow]),
    ...(big ? [[big, RADIUS.big] as [Spot, number]] : []),
    ...(magpie ? [[magpie.to, RADIUS.apple] as [Spot, number]] : []),
  ];
  let best = { x: field.width / 2, y: field.height / 2 };
  let freest = -Infinity;
  for (let tries = 0; tries < 60; tries++) {
    const spot = {
      x: edge + rng() * (field.width - 2 * edge),
      y: edge + rng() * (field.height - 2 * edge),
    };
    const free = Math.min(
      apart(spot, head) - clear,
      ...taken.map(([one, size]) => apart(spot, one) - size - radius - 8),
    );
    if (free > freest) [best, freest] = [spot, free];
    if (free >= 0) break;
  }
  return best;
}

const layBerries = (world: Meadow, rng: RngFunction): void => {
  while (world.berries.length < BERRIES) {
    world.berries.push({
      id: world.ids++,
      ...spotFor(world, RADIUS.berry, rng, { edge: 26, clear: 50 }),
    });
  }
};

const layApple = (world: Meadow, value: number, rng: RngFunction): void => {
  world.apples.push({
    id: world.ids++,
    value,
    age: 0,
    ...spotFor(world, RADIUS.apple, rng, { clear: 105 }),
  });
};

/** A task begins with berries alone. */
const deal = (world: Meadow, hungry: number, rng: RngFunction): void => {
  world.eaten = [];
  world.missed = false;
  world.hungry = hungry;
  layBerries(world, rng);
};

/** The big apple comes up in the middle of nothing, where the child sees it at once. */
const ripen = (world: Meadow, rng: RngFunction): void => {
  // The berries make way, since apples need the room more.
  world.berries = world.berries.slice(0, 3);
  const at = spotFor(world, RADIUS.big, rng, { edge: 74, clear: 110 });
  world.big = { id: world.ids++, age: 0, ...at };
};

/** Bitten, it bursts into the apples with the task's numbers. */
export const burst = (world: Meadow, task: SnakeTask, rng: RngFunction): void => {
  world.big = null;
  for (const value of task.values) layApple(world, value, rng);
};

export function freshMeadow({ level }: MathSnakeProblem, field: Field, rng: RngFunction): Meadow {
  const { hedgehogs, stones, burrows, magpie } = dangersAt(level);
  const head = { x: field.width / 2, y: field.height * 0.62 };
  const world: Meadow = {
    field,
    head,
    angle: -Math.PI / 2,
    speed: speedAt(level),
    // It lies in a gentle bend under its head.
    trace: Array.from({ length: 60 }, (_, i) => ({
      x: head.x + Math.sin(i / 7) * 16,
      y: head.y + (i + 1) * TRACE * 0.94,
    })),
    since: 0,
    beads: START_BEADS,
    grown: START_BEADS,
    longest: START_BEADS,
    numbers: [],
    task: 0,
    eaten: [],
    missed: false,
    hungry: 0,
    big: null,
    apples: [],
    berries: [],
    stones: [],
    burrows: [],
    hedgehogs: [],
    magpie: null,
    nextVisit: magpie,
    rest: 0,
    stun: 0,
    calm: 0,
    surfaced: null,
    over: false,
    ids: 1,
  };
  for (let i = 0; i < burrows; i++) {
    const one = spotFor(world, RADIUS.burrow, rng, { edge: 58, clear: 110 });
    world.burrows.push([one, one]);
    // The far one of a few, so that it leads somewhere.
    const others = Array.from({ length: 6 }, () =>
      spotFor(world, RADIUS.burrow, rng, { edge: 58, clear: 110 }),
    );
    const far = others.reduce((a, b) => (apart(b, one) > apart(a, one) ? b : a));
    world.burrows[i] = [one, far];
  }
  for (let i = 0; i < stones; i++) {
    world.stones.push(spotFor(world, RADIUS.stone, rng, { edge: 62, clear: 110 }));
  }
  for (let i = 0; i < hedgehogs; i++) {
    world.hedgehogs.push({ id: world.ids++, x: 0, y: 0, way: 1, away: 1.5 + i * 4 });
  }
  deal(world, HUNGRY.first, rng);
  return world;
}

/** The same meadow on a screen of another shape. */
export function refit(world: Meadow, field: Field): void {
  const [across, down] = [field.width / world.field.width, field.height / world.field.height];
  if (across === 1 && down === 1) return;
  const move = (spot: Spot) => {
    spot.x *= across;
    spot.y *= down;
  };
  world.field = field;
  // The body keeps its shape round the head, or its balls would come apart.
  const before = { ...world.head };
  move(world.head);
  for (const spot of world.trace) {
    spot.x = clamp(spot.x + world.head.x - before.x, 0, field.width);
    spot.y = clamp(spot.y + world.head.y - before.y, 0, field.height);
  }
  const { apples, berries, stones, hedgehogs, magpie } = world;
  [...apples, ...berries, ...stones, ...hedgehogs, ...world.burrows.flat()].forEach(move);
  if (world.big) move(world.big);
  if (magpie) [magpie.from, magpie.to].forEach(move);
  if (world.surfaced) move(world.surfaced);
}

/** Where the balls of the body lie, from the neck on; null for one that is underground. */
export function beadsOf({ head, trace, since, beads }: Meadow): (Spot | null)[] {
  return Array.from({ length: Math.ceil(beads) }, (_, i) => {
    // The last one comes out from under the one before it as the snake grows.
    const at = NECK + Math.min(i, beads - 1) * BEAD - since;
    if (at < 0) {
      const next = trace[0] ?? head;
      const part = (at + since) / Math.max(since, 0.001);
      return { x: head.x + (next.x - head.x) * part, y: head.y + (next.y - head.y) * part };
    }
    const k = Math.floor(at / TRACE);
    const [a, b] = [trace[k], trace[k + 1]];
    if (!a) return null;
    if (!b || a.jump) return a;
    const part = at / TRACE - k;
    return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part };
  });
}

const grow = (world: Meadow, by: number): void => {
  world.grown = clamp(world.grown + by, START_BEADS - 3, MOST_BEADS);
  world.longest = Math.max(world.longest, world.grown);
};

function steer(world: Meadow, dt: number, aim: Aim): void {
  const { head, field, speed } = world;
  const far = aim && 'to' in aim ? apart(aim.to, head) : 0;
  const wanted =
    aim === null
      ? world.angle
      : 'way' in aim
        ? aim.way
        : far > 16
          ? Math.atan2(aim.to.y - head.y, aim.to.x - head.x)
          : world.angle;
  let way = wanted;
  // At the edge it goes along it, sooner when nobody leads it.
  const near = aim && 'to' in aim && far > 16 ? 24 : 40;
  const [dx, dy] = [Math.cos(way), Math.sin(way)];
  const outX = (head.x < near && dx < -0.05) || (head.x > field.width - near && dx > 0.05);
  const outY = (head.y < near && dy < -0.05) || (head.y > field.height - near && dy > 0.05);
  if (outX && outY) way = Math.atan2(field.height / 2 - head.y, 0);
  else if (outX) way = Math.atan2(Math.abs(dy) > 0.05 ? dy : field.height / 2 - head.y, 0);
  else if (outY) way = Math.atan2(0, Math.abs(dx) > 0.05 ? dx : field.width / 2 - head.x);
  // Round a stone, by the side it is nearer to.
  for (const stone of world.stones) {
    const off = apart(head, stone);
    if (off > REACH.stone + 6) continue;
    const towards = Math.atan2(stone.y - head.y, stone.x - head.x);
    const by = turnBetween(towards, way);
    if (Math.abs(by) < Math.PI / 2) way = towards + (by < 0 ? -1 : 1) * (Math.PI / 2 + 0.1);
  }
  const most = TURN * dt;
  world.angle += clamp(turnBetween(world.angle, way), -most, most);
  // A finger far ahead makes it hurry.
  let pace = far > 0 ? clamp(0.85 + far / 420, 0.9, 1.35) : 1;
  // One close beside it lies inside its turn, so it slows down to reach it.
  if (far > 0 && far < 64 && Math.abs(turnBetween(world.angle, wanted)) > 0.6) pace = 0.35;
  const step = speed * pace * dt;
  head.x += Math.cos(world.angle) * step;
  head.y += Math.sin(world.angle) * step;
  for (const stone of world.stones) {
    const off = apart(head, stone) || 1;
    if (off >= REACH.stone) continue;
    head.x = stone.x + ((head.x - stone.x) / off) * REACH.stone;
    head.y = stone.y + ((head.y - stone.y) / off) * REACH.stone;
  }
  head.x = clamp(head.x, 18, field.width - 18);
  head.y = clamp(head.y, 18, field.height - 18);
  world.since += step;
  if (world.since >= TRACE) {
    // Points at even distances, whatever the frame.
    const last = world.trace[0] ?? head;
    const count = Math.floor(world.since / TRACE);
    for (let i = 1; i <= count; i++) {
      const part = (i * TRACE) / world.since;
      world.trace.unshift({
        x: last.x + (head.x - last.x) * part,
        y: last.y + (head.y - last.y) * part,
      });
    }
    world.since -= count * TRACE;
    world.trace.length = Math.min(
      world.trace.length,
      Math.ceil((NECK + (MOST_BEADS + 1) * BEAD) / TRACE),
    );
  }
}

function goUnder(world: Meadow): boolean {
  const { head } = world;
  if (world.surfaced) {
    if (apart(world.surfaced, head) < RADIUS.burrow + 18) return false;
    world.surfaced = null;
  }
  for (const [a, b] of world.burrows) {
    for (const [from, to] of [
      [a, b],
      [b, a],
    ] as const) {
      if (apart(from, head) > REACH.burrow) continue;
      world.trace.unshift({ ...from });
      world.trace.unshift({ ...to, jump: true });
      world.since = 0;
      world.head = { ...to };
      world.surfaced = { ...to };
      return true;
    }
  }
  return false;
}

function walkHedgehogs(world: Meadow, dt: number, rng: RngFunction): boolean {
  const { field, head } = world;
  let pricked = false;
  for (const one of world.hedgehogs) {
    if (one.away > 0) {
      one.away -= dt;
      if (one.away > 0) continue;
      one.way = rng() < 0.5 ? 1 : -1;
      one.x = one.way > 0 ? -40 : field.width + 40;
      // Not where the head is now, so that nobody is run over at the edge.
      for (let tries = 0; tries < 12; tries++) {
        one.y = 60 + rng() * (field.height - 90);
        if (Math.abs(one.y - head.y) > 110) break;
      }
    }
    one.x += one.way * 36 * dt;
    if (one.x < -60 || one.x > field.width + 60) one.away = 2.5 + rng() * 3;
    else if (world.calm <= 0 && apart(one, head) < REACH.hedgehog) pricked = true;
  }
  if (!pricked) return false;
  const lost = Math.min(PRICKED, world.grown - START_BEADS);
  const tail = beadsOf(world).filter((spot) => spot !== null);
  for (let i = 0; i < lost; i++) {
    const at = tail[tail.length - 1 - i];
    if (at) world.berries.push({ id: world.ids++, x: at.x, y: at.y });
  }
  if (lost > 0) grow(world, -lost);
  world.stun = STUN;
  world.calm = STUN + CALM;
  return true;
}

function flyMagpie(world: Meadow, every: number, dt: number, rng: RngFunction): Happening[] {
  const visit = world.magpie;
  if (!visit) {
    world.nextVisit -= dt;
    if (world.nextVisit > 0 || world.apples.length < 2 || world.rest > 0) return [];
    const apple = world.apples[Math.floor(rng() * world.apples.length)]!;
    const from = { x: rng() < 0.5 ? -60 : world.field.width + 60, y: -40 };
    world.magpie = { phase: 'comes', since: 0, apple: apple.id, from, to: { ...apple } };
    return [{ what: 'magpie' }];
  }
  visit.since += dt;
  const leave = (from: Spot) => {
    const to = { x: from.x < world.field.width / 2 ? world.field.width + 60 : -60, y: -60 };
    Object.assign(visit, { phase: 'goes', since: 0, from, to });
  };
  const apple = world.apples.find(({ id }) => id === visit.apple);
  // Eaten under its beak, or the task is over: it goes with nothing.
  if (!apple && visit.phase !== 'goes') {
    leave(flightAt(visit));
    return [];
  }
  if (visit.since < FLIGHT[visit.phase]) return [];
  if (visit.phase === 'comes') {
    const from = { x: apple!.x, y: apple!.y };
    Object.assign(visit, { phase: 'carries', since: 0, from });
    visit.to = spotFor(world, RADIUS.apple, rng, { clear: 90 });
  } else if (visit.phase === 'carries') {
    Object.assign(apple!, visit.to, { age: 0 });
    leave(visit.to);
    return [{ what: 'drop' }];
  } else {
    world.magpie = null;
    world.nextVisit = every * (0.8 + 0.4 * rng());
  }
  return [];
}

/** Where the magpie is by now. */
export function flightAt({ phase, since, from, to }: MagpieVisit): Spot {
  const part = clamp(since / FLIGHT[phase], 0, 1);
  return {
    x: from.x + (to.x - from.x) * part,
    y: from.y + (to.y - from.y) * part - (phase === 'carries' ? Math.sin(part * Math.PI) * 46 : 0),
  };
}

const bites = ({ head, angle }: Meadow, one: Spot): boolean => {
  const off = apart(one, head);
  if (off >= REACH.apple) return false;
  const towards = Math.atan2(one.y - head.y, one.x - head.x);
  return off < VERY_NEAR || Math.abs(turnBetween(angle, towards)) < HEAD_ON;
};

function bite(world: Meadow, task: SnakeTask, apple: Apple, rng: RngFunction): Happening {
  world.apples = world.apples.filter((one) => one !== apple);
  const left = world.apples.map(({ value }) => value);
  const told = { value: apple.value, at: { x: apple.x, y: apple.y } };
  if (!fitsNext(task, world.eaten, apple.value, left)) {
    world.missed = true;
    if (mayNeed(task, world.eaten, apple.value, left)) layApple(world, apple.value, rng);
    return { what: 'wrong', ...told };
  }
  world.eaten = [...world.eaten, apple.value];
  world.numbers = [apple.value, ...world.numbers];
  grow(world, APPLE_BEADS);
  if (world.eaten.length < bitesOf(task)) return { what: 'bite', ...told };
  world.apples = [];
  world.rest = REST;
  return { what: 'done', ...told };
}

/** Moves everything on by `dt`; says what happened, in its order. */
export function step(
  world: Meadow,
  { tasks, level, endless }: MathSnakeProblem,
  dt: number,
  aim: Aim,
  rng: RngFunction,
): Happening[] {
  const happened: Happening[] = [];
  world.calm = Math.max(0, world.calm - dt);
  world.beads =
    world.beads < world.grown
      ? Math.min(world.grown, world.beads + 7 * dt)
      : Math.max(world.grown, world.beads - 14 * dt);
  for (const apple of world.apples) apple.age += dt;
  if (world.big) world.big.age += dt;

  if (world.rest > 0) {
    world.rest -= dt;
    if (world.rest <= 0) {
      if (world.task + 1 < tasks.length) {
        world.task++;
        deal(world, HUNGRY.next, rng);
        happened.push({ what: 'deal' });
      } else if (!endless) world.over = true;
    }
  }

  if (world.stun > 0) world.stun -= dt;
  else {
    steer(world, dt, aim);
    if (goUnder(world)) happened.push({ what: 'burrow' });
  }
  if (walkHedgehogs(world, dt, rng)) happened.push({ what: 'prick' });
  happened.push(...flyMagpie(world, dangersAt(level).magpie || Infinity, dt, rng));

  const berries = world.berries.filter((one) => apart(one, world.head) >= REACH.berry);
  if (berries.length < world.berries.length && world.stun <= 0) {
    const eaten = world.berries.length - berries.length;
    grow(world, BERRY_BEADS * eaten);
    world.berries = berries;
    happened.push({ what: 'berry' });
    if (world.hungry > 0 && world.rest <= 0) {
      world.hungry = Math.max(0, world.hungry - eaten);
      if (world.hungry === 0) {
        ripen(world, rng);
        happened.push({ what: 'ripe' });
      }
    }
  }
  const { big } = world;
  if (big && big.age >= RIPE && world.stun <= 0 && apart(big, world.head) < REACH.big) {
    burst(world, tasks[world.task]!, rng);
    happened.push({ what: 'burst', at: { x: big.x, y: big.y } });
  }
  const carried = world.magpie?.phase === 'carries' ? world.magpie.apple : null;
  const apple = world.apples.find(
    (one) => one.age >= RIPE && one.id !== carried && bites(world, one),
  );
  if (apple && world.rest <= 0 && world.stun <= 0) {
    happened.push(bite(world, tasks[world.task]!, apple, rng));
  }
  return happened;
}

/** The apples no answer of the task needs, which the hint may take one of. */
export const decoysOf = ({ apples, eaten, magpie }: Meadow, task: SnakeTask): Apple[] =>
  apples.filter((apple) => {
    if (magpie && magpie.phase !== 'goes' && magpie.apple === apple.id) return false;
    const left = apples.filter((one) => one !== apple).map(({ value }) => value);
    return !fitsNext(task, eaten, apple.value, left) && !mayNeed(task, eaten, apple.value, left);
  });

/** Takes one needless apple away. */
export function takeDecoy(world: Meadow, task: SnakeTask): Spot | null {
  const [gone] = decoysOf(world, task);
  if (!gone) return null;
  world.apples = world.apples.filter((one) => one !== gone);
  return { x: gone.x, y: gone.y };
}
