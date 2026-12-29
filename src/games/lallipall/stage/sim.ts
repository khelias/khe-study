/**
 * Lallipall's physics, without drawing. It moves in ticks of one length and by a series of chance that
 * belongs to the track, so the same throws always end the same way: a round left half-way is played
 * again from its throws alone, and a throw is as good on a slow phone as on a fast one.
 */
import { clamp } from '../../../utils/clamp';
import {
  Body,
  Box,
  ContactMaterial,
  Cylinder,
  Material,
  Plane,
  Quaternion,
  Sphere,
  Vec3,
  World,
  type Shape,
} from 'cannon-es';
import { createRng, seedOf } from '../../../engine/rng';
import type { Flyer } from '../../../engine/lallipall';
import type { Surprise, Track } from '../tracks';
import {
  BURRS,
  CHARGE,
  DART,
  dart,
  floats,
  GAINED_DART,
  GROWS,
  hopTo,
  rollsTo,
  shaken,
  SPLIT,
  splitSpeeds,
  STICKS,
  STUCK,
  type Dart,
} from './skills';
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
  along,
  beginTrick,
  lob,
  STEERS,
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
  /** Who was thrown, if not Lallipall; where one who stops the time was sent; how one who floats was steered. */
  who?: Flyer;
  points?: readonly { at: number; to: Point }[];
  steers?: readonly { at: number; side: number | null }[];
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
  /** It is down, once a crate; one that `broke` falls into nothing. */
  | { what: 'gone'; crate: number; left: number; x: number; z: number; broke?: true }
  /** It flies to pieces; one that was down already does so too, and is not counted again. */
  | { what: 'broke'; crate: number; at: Point; speed: Point }
  /** One with a question mark lets out what is in it. */
  | { what: 'opens'; holds: Surprise; at: Point }
  | { what: 'leaps' }
  | { what: 'jump' }
  | { what: 'smash'; wall: number; at: Point; way: number; speed: number }
  | { what: 'shake' }
  | { what: 'charge' }
  | { what: 'split' }
  | { what: 'stop' }
  | { what: 'dart' }
  | { what: 'float'; on: boolean }
  | { what: 'steer' }
  | { what: 'trick'; beast: number; moment: TrickMoment }
  | { what: 'gains'; who: Flyer }
  | { what: 'still' };

export type Wear = 'whole' | 'cracked' | 'broken';
export interface SimCrate {
  body: Body;
  /** It is in the water or down on the ice, since the throw of this number. */
  goneIn: number | null;
  /** Under this height it is off its stand. */
  low: number;
  /** On the burrs of the one who is thrown, or flung off them again. */
  held: 'stuck' | 'flung' | null;
  /** A broken one is there no more: nothing meets it and it is not drawn. */
  wear: Wear;
  /** What is still in it. */
  holds: Surprise | null;
}

/** A frog on its way from one crate to the next. */
interface Leaper {
  from: Point;
  to: Point;
  crate: number | null;
  leaps: number;
  time: number;
}
/** Where it is, and which way it looks. */
const leapAt = ({ from, to, time }: Leaper): Point & { way: number } => {
  const k = Math.min(1, time / LEAPS.seconds);
  return {
    x: from.x + (to.x - from.x) * k,
    y: from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * LEAPS.high,
    z: from.z + (to.z - from.z) * k,
    way: Math.atan2(to.z - from.z, to.x - from.x),
  };
};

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
  /** How far the crates on his burrs have made him grow. */
  readonly grown: number;
  /** Who is thrown. */
  readonly who: Flyer;
  /** A touch does something now: he jumps, or does what he alone can. */
  readonly canTouch: boolean;
  /** The two smaller balls beside him once he has split. */
  readonly balls: readonly Body[];
  /** What has come out of the crates with a question mark: little balls, and frogs that leap. */
  readonly little: readonly Body[];
  readonly frogs: readonly (Point & { way: number })[];
  /** Walls that lie broken. */
  readonly broken: readonly boolean[];
  /** She floats, and how she is steered, -1 to 1. */
  readonly floating: number | null;
  /** The touch would do the most just now. */
  readonly touchIsBest: boolean;
  /** He goes head first. */
  readonly charging: boolean;
  readonly darts: Dart;
  /** He has a skill from a friend that one touch sets off at any time, and has not used it. */
  readonly fresh: boolean;
  /**
   * He waits for the child: an animal has him, to be pulled back again or for a tap, or he has stopped
   * the time and is to be shown where to go.
   */
  readonly waits: 'pull' | 'tap' | 'point' | null;
  readonly thrown: number;
  /** Crates still move. */
  readonly restless: boolean;
  left(): number;
  /** Throws him, from his stump or from the frog that has him. */
  launch(aim: Aim, who?: Flyer): void;
  /** A tap: he jumps, or the crane sends him off. */
  tap(): boolean;
  /** Time goes on, and he darts there. */
  point(to: Point): void;
  /** She floats and turns to a side; `null` lets her fall again. */
  steer(side: number | null): void;
  /** What the child has done by now, for playing it again. */
  made(): readonly Throw[];
  tick(): void;
  /** What has happened since it was last asked. */
  events(): SimEvent[];
  /**
   * Plays throws to their end at once, for a round the child comes back to. One left in a frog's mouth,
   * or with the time stopped, waits there again.
   */
  replay(throws: readonly Throw[]): void;
  /** Others stand on the track from the next throw on; the crates stay as they are. */
  restand(beasts: Track['beasts']): void;
  /** The ticks since the last throw. */
  readonly flown: number;
}

