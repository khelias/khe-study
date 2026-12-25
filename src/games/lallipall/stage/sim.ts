/**
 * Lallipall's physics, without drawing. It moves in ticks of one length and by a series of chance that
 * belongs to the track, so the same throws always end the same way: a round left half-way is played
 * again from its throws alone, and a throw is as good on a slow phone as on a fast one.
 */
import {
  Body,
  Box,
  ContactMaterial,
  Cylinder,
  Material,
  Plane,
  Sphere,
  Vec3,
  World,
  type Shape,
} from 'cannon-es';
import { createRng, seedOf } from '../../../engine/rng';
import type { Track } from '../tracks';
import { CRATE, GRAVITY, RADIUS, REACH, SHORE, TICK, WATER, type Point } from './measures';
import { above, beginTrick, lobIn, type Trick, type TrickMoment } from './tricks';

/** The angle at which he is thrown. */
const RISE = 0.64;
const SPEED = { least: 5, more: 13.5 };

/** How hard he is pulled back, 0 to 1, and how far to the side, in radians. */
export interface Aim {
  pull: number;
  turn: number;
}
/** What the child did: the aim, and the ticks of the flight at which he was made to jump. */
export interface Throw {
  aim: Aim;
  jumps: readonly number[];
}

export type Hit =
  | { on: 'crate' | 'stand' | 'bouncer' | 'wall' | 'beast'; index: number; at: Point }
  | { on: 'water'; at: Point };

export type SimEvent =
  | { what: 'bounce'; count: number; hit: number }
  | { what: 'boing'; bouncer: number; count: number }
  | { what: 'slam'; hit: number }
  | { what: 'knock'; hit: number }
  | { what: 'splash'; x: number; z: number; size: number }
  | { what: 'skid'; x: number; z: number }
  | { what: 'gone'; crate: number; left: number; x: number; z: number }
  | { what: 'jump' }
  | { what: 'trick'; beast: number; moment: TrickMoment }
  | { what: 'still' };

export interface SimCrate {
  body: Body;
  /** It is in the water or down on the ice, since the throw of this number. */
  goneIn: number | null;
  /** Under this height it is off its stand. */
  low: number;
}

/** `fly`, then `settle` until the crates have come to rest, else he waits for a throw. */
export type SimPhase = 'wait' | 'fly' | 'settle';

export interface Sim {
  readonly track: Track;
  readonly body: Body;
  readonly crates: readonly SimCrate[];
  readonly phase: SimPhase;
  /** The trick an animal is doing with him. */
  readonly trick: Trick | null;
  /** How large he is, from the hedgehog's needles or in the frog. */
  readonly size: number;
  readonly canJump: boolean;
  readonly thrown: number;
  left(): number;
  launch(aim: Aim): void;
  jump(): boolean;
  tick(): void;
  /** What has happened since it was last asked. */
  events(): SimEvent[];
  /** Plays throws to their end at once, for a round the child comes back to. */
  replay(throws: readonly Throw[]): void;
  /** The ticks since the last throw. */
  readonly flown: number;
}

/** How heavy he is as he is thrown, and once an animal or a bouncer has sent him on: then more falls. */
const MASS = { thrown: 3.4, sent: 10 };
const BALL = 1;
const FIXED = 2;
const WOOD = 4;
const FLOOR = 16;

/** Turns about every axis. */
const FREE = new Vec3(1, 1, 1);
const MOST_FLIGHT = 14;
const SETTLE = { least: 0.7, most: 3 };
/** How long he flies from a bouncer to the crates. */
const UP_SECONDS = 1.45;
/** Ticks in which touching the bouncer again is still the same throw. */
const BOUNCER_LETS_GO = 20;
const OUT = { ahead: 32, back: -9, side: 17 };

export const speedOf = ({ pull, turn }: Aim): Vec3 => {
  const speed = SPEED.least + pull * SPEED.more;
  const flat = speed * Math.cos(RISE);
  return new Vec3(flat * Math.cos(turn), speed * Math.sin(RISE), flat * Math.sin(turn));
};

