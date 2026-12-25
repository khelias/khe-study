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
import {
  CRATE,
  GRAVITY,
  RADIUS,
  REACH,
  SHORE,
  TICK,
  turnBetween,
  WATER,
  type Point,
} from './measures';
import {
  beginTrick,
  lob,
  turned,
  type Leave,
  type Near,
  type Trick,
  type TrickMoment,
} from './tricks';

/** The angle at which he is thrown. */
const RISE = 0.64;
const SPEED = { least: 5, more: 13.5 };

/** How hard he is pulled back, 0 to 1, and how far to the side, in radians. */
export interface Aim {
  pull: number;
  turn: number;
}
/** He is pulled back from the frog's mouth and let go, at a tick of the flight. */
export interface Again {
  at: number;
  aim: Aim;
}
/** What the child did: the aim, the ticks of the flight at which it tapped, and its pulls from a frog. */
export interface Throw {
  aim: Aim;
  taps: readonly number[];
  again?: readonly Again[];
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
  /** An animal has him, and he waits for the child: to be pulled back again, or for a tap. */
  readonly waits: 'pull' | 'tap' | null;
  readonly thrown: number;
  /** Crates still move. */
  readonly restless: boolean;
  left(): number;
  /** Throws him, from his stump or from the frog that has him. */
  launch(aim: Aim): void;
  /** A tap: he jumps, or the crane sends him off. */
  tap(): boolean;
  tick(): void;
  /** What has happened since it was last asked. */
  events(): SimEvent[];
  /**
   * Plays throws to their end at once, for a round the child comes back to. One left in a frog's mouth
   * waits there again.
   */
  replay(throws: readonly Throw[]): void;
  /** The ticks since the last throw. */
  readonly flown: number;
}

/** How heavy he is as he is thrown, and once an animal or a bouncer has sent him on: then more falls. */
const MASS = { thrown: 3.4, sent: 16 };
/** How he leaves a frog the child has not pulled him back from. */
const STRAIGHT: Aim = { pull: 0.4, turn: 0 };
/** Ticks he still flies after the last crate is down. */
const ENJOYED = 70;
/** Ticks before he can jump after he is thrown or sent on, so that one tap is not taken for two. */
const JUMPS_AFTER = 27;
const BALL = 1;
const FIXED = 2;
const WOOD = 4;
const FLOOR = 16;

/** Turns about every axis. */
const FREE = new Vec3(1, 1, 1);
const MOST_FLIGHT = 14;
/** Ticks after a throw before an animal can catch him. */
const CATCHES_AFTER = 9;
const SETTLE = { least: 0.7, most: 3 };
/** A bouncer sends him this far on the way he came, this high, in so many seconds. */
const UP = { ahead: 6.4, y: 6, seconds: 1.45 };
/** Ticks in which touching the bouncer again is still the same throw. */
const BOUNCER_LETS_GO = 20;
const OUT = { ahead: 32, back: -9, side: 17 };