/** How heavy he is as he is thrown, and once an animal or a bouncer has sent him on: then more falls. */
const MASS = { thrown: 3.4, sent: 16 };
/**
 * How hard a knock cracks a crate and breaks it, as speed times weight: a plain throw only cracks, and one an
 * animal or a friend has sent on breaks. Crates that knock each other weigh so much more than they do.
 */
const WEAR = { cracks: 24, breaks: 90, cracked: 60, crate: 6 };
/** He goes on through one that breaks, a little slower; those by it fly apart, and along with him. */
const BURST = { through: 0.9, near: 1.7, apart: 5, along: 0.35, up: 1 };
/** How he leaves a frog the child has not pulled him back from. */
const STRAIGHT: Aim = { pull: 0.4, turn: 0 };
/** Ticks he still flies after the last crate is down. */
const ENJOYED = 70;
/** Ticks before he can jump after he is thrown or sent on, so that one tap is not taken for two. */
const JUMPS_AFTER = 27;
/** The same with a skill from a friend on the track, when the child is told to touch at once. */
const GAINED_AFTER = 8;
/** What he stamps apart as he comes down from a leap of the hare's. */
const STAMP = { near: 2.4, apart: 7, up: 1.5 };
/** Little balls: this many, so large, heavy and long there, each off to a crate that stands so near. */
export const LITTLE = { count: 5, radius: 0.36, mass: 3, seconds: 3, near: 5 };
/** How near a spring throws the crates apart, and how hard. */
const SPRING = { near: 3.2, apart: 6, up: 7.5 };
/** The frog leaps on so many crates that stand, one after the other. */
const LEAPS = { count: 3, seconds: 0.42, high: 1.9 };
/** Half of how thick a wall is. */
const WALL = 0.55;
const BALL = 1;
const FIXED = 2;
const WOOD = 4;
const FLOOR = 16;