/** Where the crates of a track stand before the first throw. */
export const cratesOf = ({ stands }: Track): (Point & { low: number })[] =>
  stands.flatMap(({ x, z, top, rows }) =>
    rows.flatMap((count, row) =>
      Array.from({ length: count }, (_, i) => ({
        x,
        y: top + CRATE / 2 + row * (CRATE + 0.002),
        z: z + (i - (count - 1) / 2) * (CRATE + 0.03),
        low: top + CRATE / 2 - 0.19,
      })),
    ),
  );

interface Kind {
  on: 'stand' | 'bouncer' | 'wall' | 'crate';
  index: number;
}

/** The world's fixed things, and him in it. */
function court(track: Track) {
  const world = new World({ gravity: new Vec3(0, -GRAVITY, 0) });
  world.allowSleep = true;
  const ball = new Material('ball');
  const ground = new Material('ground');
  const crate = new Material('crate');
  const meet = (a: Material, b: Material, friction: number, restitution: number) =>
    world.addContactMaterial(new ContactMaterial(a, b, { friction, restitution }));
  meet(ball, ground, 0.25, 0.78);
  meet(ball, crate, 0.2, 0.3);
  meet(crate, crate, 0.3, 0.12);
  // Off a floe they slide.
  meet(crate, ground, track.place === 'ice' ? 0.04 : 0.22, 0.2);

  const kinds = new Map<Body, Kind>();
  const body = new Body({
    mass: MASS.thrown,
    material: ball,
    shape: new Sphere(RADIUS),
    linearDamping: 0.02,
    angularDamping: 0.15,
    allowSleep: false,
    collisionFilterGroup: BALL,
    collisionFilterMask: FIXED | WOOD,
  });
  world.addBody(body);
  const fixed = (shape: Shape, x: number, y: number, z: number, kind: Kind) => {
    const one = new Body({ mass: 0, material: ground, shape, collisionFilterGroup: FIXED });
    one.position.set(x, y, z);
    kinds.set(one, kind);
    world.addBody(one);
  };
  // The one he is thrown from.
  const standHeight = (top: number) => top - WATER + 1;
  const post = (x: number, z: number, radius: number, top: number, index: number) => {
    const height = standHeight(top);
    const shape = new Cylinder(radius, radius, height, 20);
    fixed(shape, x, top - height / 2, z, { on: 'stand', index });
  };
  post(0, 0, 1.5, 0, -1);
  track.stands.forEach(({ x, z, radius, top }, i) => post(x, z, radius, top, i));
  track.bouncers.forEach(({ x, z, size }, index) =>
    fixed(new Sphere(1.05 * size), x, WATER - 0.2 + 0.86 * size, z, { on: 'bouncer', index }),
  );
  track.walls.forEach(({ x, z, half, top }, index) => {
    const height = top - WATER + 1;
    const shape = new Box(new Vec3(0.55, height / 2, half));
    fixed(shape, x, top - height / 2, z, { on: 'wall', index });
  });
  return { world, body, kinds, ground, crate };
}

/** What water, ice and wind do with him in one tick; how hard he hit them, if he did. */
function meetSurface({ position: at, velocity: v, angularVelocity: turns }: Body, track: Track) {
  const ice = track.place === 'ice';
  const low = ice ? WATER + RADIUS : WATER + RADIUS * 0.62;
  v.z += track.wind * TICK * (at.y > low + 0.05 ? 1 : 0.3);
  if (at.y > low || v.y > 0) return null;
  const hit = -v.y;
  at.y = low;
  const bounces = hit > (ice ? 2.4 : 2.6);
  if (bounces) {
    v.y = hit * (ice ? 0.5 : 0.74);
    if (!ice) {
      v.x *= 0.86;
      v.z *= 0.86;
    }
  } else {
    v.y = 0;
    const slows = ice ? Math.exp(-TICK * 0.42) : 0.8;
    v.x *= slows;
    v.z *= slows;
    if (ice) turns.set(v.z / RADIUS, 0, -v.x / RADIUS);
  }
  return { hit, bounces, ice };
}