/** The frog spits him out higher than his stump throws him. */
const FROG_RISE = 0.85;
const speedOf = ({ pull, turn }: Aim, rise = RISE): Vec3 => {
  const speed = SPEED.least + pull * SPEED.more;
  const flat = speed * Math.cos(rise);
  return new Vec3(flat * Math.cos(turn), speed * Math.sin(rise), flat * Math.sin(turn));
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

/** The one he is thrown from. */
const STUMP = { x: 0, z: 0, radius: 1.5 };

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
  const standHeight = (top: number) => top - WATER + 1;
  const post = (x: number, z: number, radius: number, top: number, index: number) => {
    const height = standHeight(top);
    const shape = new Cylinder(radius, radius, height, 20);
    fixed(shape, x, top - height / 2, z, { on: 'stand', index });
  };
  post(STUMP.x, STUMP.z, STUMP.radius, 0, -1);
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

/** A bouncer sends him high, on the way he came, as far from its middle each time. */
function throwUp(
  { position: at, velocity }: Body,
  { x: cx, z: cz }: Track['bouncers'][number],
  way: number,
  wind: number,
) {
  const to = { x: cx + Math.cos(way) * UP.ahead, y: UP.y, z: cz + Math.sin(way) * UP.ahead };
  const { x, y, z } = lob(at, to, UP.seconds, wind);
  velocity.set(x, y, z);
}

const touches = (at: Point, { x, z, beast }: Track['beasts'][number]): boolean => {
  const { reach, mid } = REACH[beast];
  return Math.hypot(at.x - x, at.y - (SHORE + mid), at.z - z) <= RADIUS + reach;
};

/** What only a ghost is asked. */
interface Seer {
  /** What he has met since it was last asked. */
  met(): Hit | null;
  /** Ready to be thrown again, wherever he is. */
  reset(): void;
  /** Sends him off as the animal of this number would. */
  leave(leave: Leave, beast: number): void;
}

/**
 * The field of a track. Made from another field it is its ghost: the crates stand as they do there and
 * do not move, for seeing a throw ahead.
 */
function makeSim(track: Track, ghostOf?: Sim): { sim: Sim; seer: Seer } {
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
    const like = ghostOf?.crates[index];
    const one = new Body({
      mass: like ? 0 : 0.32,
      material: wood,
      shape: new Box(new Vec3(CRATE / 2, CRATE / 2, CRATE / 2)),
      sleepSpeedLimit: 0.2,
      sleepTimeLimit: 0.4,
      linearDamping: 0.03,
      angularDamping: 0.08,
      collisionFilterGroup: WOOD,
    });
    one.position.set(x, y, z);
    if (like) {
      one.position.copy(like.body.position);
      one.quaternion.copy(like.body.quaternion);
    }
    kinds.set(one, { on: 'crate', index });
    if (!like || like.goneIn === null || ice) world.addBody(one);
    one.sleep();
    one.addEventListener('collide', (event: { contact: Contact }) => {
      const hit = Math.abs(event.contact.getImpactVelocityAlongNormal());
      if (hit > 1.3) tell({ what: 'knock', hit });
    });
    return { body: one, goneIn: like?.goneIn ?? null, low };
  });
  const wake = () =>
    crates.forEach(({ goneIn, body: one }) => goneIn === null && !ghostOf && one.wakeUp());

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
  let lastGone = 0;
  /** Ticks in the air since he was last sent on. */
  let aloft = 0;
  /** The way he goes, as a turn from straight ahead. */
  let way = 0;
  let touched: Hit | null = null;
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
    body.collisionFilterMask = FIXED | WOOD;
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
    if (kind && kind.index >= 0) {
      const { x, y, z } = body.position;
      touched ??= { on: kind.on, index: kind.index, at: { x, y, z } };
    }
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

  const nearest = (from: Point, to: number): Near | null => {
    const off = ({ way: one }: Near) => Math.abs(turnBetween(to, one));
    const seen = crates
      .filter(({ goneIn, body: { position }, low }) => goneIn === null && position.y > low)
      .map(({ body: { position: at } }) => ({
        way: Math.atan2(at.z - from.z, at.x - from.x),
        far: Math.hypot(at.z - from.z, at.x - from.x),
        y: at.y,
      }));
    if (seen.length === 0) return null;
    return seen.reduce((one, other) => (off(other) < off(one) ? other : one));
  };

  const surface = () => {
    const met = meetSurface(body, track);
    if (!met) return;
    const { hit } = met;
    const { x, y, z } = body.position;
    touched ??= { on: 'water', at: { x, y, z } };
    const speed = body.velocity.length();
    if (met.bounces) {
      tell({ what: 'splash', x, z, size: Math.min(1, hit / 12) });
      tell({ what: 'bounce', count: ++bounces, hit });
    } else if (!met.ice) {
      if (hit > 0.6) tell({ what: 'splash', x, z, size: Math.min(1, hit / 12) });
      stillFor += 0.25;
    } else if (speed > 3 && flown % 6 === 0) tell({ what: 'skid', x, z });
  };

  const meetBeasts = () => {
    // With all crates down there is nothing to help with.
    if (trick || flown < CATCHES_AFTER || left() === 0) return;
    const index = track.beasts.findIndex((one, i) => !met.has(i) && touches(body.position, one));
    if (index < 0) return;
    met.add(index);
    bounces++;
    hold();
    const { x, y, z } = body.position;
    touched ??= { on: 'beast', index, at: { x, y, z } };
    trick = beginTrick(track.beasts[index]!, index, { x, y, z }, way, { nearest, track });
  };
  /** From here on he is heavy, and the crates are awake for him. */
  const sendOn = () => {
    aloft = 0;
    weigh(body, MASS.sent);
    wake();
  };
  const leave = ({ at, speed }: Leave) => {
    letGo();
    sendOn();
    body.position.set(at.x, at.y, at.z);
    body.velocity.set(speed.x, speed.y, speed.z);
    trick = null;
    size = 1;
    stillFor = 0;
    jumps = Math.max(jumps, 1);
  };
  const goOnWithTrick = () => {
    if (!trick) return;
    const beast = trick.index;
    const { x, y, z } = body.position;
    const step = trick.tick(TICK);
    for (const moment of step.moments) tell({ what: 'trick', beast, moment });
    if (step.leaves) return leave(step.leaves);
    size = step.size;
    body.position.set(step.at.x, step.at.y, step.at.z);
    const push = (now: number, before: number) => ((now - before) / TICK) * 0.6;
    body.velocity.set(push(step.at.x, x), push(step.at.y, y), push(step.at.z, z));
    if (trick.beast === 'hedgehog') wake();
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
      lastGone = flown;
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
      for (const { x, z, radius } of [STUMP, ...track.stands]) {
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
      isCleared() ||
      aloft * TICK > MOST_FLIGHT ||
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

  /** Nothing is left to hit: he need not bounce on for long. */
  const isCleared = () => left() === 0 && flown - lastGone > ENJOYED;
  /** In the frog's mouth time stands still, as soon as the crates do. */
  const isHeld = () => trick?.waits === 'pull' && left() > 0 && !restless();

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
      return phase === 'fly' && !trick && jumps > 0 && aloft >= JUMPS_AFTER;
    },
    get waits() {
      return trick?.waits ?? null;
    },
    get thrown() {
      return thrown;
    },
    get restless() {
      return restless();
    },
    get flown() {
      return flown;
    },
    left,
    launch: (aim) => {
      if (trick?.waits === 'pull') {
        return trick.send(speedOf(aim, FROG_RISE));
      }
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
      aloft = 0;
      way = aim.turn;
      touched = null;
      stillFor = 0;
      bounces = 0;
      lastUp = -BOUNCER_LETS_GO;
      jumps = 1;
      met.clear();
    },
    tap: () => {
      if (trick?.waits === 'tap') {
        trick.send();
        return true;
      }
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
      if (!isHeld()) float();
      if (phase === 'wait' || isHeld()) return;
      // The last crate has fallen while an animal had him: nobody is asked for more.
      if (trick?.waits && left() === 0) {
        if (trick.waits === 'pull') sim.launch(STRAIGHT);
        else sim.tap();
      }
      if (phase === 'fly') {
        flown++;
        aloft++;
        const { x, z } = body.velocity;
        if (!trick && Math.hypot(x, z) > 1) way = Math.atan2(z, x);
        if (trick) goOnWithTrick();
        else {
          surface();
          meetBeasts();
        }
      }
      world.step(TICK);
      if (throwsUp > 0) {
        const bouncer = track.bouncers[throwsUp - 1]!;
        throwUp(body, bouncer, turned(way, nearest({ ...bouncer, y: 0 }, way)), track.wind);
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
      throws.forEach(({ aim, taps, again = [] }, i) => {
        sim.launch(aim);
        const pulls = [...again];
        while (sim.phase !== 'wait') {
          // Before the tap: a held flight stands at its tick until he is let go.
          if (pulls[0]?.at === flown && sim.waits === 'pull') sim.launch(pulls.shift()!.aim);
          else if (isHeld()) {
            if (i === throws.length - 1) return;
            sim.launch(STRAIGHT);
          }
          if (taps.includes(flown)) sim.tap();
          sim.tick();
        }
      });
      heard = [];
    },
  };
  const seer: Seer = {
    met: () => {
      const one = touched;
      touched = null;
      return one;
    },
    reset: () => {
      phase = 'wait';
      trick = null;
      heard = [];
      // The coming throw spins by its number, so the one that is seen ahead has the same.
      thrown = ghostOf?.thrown ?? thrown;
    },
    leave: (from, beast) => {
      seer.reset();
      home();
      phase = 'fly';
      flown = CATCHES_AFTER;
      touched = null;
      met.clear();
      met.add(beast);
      way = Math.atan2(from.speed.z, from.speed.x);
      leave(from);
    },
  };
  return { sim, seer };
}
export const createSim = (track: Track): Sim => makeSim(track).sim;