/** Turns about every axis. */
const FREE = new Vec3(1, 1, 1);
const MOST_FLIGHT = 14;
/** Seconds of being slow after which a throw is over. */
const RESTED = 0.6;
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
export const cratesOf = ({ stands }: Track): (Point & { low: number; holds: Surprise | null })[] =>
  stands.flatMap(({ x, z, top, rows, holds }) =>
    rows
      .flatMap((count, row) =>
        Array.from({ length: count }, (_, i) => ({
          x,
          y: top + CRATE / 2 + row * (CRATE + 0.002),
          z: z + (i - (count - 1) / 2) * (CRATE + 0.03),
          low: top + CRATE / 2 - 0.19,
        })),
      )
      .map((one, i) => ({ ...one, holds: holds?.crate === i ? holds.what : null })),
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
  const body = rubberBall(RADIUS, MASS.thrown, ball);
  world.addBody(body);
  const fixed = (shape: Shape, x: number, y: number, z: number, kind: Kind) => {
    const one = new Body({ mass: 0, material: ground, shape, collisionFilterGroup: FIXED });
    one.position.set(x, y, z);
    kinds.set(one, kind);
    world.addBody(one);
    return one;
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
  const walls = track.walls.map(({ x, z, half, top }, index) => {
    const height = top - WATER + 1;
    const shape = new Box(new Vec3(WALL, height / 2, half));
    return fixed(shape, x, top - height / 2, z, { on: 'wall', index });
  });
  return { world, body, kinds, ground, crate, ball, walls };
}

/** A ball that is thrown, on its own or as one of three. */
const rubberBall = (radius: number, mass: number, material: Material) =>
  new Body({
    mass,
    material,
    shape: new Sphere(radius),
    linearDamping: 0.02,
    angularDamping: 0.15,
    allowSleep: false,
    collisionFilterGroup: BALL,
    collisionFilterMask: FIXED | WOOD,
  });
const isOut = ({ position: { x, z } }: Body) =>
  x > OUT.ahead || x < OUT.back || Math.abs(z) > OUT.side;

/** What water, ice and wind do with him in one tick; how hard he hit them, if he did. */
function meetSurface(
  { position: at, velocity: v, angularVelocity: turns }: Body,
  track: Track,
  radius = RADIUS,
) {
  const ice = track.place === 'ice';
  const low = ice ? WATER + radius : WATER + radius * 0.62;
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
/** How far a point is from a wall. */
const offWall = (at: Point, { x, z, half, top }: Track['walls'][number]) =>
  Math.hypot(
    Math.max(0, Math.abs(at.x - x) - WALL),
    Math.max(0, Math.abs(at.z - z) - half),
    Math.max(0, at.y - top),
  );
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

const touches = (at: Point, radius: number, { x, z, beast }: Track['beasts'][number]): boolean => {
  const { reach, mid } = REACH[beast];
  return Math.hypot(at.x - x, at.y - (SHORE + mid), at.z - z) <= radius + reach;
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
function makeSim(laid: Track, ghostOf?: Sim): { sim: Sim; seer: Seer } {
  /** Its own, since others may come to stand on it. */
  const track = { ...laid };
  const { world, body, kinds, ground, crate: wood, ball: rubber, walls } = court(track);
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

  /** The hardest knock each crate has had in this step of the world. */
  const knocks = new Map<number, { force: number; by: Body; came: Vec3 }>();
  const crates: SimCrate[] = cratesOf(track).map(({ x, y, z, low, holds }, index) => {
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
    if (like?.wear !== 'broken' && (!like || like.goneIn === null || ice)) world.addBody(one);
    one.sleep();
    one.addEventListener('collide', (event: { body: Body; contact: Contact }) => {
      const hit = Math.abs(event.contact.getImpactVelocityAlongNormal());
      if (hit > 1.3) tell({ what: 'knock', hit });
      // What is seen ahead stands as it does there.
      if (ghostOf) return;
      const isHis = event.body.collisionFilterGroup === BALL;
      const force = hit * (isHis ? event.body.mass : WEAR.crate);
      if (force < WEAR.cracks || force <= (knocks.get(index)?.force ?? 0)) return;
      knocks.set(index, { force, by: event.body, came: event.body.velocity.clone() });
    });
    return {
      body: one,
      goneIn: like?.goneIn ?? null,
      low,
      held: null,
      wear: like?.wear ?? 'whole',
      holds: ghostOf ? null : holds,
    };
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

  // What each of the friends does by himself; none of it is ever on for Lallipall.
  let who: Flyer = 'lalli';
  let frozen = false;
  let floating: number | null = null;
  let chargedAt = -Infinity;
  let mainIsOver = false;
  let grown = 1;
  /** Leaps that are left to him from the hare, and that he has come down for the next. */
  let hops = 0;
  let lands = false;
  /** The tick at which a crate last stuck to him. */
  let stuckAt = 0;
  /** How far he may still turn by himself as he rolls. */
  let turnLeft = 0;
  /** Large, he has met a stand that he rolls over. */
  let climbs = false;
  let climbedAt = -Infinity;
  /** He has the skill from a friend on the track, and nobody aims for him. */
  let gained = false;
  let small: { body: Body; stillFor: number; over: boolean }[] = [];
  /** What has come out of the crates with a question mark, and the seconds the little balls stay. */
  let little: Body[] = [];
  let rolls = 0;
  let frogs: Leaper[] = [];
  const offsets = new Map<SimCrate, Vec3>();
  const broken = track.walls.map((_, i) => ghostOf?.broken[i] ?? false);
  broken.forEach((is, i) => is && world.removeBody(walls[i]!));
  let log: Throw[] = [];
  const note = (more: (last: Throw) => Partial<Throw>) => {
    const last = log[log.length - 1];
    if (last) log = [...log.slice(0, -1), { ...last, ...more(last) }];
  };
  const resize = (radius: number) => {
    (body.shapes[0] as Sphere).radius = radius;
    body.updateBoundingRadius();
    body.aabbNeedsUpdate = true;
  };
  const radius = () => RADIUS * grown;
  const heavy = () => MASS.sent * (1 + ((grown - 1) / GROWS.size) * GROWS.mass);
  const growTo = (to: number) => {
    grown = to;
    resize(radius());
  };
  const charging = () => (flown - chargedAt) * TICK < CHARGE.seconds;
  /** By himself, unless he charges or floats. */
  const isRolling = () =>
    offsets.size > 0 && flown - stuckAt < STUCK.rolls && floating === null && !charging();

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
    for (const { body: one } of small) world.removeBody(one);
    small = [];
    mainIsOver = false;
    hops = 0;
    climbedAt = -Infinity;
    growTo(1);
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
    if (kind?.on === 'stand') {
      const top = track.stands[kind.index]?.top ?? 0;
      if (hops > 0) lands ||= body.position.y > top + 0.3;
      else if (isRolling()) {
        climbs = true;
        if (body.position.y > top - 0.2) climbedAt = flown;
      }
    } else if (hops > 0 && kind?.on === 'crate') lands ||= isOnTop(body, event.body);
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

  /** Large as he is, he rolls and does not bounce, and nothing slows him. */
  const rollOn = (up = body.velocity.y * 0.4) => {
    const { velocity: v } = body;
    const flat = Math.max(GROWS.rolls, Math.hypot(v.x, v.z));
    const turn = rollsTo(body.position, way, standing(), turnLeft);
    way += turn;
    turnLeft -= Math.abs(turn);
    v.set(Math.cos(way) * flat, up, Math.sin(way) * flat);
  };
  /** The edge he climbs does not send him back. */
  const keepOn = () => {
    const { velocity: v } = body;
    v.set(Math.cos(way) * GROWS.rolls, clamp(v.y, 0, 2), Math.sin(way) * GROWS.rolls);
  };
  const surface = () => {
    const met = meetSurface(body, track, radius());
    if (!met) return;
    if (hops > 0) lands = true;
    else if (isRolling()) rollOn();
    const { hit } = met;
    const { x, y, z } = body.position;
    touched ??= { on: 'water', at: { x, y, z } };
    const speed = body.velocity.length();
    if (met.bounces) {
      tell({ what: 'splash', x, z, size: Math.min(1, hit / 12) });
      tell({ what: 'bounce', count: ++bounces, hit });
    } else if (!met.ice) {
      if (hit > 0.6) tell({ what: 'splash', x, z, size: Math.min(1, hit / 12) });
      if (!isRolling()) stillFor += 0.25;
    } else if (speed > 3 && flown % 6 === 0) tell({ what: 'skid', x, z });
  };

  const meetBeasts = () => {
    // With all crates down there is nothing to help with.
    if (trick || flown < CATCHES_AFTER || left() === 0) return;
    const index = track.beasts.findIndex(
      (one, i) => !met.has(i) && touches(body.position, radius(), one),
    );
    if (index < 0) return;
    met.add(index);
    hops = 0;
    chargedAt = -Infinity;
    bounces++;
    hold();
    const { x, y, z } = body.position;
    touched ??= { on: 'beast', index, at: { x, y, z } };
    trick = beginTrick(track.beasts[index]!, index, { x, y, z }, way, { nearest, track });
  };
  /** From here on he is heavy, and the crates are awake for him. */
  const sendOn = () => {
    aloft = 0;
    weigh(body, heavy());
    wake();
  };
  /** Up again and on to the next heap; what he came down on falls apart, on the way he goes. */
  const hop = () => {
    hops--;
    const under = along(body.position, way, -0.7, body.position.y - radius() - CRATE);
    // Ahead of time nothing moves but him.
    if (!ghostOf) burst(under, STAMP);
    const { x, y, z } = hopTo(
      body.position,
      way,
      standing(),
      track.wind,
      radius(),
      Math.min(turnLeft, STEERS * 1.5),
    );
    body.velocity.set(x, y, z);
    const to = Math.atan2(z, x);
    turnLeft = Math.max(0, turnLeft - Math.abs(turnBetween(way, to)));
    way = to;
    stillFor = 0;
    sendOn();
  };
  const leave = ({ at, speed, hops: leaps = 0 }: Leave) => {
    letGo();
    sendOn();
    body.position.set(at.x, at.y, at.z);
    body.velocity.set(speed.x, speed.y, speed.z);
    trick = null;
    size = 1;
    stillFor = 0;
    jumps = Math.max(jumps, 1);
    turnLeft = STEERS * 2.5;
    hops = leaps;
    if (hops > 0) hop();
  };

  /** The crates that stand, for those who take aim at them by themselves. */
  const standing = (): Point[] =>
    crates
      .filter(
        ({ goneIn, body: { position, velocity }, low }) =>
          goneIn === null && position.y > low - 0.1 && velocity.length() < 1.5,
      )
      .map(({ body: { position: at } }) => ({ x: at.x, y: at.y, z: at.z }));

  /**
   * The world knows who touched whom by their places in its list, and those move up when one leaves: the next
   * crate he meets would pass for one he touches already, and not be hit. So it forgets them.
   */
  const takeOut = (one: Body) => {
    world.removeBody(one);
    world.collisionMatrix.reset();
  };
  const lose = (crate: SimCrate, index: number, broke?: true) => {
    const { x, z } = crate.body.position;
    crate.goneIn = thrown;
    lastGone = flown;
    tell({ what: 'gone', crate: index, left: left(), x, z, ...(broke && { broke }) });
    // Not one that he carries off: that one opens where it is flung to.
    if (crate.holds && crate.held !== 'stuck') shatter(crate, index);
  };
  /** Crates he comes near to stay on his burrs, as many as there are of them. */
  const stick = () => {
    const { position: at } = body;
    crates.forEach((crate, index) => {
      if (offsets.size >= BURRS || crate.goneIn !== null) return;
      const { position } = crate.body;
      if (position.distanceTo(at) > radius() + STICKS) return;
      // Seen ahead, he only comes to it.
      if (ghostOf) {
        touched ??= { on: 'crate', index, at: { x: at.x, y: at.y, z: at.z } };
        return;
      }
      wake();
      // Each on a burr of its own, round him where the player sees it.
      const turn = Math.PI / 4 + (offsets.size * Math.PI * 2) / BURRS;
      offsets.set(crate, new Vec3(-0.3, Math.sin(turn), Math.cos(turn)));
      crate.held = 'stuck';
      stuckAt = flown;
      if (offsets.size === 1) turnLeft = STEERS;
      takeOut(crate.body);
      lose(crate, index);
    });
  };
  /** He grows only as far as he touches neither a wall nor a stand. */
  const hasRoom = (to: number): boolean => {
    const { x, y, z } = body.position;
    return (
      track.walls.every((one, i) => broken[i] || offWall(body.position, one) > to) &&
      track.stands.every(
        (one) =>
          Math.hypot(
            Math.max(0, Math.hypot(x - one.x, z - one.z) - one.radius),
            Math.max(0, y - one.top),
          ) > to,
      )
    );
  };
  const grow = () => {
    const to = Math.min(1 + offsets.size * GROWS.size, grown + GROWS.speed * TICK);
    if (to <= grown || !hasRoom(RADIUS * to)) return;
    growTo(to);
    weigh(body, heavy());
  };
  /** Those on the burrs go round with him, as he is seen to roll. */
  const carry = () => {
    if (offsets.size === 0) return;
    if (phase === 'fly' && !trick) grow();
    const turns = new Quaternion();
    turns.setFromAxisAngle(new Vec3(1, 0, 0), Math.min(body.velocity.length(), 14) * TICK * 0.75);
    for (const [{ body: one }, off] of offsets) {
      turns.vmult(off, off);
      turns.mult(one.quaternion, one.quaternion);
      body.position.addScaledVector(radius() + CRATE * 0.42, off, one.position);
    }
  };
  const fling = (speeds: readonly Point[]) => {
    [...offsets.keys()].forEach((crate, i) => {
      const { body: one } = crate;
      const speed = speeds[i % speeds.length]!;
      crate.held = 'flung';
      // Not into the way of the one it leaves.
      one.collisionFilterMask = FIXED | WOOD | FLOOR;
      one.mass = 2.4;
      one.updateMassProperties();
      one.velocity.set(speed.x, speed.y, speed.z);
      one.angularVelocity.set(3, 2, -4);
      world.addBody(one);
      one.wakeUp();
    });
    offsets.clear();
    growTo(1);
  };
  const shakeOff = () => {
    const froms = [...offsets.keys()].map(({ body: { position } }) => position);
    fling(shaken(froms, way, gained ? [] : standing(), track.wind));
    wake();
  };
  /** One that was flung off, or any of them, is not in the water yet. */
  const falls = (crate?: SimCrate): boolean =>
    crate ? !ice && crate.held === 'flung' : crates.some((one) => falls(one));
  const sink = (crate: SimCrate, index: number) => {
    crate.held = null;
    takeOut(crate.body);
    if (crate.holds) shatter(crate, index);
  };
  /** One flung off that has come down: it floats, or lies where it is and slips off a stand it lies on. */
  const settleFlung = () => {
    for (const [index, crate] of crates.entries()) {
      const { body: one, held } = crate;
      if (held !== 'flung') continue;
      if (!ice && one.position.y < WATER + 0.1) {
        tell({ what: 'splash', x: one.position.x, z: one.position.z, size: 0.4 });
        sink(crate, index);
      } else if (one.velocity.length() < 0.4 && one.position.y > WATER + CRATE) {
        one.collisionFilterMask = FLOOR;
        one.wakeUp();
      }
    }
  };
  /** The helmet goes through a wall, and he loses some of his speed on it. */
  const smash = () => {
    const { position: at, velocity: v } = body;
    track.walls.forEach((one, wall) => {
      if (broken[wall]) return;
      const speed = v.length();
      if (offWall(at, one) > radius() + speed * TICK * 1.5 + 0.03) return;
      const { x: ax, y, z: az } = at;
      touched ??= { on: 'wall', index: wall, at: { x: ax, y, z: az } };
      broken[wall] = true;
      world.removeBody(walls[wall]!);
      if (!charging()) v.scale(0.72, v);
      // Heavy enough for what stands behind it.
      weigh(body, heavy());
      wake();
      tell({ what: 'smash', wall, at: { x: ax, y, z: az }, way, speed });
    });
  };
  /** Where he splits: three balls instead of one, each the way it will go. */
  const split = () => {
    if (offsets.size > 0) shakeOff();
    const [middle, ...sides] = splitSpeeds(
      body.position,
      body.velocity,
      way,
      gained ? [] : standing(),
      track.wind,
    );
    resize(SPLIT.radius);
    weigh(body, MASS.sent / 2);
    small = sides.map((speed) => {
      const one = rubberBall(SPLIT.radius, MASS.sent / 2, rubber);
      one.position.copy(body.position);
      one.velocity.set(speed.x, speed.y, speed.z);
      one.addEventListener('collide', (event: { body: Body; contact: Contact }) => {
        const hit = Math.abs(event.contact.getImpactVelocityAlongNormal());
        const isCrate = kinds.get(event.body)?.on === 'crate';
        if (isCrate) wake();
        if (hit > 3) tell(isCrate ? { what: 'slam', hit } : { what: 'bounce', count: 3, hit });
      });
      world.addBody(one);
      return { body: one, stillFor: 0, over: false };
    });
    body.velocity.set(middle!.x, middle!.y, middle!.z);
  };
  const isSlow = ({ velocity }: Body) => velocity.length() < (ice ? 1.6 : 0.9);
  /** It stays where it is, in nobody's way. */
  const stop = (one: (typeof small)[number]) => {
    one.over = true;
    one.body.type = Body.KINEMATIC;
    one.body.velocity.setZero();
    one.body.angularVelocity.setZero();
    one.body.collisionFilterMask = 0;
  };
  const rollSmall = () => {
    for (const one of small) {
      if (one.over) continue;
      const met = meetSurface(one.body, track, SPLIT.radius);
      const { position: at } = one.body;
      if (met && met.hit > 0.6)
        tell({ what: 'splash', x: at.x, z: at.z, size: Math.min(1, met.hit / 14) });
      if (isSlow(one.body)) one.stillFor += TICK;
      if (met && !met.bounces && !ice) one.stillFor += 0.25;
      if (one.stillFor > RESTED || isOut(one.body)) stop(one);
    }
  };
  /** What the one who flies does by himself in a tick. */
  const flyOwnWay = () => {
    const { position: at, velocity: v } = body;
    if (who === 'krastu') stick();
    if (who === 'nunnu') {
      smash();
      if (charging()) v.y += GRAVITY * TICK * 0.9;
    }
    rollSmall();
    if (floating !== null) {
      const speed = floats({ x: at.x, y: at.y, z: at.z }, v, way, floating, standing());
      v.set(speed.x, speed.y, speed.z);
      way = Math.atan2(speed.z, speed.x);
    }
  };
  /** Each has one touch in a flight that does what he alone can; true when it did. */
  const doOwnSkill = (): boolean => {
    const { velocity: v } = body;
    if (who === 'krastu') {
      tell({ what: 'shake' });
      shakeOff();
      weigh(body, MASS.sent);
      v.y = Math.max(v.y, 5);
      return true;
    }
    if (who === 'liisu') return false;
    jumps--;
    stillFor = 0;
    if (who === 'nunnu') {
      chargedAt = flown;
      // From a friend's head he is high up, so he goes down into what stands there.
      v.set(Math.cos(way) * CHARGE.speed, gained ? -4 : 0.6, Math.sin(way) * CHARGE.speed);
      weigh(body, heavy());
      tell({ what: 'charge' });
    } else if (who === 'ossu') {
      tell({ what: 'split' });
      split();
    } else if (who === 'muki') {
      frozen = true;
      tell({ what: 'stop' });
    }
    return true;
  };
  const goOnWithTrick = () => {
    if (!trick) return;
    // An animal that has him takes none of the time he rolls.
    stuckAt++;
    const beast = trick.index;
    const { x, y, z } = body.position;
    const step = trick.tick(TICK);
    for (const moment of step.moments) tell({ what: 'trick', beast, moment });
    if (step.leaves) {
      leave(step.leaves);
      const { gives } = track.beasts[beast]!;
      if (!gives) return;
      who = gives;
      gained = true;
      jumps = 1;
      chargedAt = -Infinity;
      tell({ what: 'gains', who });
      return;
    }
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
      if (one.goneIn !== null || !isLost(one)) return;
      // In the water it floats on by itself and is in nobody's way.
      if (!ice) takeOut(one.body);
      lose(one, index);
    });
  };
  /** It flies to pieces, throws those by it apart, and lets out what was in it. */
  const shatter = (crate: SimCrate, index: number, knock?: { by: Body; came: Vec3 }) => {
    const { position, velocity } = crate.body;
    const at = { x: position.x, y: position.y, z: position.z };
    const { holds } = crate;
    crate.wear = 'broken';
    crate.held = null;
    crate.holds = null;
    takeOut(crate.body);
    wake();
    // Those by it have to come to rest again.
    settled = 0;
    const his = knock?.by.collisionFilterGroup === BALL ? knock : null;
    if (his) his.came.scale(BURST.through, his.by.velocity);
    burst(at, BURST, his?.came);
    tell({
      what: 'broke',
      crate: index,
      at,
      speed: { x: velocity.x, y: velocity.y, z: velocity.z },
    });
    if (crate.goneIn === null) lose(crate, index, true);
    if (holds) open(holds, at);
  };
  /** Those that stand near fly away from there, and along with him who came through. */
  const burst = (
    at: Point,
    { near, apart, up, along = 0 }: { near: number; apart: number; up: number; along?: number },
    came: Point = { x: 0, y: 0, z: 0 },
  ) => {
    for (const { body: one, goneIn, wear } of crates) {
      const { x, y, z } = one.position;
      if (goneIn !== null || wear === 'broken') continue;
      if (Math.hypot(x - at.x, y - at.y, z - at.z) > near) continue;
      const flat = Math.max(0.3, Math.hypot(x - at.x, z - at.z));
      one.velocity.x += ((x - at.x) / flat) * apart + came.x * along;
      one.velocity.z += ((z - at.z) / flat) * apart + came.z * along;
      one.velocity.y += up;
    }
  };
  const open = (holds: Surprise, at: Point) => {
    tell({ what: 'opens', holds, at });
    if (holds === 'spring') burst(at, SPRING);
    else if (holds === 'frog') frogs.push(leapOn(at, 0));
    else {
      const goals = standing().filter(({ x, z }) => Math.hypot(x - at.x, z - at.z) < LITTLE.near);
      rolls = LITTLE.seconds;
      for (let i = 0; i < LITTLE.count; i++) {
        const turn = (i / LITTLE.count) * Math.PI * 2 + between(-0.3, 0.3);
        const from = {
          x: at.x + Math.cos(turn) * 0.4,
          y: at.y + 0.2,
          z: at.z + Math.sin(turn) * 0.4,
        };
        const goal = goals[Math.floor(rng() * goals.length)];
        const one = rubberBall(LITTLE.radius, LITTLE.mass, rubber);
        const { x, y, z } = goal
          ? lob(from, goal, between(0.5, 0.75), track.wind)
          : { x: Math.cos(turn) * 5, y: between(6, 8), z: Math.sin(turn) * 5 };
        one.position.set(from.x, from.y, from.z);
        one.velocity.set(x, y, z);
        world.addBody(one);
        little.push(one);
      }
    }
  };
  const topOf = ({ body: { position: at } }: SimCrate): Point => ({
    x: at.x,
    y: at.y + CRATE / 2,
    z: at.z,
  });
  /** Its next leap: onto the nearest crate that stands, or away into the water. */
  const leapOn = (from: Point, leaps: number): Leaper => {
    const far = ({ x, y, z }: Point) => Math.hypot(x - from.x, y - from.y, z - from.z);
    const goals = leaps < LEAPS.count ? crates.filter(({ goneIn }) => goneIn === null) : [];
    const [next] = goals.sort((a, b) => far(a.body.position) - far(b.body.position));
    if (!next) {
      const to = { x: from.x + 2.2, y: WATER, z: from.z + (from.z < 0 ? -2.2 : 2.2) };
      return { from, to, crate: null, leaps, time: 0 };
    }
    return { from, to: topOf(next), crate: crates.indexOf(next), leaps: leaps + 1, time: 0 };
  };
  const goOnWithSurprises = () => {
    for (const one of little) meetSurface(one, track, LITTLE.radius);
    if (little.length > 0 && (rolls -= TICK) <= 0) {
      little.forEach(takeOut);
      little = [];
    }
    frogs = frogs.flatMap((frog) => {
      const time = frog.time + TICK;
      const goal = frog.crate === null ? null : crates[frog.crate]!;
      // It goes where the crate goes, for as long as that stands.
      const to = goal?.goneIn === null ? topOf(goal) : frog.to;
      if (time < LEAPS.seconds) return [{ ...frog, to, time }];
      tell({ what: 'leaps' });
      if (frog.crate === null || !goal) {
        tell({ what: 'splash', x: to.x, z: to.z, size: 0.5 });
        return [];
      }
      if (goal.goneIn === null) shatter(goal, frog.crate);
      return [leapOn(to, frog.leaps)];
    });
  };
  /** The next throw waits until all that came out is gone. */
  const isBusy = () => little.length > 0 || frogs.length > 0;
  /** After the world has moved, since nothing may leave it before; in the order of the crates. */
  const wearDown = () => {
    if (knocks.size === 0) return;
    const hard = [...knocks].sort(([a], [b]) => a - b);
    knocks.clear();
    for (const [index, knock] of hard) {
      const crate = crates[index]!;
      if (crate.wear === 'broken') continue;
      if (crate.holds || knock.force >= (crate.wear === 'cracked' ? WEAR.cracked : WEAR.breaks))
        shatter(crate, index, knock);
      else crate.wear = 'cracked';
    }
  };
  const float = () => {
    if (ice) return;
    for (const { body: one, goneIn, held, wear } of crates) {
      if (goneIn === null || held || wear === 'broken') continue;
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

  /** With three of them all have to come to rest. */
  const isOver = (): boolean => {
    mainIsOver ||= isMainOver();
    return mainIsOver && (small.every(({ over }) => over) || isCleared());
  };
  const isMainOver = (): boolean => {
    if (isSlow(body)) stillFor += TICK;
    return stillFor > RESTED || isCleared() || aloft * TICK > MOST_FLIGHT || isOut(body);
  };
  const restless = (): boolean =>
    crates.some(
      ({ body: one, goneIn, wear }) =>
        (goneIn === null || ice) &&
        wear !== 'broken' &&
        one.sleepState !== Body.SLEEPING &&
        one.velocity.length() > 0.12,
    );

  /** Nothing is left to hit: he need not bounce on for long. */
  const isCleared = () => left() === 0 && flown - lastGone > ENJOYED;
  /** In the frog's mouth time stands still, as soon as the crates do. */
  const isHeld = () =>
    frozen || (trick?.waits === 'pull' && left() > 0 && !restless() && !isBusy());

  /** With no burr left, or no more crates come on them. */
  const isFull = () =>
    offsets.size === BURRS || (offsets.size > 0 && flown - stuckAt > STUCK.shaken);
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
    get grown() {
      return grown;
    },
    get who() {
      return who;
    },
    get canTouch() {
      // With the last crate down there is nothing left to do it for.
      if (phase !== 'fly' || trick || frozen || floating !== null || left() === 0) return false;
      // The hare's leaps are not cut short.
      if (hops > 0) return false;
      if (who === 'krastu') return isFull();
      return (
        aloft >= (gained ? GAINED_AFTER : who === 'ossu' ? 14 : JUMPS_AFTER) &&
        (jumps > 0 || who === 'liisu')
      );
    },
    get balls() {
      return small.map(({ body: one }) => one);
    },
    get little() {
      return little;
    },
    get frogs() {
      return frogs.map(leapAt);
    },
    broken,
    get floating() {
      return floating;
    },
    get touchIsBest() {
      // Near the top of his way, or with crates on his burrs.
      return sim.canTouch && (gained || who === 'krastu' || body.velocity.y < 1.5);
    },
    get charging() {
      return charging();
    },
    get darts() {
      return gained ? GAINED_DART : DART;
    },
    get fresh() {
      return (
        phase === 'fly' && gained && jumps > 0 && hops === 0 && who !== 'liisu' && who !== 'krastu'
      );
    },
    get waits() {
      return frozen ? 'point' : (trick?.waits ?? null);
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
    launch: (aim, thrownOne = 'lalli') => {
      if (trick?.waits === 'pull') {
        note(({ again = [] }) => ({ again: [...again, { at: flown, aim }] }));
        return trick.send(speedOf(aim, FROG_RISE));
      }
      if (phase !== 'wait') return;
      home();
      who = thrownOne;
      log = [...log, { aim, taps: [], who }];
      frozen = false;
      floating = null;
      gained = false;
      chargedAt = -Infinity;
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
        note(({ taps }) => ({ taps: [...taps, flown] }));
        trick.send();
        return true;
      }
      if (!sim.canTouch) return false;
      note(({ taps }) => ({ taps: [...taps, flown] }));
      if (who !== 'lalli') return doOwnSkill();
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
    point: (to) => {
      if (!frozen) return;
      note(({ points = [] }) => ({ points: [...points, { at: flown, to }] }));
      frozen = false;
      const { x, y, z } = dart(body.position, to, track.wind, sim.darts);
      body.velocity.set(x, y, z);
      way = Math.atan2(z, x);
      sendOn();
      tell({ what: 'dart' });
    },
    steer: (side) => {
      if (who !== 'liisu' || side === floating) return;
      if (side !== null && floating === null && !sim.canTouch) return;
      note(({ steers = [] }) => ({ steers: [...steers, { at: flown, side }] }));
      if ((side === null) !== (floating === null)) tell({ what: 'float', on: side !== null });
      else tell({ what: 'steer' });
      if (floating === null) sendOn();
      floating = side;
      stillFor = 0;
    },
    made: () => log,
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
        // One who floats keeps her course, whatever she brushes against.
        if (!trick && floating === null && Math.hypot(x, z) > 1) way = Math.atan2(z, x);
        if (trick) goOnWithTrick();
        else {
          surface();
          if (small.length === 0) meetBeasts();
          if (!trick) flyOwnWay();
          else floating = null;
        }
      }
      world.step(TICK);
      wearDown();
      carry();
      settleFlung();
      goOnWithSurprises();
      if (throwsUp > 0) {
        const bouncer = track.bouncers[throwsUp - 1]!;
        throwUp(body, bouncer, turned(way, nearest({ ...bouncer, y: 0 }, way)), track.wind);
        sendOn();
        if (flown - lastUp > BOUNCER_LETS_GO)
          tell({ what: 'boing', bouncer: throwsUp - 1, count: ++bounces });
        lastUp = flown;
        throwsUp = 0;
      }
      if (phase === 'fly' && !trick) {
        if (lands && aloft > 8) hop();
        else if (climbs) rollOn(GROWS.climbs);
        else if (isRolling() && flown - climbedAt < STUCK.climbs) keepOn();
      }
      lands = climbs = false;
      loseCrates(isDown);
      if (phase === 'fly') {
        if (trick || !isOver()) return;
        phase = 'settle';
        settled = 0;
        floating = null;
        fling([
          { x: 1.5, y: 2, z: 1.5 },
          { x: 0, y: 3, z: -1.5 },
        ]);
        hold();
        small.forEach(stop);
        // He is on his way back by then, and in nobody's way.
        body.collisionFilterMask = 0;
        return;
      }
      settled = isBusy() ? 0 : settled + TICK;
      if (settled < SETTLE.least || (settled < SETTLE.most && (restless() || falls()))) return;
      // One that still lies on others floats from here.
      crates.forEach((crate, index) => falls(crate) && sink(crate, index));
      loseCrates(isBeside);
      // Krästu laid it down too softly to open it.
      crates.forEach(
        (crate, index) => crate.goneIn !== null && crate.holds && shatter(crate, index),
      );
      if (settled === 0) return;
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
    restand: (beasts) => {
      track.beasts = beasts;
    },
    replay: (throws) => {
      throws.forEach(({ aim, taps, again = [], who: thrownOne, points = [], steers = [] }, i) => {
        sim.launch(aim, thrownOne);
        const pulls = [...again];
        const shown = [...points];
        while (sim.phase !== 'wait') {
          // Before the tap: a held flight stands at its tick until he is let go.
          if (sim.waits === 'point') {
            const to = shown.shift()?.to;
            if (!to) return;
            sim.point(to);
          } else if (pulls[0]?.at === flown && sim.waits === 'pull') sim.launch(pulls.shift()!.aim);
          else if (isHeld()) {
            if (i === throws.length - 1) return;
            sim.launch(STRAIGHT);
          }
          for (const { at, side } of steers) if (at === flown) sim.steer(side);
          if (taps.includes(flown)) sim.tap();
          if (sim.waits === 'point') continue;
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
      // The walls it broke stand again, but for those that are broken there.
      broken.forEach((is, i) => {
        if (!is || ghostOf?.broken[i]) return;
        broken[i] = false;
        world.addBody(walls[i]!);
      });
      phase = 'wait';
      trick = null;
      frozen = false;
      floating = null;
      log = [];
      heard = [];
      // The coming throw spins by its number, so the one that is seen ahead has the same.
      thrown = ghostOf?.thrown ?? thrown;
    },
    leave: (from, beast) => {
      seer.reset();
      home();
      growTo(ghostOf?.grown ?? 1);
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
  /** How a helper sends him on: only the beginning, or all of it when asked for. */
  on: Point[];
  hit: Hit | null;
  /** The crate he will hit, on his own or sent on by a helper. */
  crate: number | null;
}
const LONGEST_WAY = 4.5;
const POINT_EVERY = 4;
/**
 * Seconds of the way on that are seen unless all of it is asked for, and of the way in the wind; and after how many
 * ticks a way that swings is seen anew.
 */
const SEEN = { on: 0.42, whirl: 1.4, wind: 0.62, every: 5 };

export interface Foresight {
  /** The way of a throw, from the stump or from the frog that has him; `past` all of it. */
  thrown: (aim: Aim, past: boolean, who?: Flyer) => Way;
  /** The way the crane would send him now, to the first thing he meets. */
  sent: () => Way | null;
  /** The way of one who has stopped the time, to where he is shown. */
  darts: (to: Point) => Way;
}

/** Sees a throw ahead, over the crates as they stand now. The sim itself is left as it is. */
export function foresight(real: Sim): Foresight {
  const { sim, seer } = makeSim(real.track, real);
  const windy = real.track.wind !== 0 || real.track.short === true;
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
    darts: (to) => {
      const { x, y, z } = real.body.position;
      seer.leave(
        { at: { x, y, z }, speed: dart({ x, y, z }, to, real.track.wind, real.darts) },
        -1,
      );
      return follow(false, true);
    },
    thrown: (aim, past, who) => {
      const { trick } = real;
      seer.reset();
      if (trick?.waits === 'pull') {
        seer.leave(trick.leaving(speedOf(aim, FROG_RISE)), trick.index);
      } else sim.launch(aim, who);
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