/** He leaves his stump as he is aimed. */
function setOff(body: Body, aim: Aim) {
  body.position.set(0, RADIUS + 0.03, 0);
  body.quaternion.set(0, 0, 0, 1);
  body.velocity.copy(speedOf(aim));
  body.angularVelocity.set(0, 0, -3 - aim.pull * 5);
}
const isOnTop = (body: Body, bouncer: Body) => body.position.y > bouncer.position.y + 0.3;
const weigh = (body: Body, mass: number) => {
  body.mass = mass;
  body.updateMassProperties();
};

/** The middle of a crate that still stands, low among the nearest, to be sent at; none is left for `null`. */
function nextCrate(crates: readonly SimCrate[], from: Point): Point | null {
  const up = crates.filter(
    ({ goneIn, body: { position }, low }) => goneIn === null && position.y > low,
  );
  const far = ({ body: { position } }: SimCrate) =>
    Math.hypot(position.x - from.x, position.z - from.z);
  const nearest = Math.min(...up.map(far));
  const near = up
    .filter((one) => far(one) < nearest + 1.6)
    .sort((a, b) => a.body.position.y - b.body.position.y);
  const one = near[Math.floor(near.length * 0.3)];
  if (!one) return null;
  const { x, y, z } = one.body.position;
  return { x, y, z };
}

/** A bouncer sends him high, and down on the crates. */
function throwUp({ position, velocity }: Body, crates: readonly SimCrate[], track: Track) {
  const to = nextCrate(crates, position);
  if (to) {
    const { x, y, z } = lobIn(track.wind)(position, above(to, 0.4), UP_SECONDS);
    velocity.set(x, y, z);
  } else velocity.set(velocity.x * 0.72, 12.5, velocity.z * 0.8);
}

const touches = (at: Point, { x, z, beast }: Track['beasts'][number]): boolean => {
  const { reach, mid } = REACH[beast];
  return Math.hypot(at.x - x, at.y - (SHORE + mid), at.z - z) <= RADIUS + reach;
};