interface Contact {
  getImpactVelocityAlongNormal: () => number;
}

/** The way he will go: a point every few ticks, and what he meets first. */
export interface Way {
  points: Point[];
  /** How a helper sends him on: only the beginning, or all of it with the lamp. */
  on: Point[];
  hit: Hit | null;
  /** The crate he will hit, on his own or sent on by a helper. */
  crate: number | null;
}
const LONGEST_WAY = 4.5;
const POINT_EVERY = 4;
/**
 * Seconds of the way on that are seen without the lamp, and of the way in the wind; and after how many
 * ticks a way that swings is seen anew.
 */
const SEEN = { on: 0.42, whirl: 1.4, wind: 0.62, every: 5 };

export interface Foresight {
  /** The way of a throw, from the stump or from the frog that has him; `past` all of it, for the lamp. */
  thrown: (aim: Aim, past: boolean) => Way;
  /** The way the crane would send him now, to the first thing he meets. */
  sent: () => Way | null;
}

/** Sees a throw ahead, over the crates as they stand now. The sim itself is left as it is. */
export function foresight(real: Sim): Foresight {
  const { sim, seer } = makeSim(real.track, real);
  const windy = real.track.wind !== 0;
  const point = (): Point => {
    const { x, y, z } = sim.body.position;
    return { x, y, z };
  };
  const follow = (past: boolean, whole = past): Way => {
    const way: Way = { points: [point()], on: [], hit: null, crate: null };
    let line = way.points;
    /** Seconds since a helper sent him on. */
    let since = 0;
    for (let tick = 1; tick * TICK < LONGEST_WAY; tick++) {
      sim.tick();
      if (sim.phase !== 'fly') break;
      const hit = seer.met();
      if (hit?.on === 'beast' || hit?.on === 'bouncer') {
        if (line === way.on && !past) break;
        line.push(point());
        if (line === way.points) way.hit = hit;
        line = way.on;
      } else if (hit && (hit.on === 'crate' || !past)) {
        line.push(point());
        way.hit ??= hit;
        if (hit.on === 'crate') way.crate = hit.index;
        break;
      }
      // What the child is still to do is not told ahead.
      if (sim.waits) break;
      if (line === way.points) {
        if (windy && !whole && tick * TICK > SEEN.wind) break;
      } else if (!sim.trick || sim.trick.beast === 'hedgehog') {
        since += TICK;
        if (!past && since > (sim.trick ? SEEN.whirl : SEEN.on)) break;
      } else continue;
      if (tick % POINT_EVERY === 0) line.push(point());
    }
    return way;
  };
  /** The crane's last way: it is the same as long as the crane holds him at one crate. */
  let last: { way: Way; speed: Point; holds: boolean; at: number } | null = null;
  return {
    thrown: (aim, past) => {
      const { trick } = real;
      seer.reset();
      if (trick?.waits === 'pull') {
        seer.leave(trick.leaving(speedOf(aim, FROG_RISE)), trick.index);
      } else sim.launch(aim);
      return follow(past);
    },
    sent: () => {
      const { trick } = real;
      if (trick?.waits !== 'tap') return null;
      const { holds } = trick;
      const from = trick.leaving();
      const { x, y, z } = from.speed;
      if (last?.holds === holds) {
        const { speed, at } = last;
        if (holds ? speed.x === x && speed.y === y && speed.z === z : real.flown - at < SEEN.every)
          return last.way;
      }
      seer.leave(from, trick.index);
      const way = follow(false, true);
      // One he would only graze is not lit.
      last = {
        way: holds ? way : { ...way, crate: null },
        speed: from.speed,
        holds,
        at: real.flown,
      };
      return last.way;
    },
  };
}