export function createSim(track: Track): Sim {
  const { world, body, kinds, ground, crate: wood } = court(track);
  const ice = track.place === 'ice';
  if (ice) {
    const floor = new Body({
      mass: 0,
      material: ground,
      shape: new Plane(),
      collisionFilterGroup: FLOOR,
      collisionFilterMask: WOOD,
    });
    floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    floor.position.y = WATER;
    world.addBody(floor);
  }
  let heard: SimEvent[] = [];
  const tell = (event: SimEvent) => heard.push(event);

  const crates: SimCrate[] = cratesOf(track).map(({ x, y, z, low }, index) => {
    const one = new Body({
      mass: 0.32,
      material: wood,
      shape: new Box(new Vec3(CRATE / 2, CRATE / 2, CRATE / 2)),
      sleepSpeedLimit: 0.2,
      sleepTimeLimit: 0.4,
      linearDamping: 0.03,
      angularDamping: 0.08,
      collisionFilterGroup: WOOD,
    });
    one.position.set(x, y, z);
    kinds.set(one, { on: 'crate', index });
    world.addBody(one);
    one.sleep();
    one.addEventListener('collide', (event: { contact: Contact }) => {
      const hit = Math.abs(event.contact.getImpactVelocityAlongNormal());
      if (hit > 1.3) tell({ what: 'knock', hit });
    });
    return { body: one, goneIn: null, low };
  });
  const wake = () => crates.forEach(({ goneIn, body: one }) => goneIn === null && one.wakeUp());

  let phase: SimPhase = 'wait';
  let trick: Trick | null = null;
  let size = 1;
  let thrown = 0;
  let flown = 0;
  let settled = 0;
  let stillFor = 0;
  let bounces = 0;
  let jumps = 0;
  let throwsUp = 0;
  /** The tick at which a bouncer last had him: he may touch it for a few ticks more. */
  let lastUp = -BOUNCER_LETS_GO;
  let rng = createRng(1);
  const met = new Set<number>();
  const between = (from: number, to: number) => from + rng() * (to - from);

  const hold = () => {
    body.type = Body.KINEMATIC;
    body.velocity.setZero();
    body.angularVelocity.setZero();
  };
  const letGo = () => {
    body.type = Body.DYNAMIC;
    body.wakeUp();
  };
  const home = () => {
    hold();
    body.position.set(0, RADIUS, 0);
    body.quaternion.set(0, 0, 0, 1);
    size = 1;
    weigh(body, MASS.thrown);
  };
  home();

  body.addEventListener('collide', (event: { body: Body; contact: Contact }) => {
    if (phase !== 'fly' || trick) return;
    const hit = Math.abs(event.contact.getImpactVelocityAlongNormal());
    const kind = kinds.get(event.body);
    if (kind?.on === 'crate') {
      wake();
      if (hit > 3) tell({ what: 'slam', hit });
      return;
    }
    if (kind?.on === 'bouncer' && isOnTop(body, event.body)) {
      throwsUp = kind.index + 1;
      return;
    }
    if (hit > 1.8) tell({ what: 'bounce', count: ++bounces, hit });
  });

  /** Where an animal throws him: at a crate, a little off its middle. */
  const target = (from: Point): Point => {
    const to = nextCrate(crates, from);
    return to ? { ...to, z: to.z + between(-0.25, 0.25) } : { x: from.x + 6, y: 1, z: 0 };
  };

  const surface = () => {
    const met = meetSurface(body, track);
    if (!met) return;
    const { hit } = met;
    const { x, z } = body.position;
    const speed = body.velocity.length();
    if (met.bounces) {
      tell({ what: 'splash', x, z, size: Math.min(1, hit / 12) });
      tell({ what: 'bounce', count: ++bounces, hit });
    } else if (!met.ice) {
      if (hit > 0.6) tell({ what: 'splash', x, z, size: Math.min(1, hit / 12) });
      stillFor += 0.25;
    } else if (speed > 3 && flown % 6 === 0) tell({ what: 'skid', x, z });
  };

  /** From here on he is heavy, and the crates are awake for him. */
  const sendOn = () => {
    weigh(body, MASS.sent);
    wake();
  };
  const meetBeasts = () => {
    if (trick || flown * TICK < 0.1) return;
    const index = track.beasts.findIndex((one, i) => !met.has(i) && touches(body.position, one));
    if (index < 0) return;
    met.add(index);
    bounces++;
    hold();
    const { x, y, z } = body.position;
    trick = beginTrick(track.beasts[index]!, index, { x, y, z }, { between, target, track });
  };
  const goOnWithTrick = () => {
    if (!trick) return;
    const beast = trick.index;
    const { x, y, z } = body.position;
    const step = trick.tick(TICK);
    for (const moment of step.moments) tell({ what: 'trick', beast, moment });
    size = step.size;
    body.position.set(step.at.x, step.at.y, step.at.z);
    const push = (now: number, before: number) => ((now - before) / TICK) * 0.6;
    body.velocity.set(push(step.at.x, x), push(step.at.y, y), push(step.at.z, z));
    if (!step.leaves) return;
    letGo();
    sendOn();
    body.velocity.set(step.leaves.x, step.leaves.y, step.leaves.z);
    trick = null;
    size = 1;
    stillFor = 0;
    jumps = Math.max(jumps, 1);
  };

  const isDown = ({ body: { position: at }, low }: SimCrate) => at.y < (ice ? low : WATER + 0.1);
  /** One that lies high on a heap of others beside the stands is down as well. */
  const isBeside = ({ body: { position: at } }: SimCrate) =>
    ice && track.stands.every(({ x, z, radius }) => Math.hypot(at.x - x, at.z - z) > radius);
  const loseCrates = (isLost: (crate: SimCrate) => boolean) => {
    crates.forEach((one, index) => {
      const { x, z } = one.body.position;
      if (one.goneIn !== null || !isLost(one)) return;
      one.goneIn = thrown;
      // In the water it floats on by itself and is in nobody's way.
      if (!ice) world.removeBody(one.body);
      tell({ what: 'gone', crate: index, left: left(), x, z });
    });
  };
  const float = () => {
    if (ice) return;
    for (const { body: one, goneIn } of crates) {
      if (goneIn === null) continue;
      const { position: at, velocity: v } = one;
      v.y += (WATER + 0.12 - at.y) * 18 * TICK;
      const slows = Math.exp(-TICK * 2.4);
      v.scale(slows, v);
      one.angularVelocity.scale(slows, one.angularVelocity);
      for (const { x, z, radius } of track.stands) {
        const away = Math.hypot(at.x - x, at.z - z);
        if (away > radius + 0.75 || away === 0) continue;
        v.x += ((at.x - x) / away) * 3 * TICK;
        v.z += ((at.z - z) / away) * 3 * TICK;
      }
      at.vadd(v.scale(TICK), at);
      one.quaternion.integrate(one.angularVelocity, TICK, FREE, one.quaternion);
    }
  };

  const isOver = (): boolean => {
    const { x, z } = body.position;
    if (body.velocity.length() < (ice ? 1.6 : 0.9)) stillFor += TICK;
    return (
      stillFor > 0.6 ||
      flown * TICK > MOST_FLIGHT ||
      x > OUT.ahead ||
      x < OUT.back ||
      Math.abs(z) > OUT.side
    );
  };
  const restless = (): boolean =>
    crates.some(
      ({ body: one, goneIn }) =>
        (goneIn === null || ice) &&
        one.sleepState !== Body.SLEEPING &&
        one.velocity.length() > 0.12,
    );

  const left = () => crates.filter(({ goneIn }) => goneIn === null).length;

  const sim: Sim = {
    track,
    body,
    crates,
    get phase() {
      return phase;
    },
    get trick() {
      return trick;
    },
    get size() {
      return size;
    },
    get canJump() {
      return phase === 'fly' && !trick && jumps > 0 && flown * TICK >= 0.15;
    },
    get thrown() {
      return thrown;
    },
    get flown() {
      return flown;
    },
    left,
    launch: (aim) => {
      if (phase !== 'wait') return;
      home();
      thrown++;
      rng = createRng(seedOf(`${track.id}:${thrown}`));
      letGo();
      setOff(body, aim);
      body.angularVelocity.x = between(-1, 1);
      body.angularVelocity.y = between(-1, 1);
      phase = 'fly';
      flown = 0;
      stillFor = 0;
      bounces = 0;
      lastUp = -BOUNCER_LETS_GO;
      jumps = 1;
      met.clear();
    },
    jump: () => {
      if (!sim.canJump) return false;
      jumps--;
      const { velocity: v } = body;
      const flat = Math.hypot(v.x, v.z);
      const more = Math.max(flat, 5) / (flat || 1);
      v.x = flat < 0.2 ? 5 : v.x * more;
      v.z *= more;
      v.y = 8.5;
      stillFor = 0;
      tell({ what: 'jump' });
      return true;
    },
    tick: () => {
      float();
      if (phase === 'wait') return;
      if (phase === 'fly') {
        flown++;
        if (trick) goOnWithTrick();
        else {
          surface();
          meetBeasts();
        }
      }
      world.step(TICK);
      if (throwsUp > 0) {
        throwUp(body, crates, track);
        sendOn();
        if (flown - lastUp > BOUNCER_LETS_GO)
          tell({ what: 'boing', bouncer: throwsUp - 1, count: ++bounces });
        lastUp = flown;
        throwsUp = 0;
      }
      loseCrates(isDown);
      if (phase === 'fly') {
        if (trick || !isOver()) return;
        phase = 'settle';
        settled = 0;
        hold();
        // He is on his way back by then, and in nobody's way.
        body.collisionFilterMask = 0;
        return;
      }
      settled += TICK;
      if (settled < SETTLE.least || (settled < SETTLE.most && restless())) return;
      loseCrates(isBeside);
      phase = 'wait';
      body.collisionFilterMask = FIXED | WOOD;
      home();
      for (const { body: one, goneIn } of crates) if (goneIn === null || ice) one.sleep();
      tell({ what: 'still' });
    },
    events: () => {
      const before = heard;
      heard = [];
      return before;
    },
    replay: (throws) => {
      for (const { aim, jumps: at } of throws) {
        sim.launch(aim);
        while (sim.phase !== 'wait') {
          if (at.includes(flown)) sim.jump();
          sim.tick();
        }
      }
      heard = [];
    },
  };
  return sim;
}

interface Contact {
  getImpactVelocityAlongNormal: () => number;
}

/** The way he will go: a point every few ticks, and what he meets first. */
export interface Way {
  points: Point[];
  hit: Hit | null;
}
const LONGEST_WAY = 4.5;
const POINT_EVERY = 4;

/**
 * Sees a throw ahead, over the crates as they stand now, to the first thing he meets; `past` its
 * bounces too, to a crate or an animal. The sim itself is left as it is.
 */
export function foresight(sim: Sim): (aim: Aim, past?: boolean) => Way {
  const { track } = sim;
  const { world, body, kinds, crate: wood } = court(track);
  sim.crates.forEach(({ body: { position, quaternion }, goneIn }, index) => {
    if (goneIn !== null && track.place !== 'ice') return;
    const half = CRATE / 2;
    const one = new Body({
      mass: 0,
      material: wood,
      shape: new Box(new Vec3(half, half, half)),
      collisionFilterGroup: WOOD,
    });
    one.position.copy(position);
    one.quaternion.copy(quaternion);
    kinds.set(one, { on: 'crate', index });
    world.addBody(one);
  });
  let met: { kind: Kind; hit: number } | null = null;
  let up = false;
  body.addEventListener('collide', (event: { body: Body; contact: Contact }) => {
    const kind = kinds.get(event.body);
    if (!kind || (met && met.kind.on === 'crate')) return;
    met = { kind, hit: Math.abs(event.contact.getImpactVelocityAlongNormal()) };
    if (kind.on === 'bouncer' && isOnTop(body, event.body)) up = true;
  });

  return (aim, past = false) => {
    body.type = Body.DYNAMIC;
    setOff(body, aim);
    const points: Point[] = [];
    const at = (): Point => ({ x: body.position.x, y: body.position.y, z: body.position.z });
    const ends = (hit: Hit | null): Way => ({ points: [...points, at()], hit });
    for (let tick = 1; tick * TICK < LONGEST_WAY; tick++) {
      const water = meetSurface(body, track);
      if (water && !past) return ends({ on: 'water', at: at() });
      const beast = track.beasts.findIndex((one) => touches(body.position, one));
      if (beast >= 0 && tick * TICK >= 0.1) return ends({ on: 'beast', index: beast, at: at() });
      met = null;
      up = false;
      world.step(TICK);
      if (up) throwUp(body, sim.crates, track);
      if (tick % POINT_EVERY === 0) points.push(at());
      // The stand he leaves still touches him at first.
      const { kind } = (met as { kind: Kind; hit: number } | null) ?? {};
      if (kind && kind.index >= 0 && (kind.on === 'crate' || !past))
        return ends({ on: kind.on, index: kind.index, at: at() });
      if (body.velocity.length() < 0.9) break;
    }
    return ends(null);
  };
}
