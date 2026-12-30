/**
 * Lallipall's picture in live 3D (ADR 0007, 0008): it draws what the physics says and knows none of
 * the game's rules. three.js and the physics come only with this chunk.
 */
import {
  ACESFilmicToneMapping,
  Euler,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Quaternion,
  RingGeometry,
  SphereGeometry,
  Scene as Stage,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Object3D,
  type MeshStandardMaterial,
} from 'three';
import { FRIENDS, type Flyer, type Friend, type Hat } from '../../../../engine/lallipall';
import { clamp } from '../../../../utils/clamp';
import type { Beast, Dweller, Place } from '../../tracks';
import { CRATE, RADIUS, SHORE, type Point } from '../measures';
import { cratesOf, type Aim, type Sim, type SimEvent, type Way } from '../sim';
import { CALM, makeBall, OLIVE, towards, type Face } from './ball';
import { makeFriend, makeMeatball } from './friends';
import { GIFT, hatComer, makeFeast, type Comer } from './feast';
import { makeSigns } from './signs';
import { crateOf } from './crates';
import { makeGuests } from './guests';
import { makeWreck } from './wreck';
import { loadModels, makeBeast, type LiveBeast, type Models } from './beasts';
import { makeBits } from './bits';
import { pixelScale } from '../../../../utils/pixelScale';
import { clay, dispose } from './clay';
import { makeEye, type Free, type Watch } from './eye';
import { HIDES_LOCKS, LEAVES_TUFT, makeHat, SPINS } from './hats';
import { makePlaces } from './places';
import { addShore, addStand, addWall, crateGeometry, crateWood, makeBouncer } from './things';
import { makeTrail, makeWay } from './way';
import { COVERS, makeGear, makeStander } from './gear';
import { RUBBER, sway } from './spring';

/** How he feels while he waits. */
export type Mood = 'waits' | 'joy' | 'sad' | 'curious';
const FACES: Readonly<Record<Mood, Partial<Face>>> = {
  waits: {},
  joy: { open: 1, wide: 1.12, brow: 1 },
  sad: { wide: 0.92, brow: -1, y: -0.25 },
  curious: { wide: 1.1, brow: 0.4 },
};

export interface Shot {
  /** `home` on his stump, `fly`, `back` on the way home, `face` for the hats. */
  at: 'home' | 'fly' | 'back' | 'face';
  mood: Mood;
  aim: Aim | null;
  way: Way | null;
  /** How far between the last tick and the next. */
  between: number;
  /** How much of the way home is behind him, 0 to 1. */
  back: number;
  /** A tap does something now: he jumps, or the crane sends him at a crate. */
  taps: boolean;
  /** Time in the picture goes slower than on the clock. */
  slow: number;
}

export interface Scene {
  resize: (width: number, height: number) => void;
  /** Lays a track as it stands in the physics, or only his stump. */
  lay: (sim: Sim | null, place: Place) => void;
  /** Notes where everything is, before the physics moves on. */
  remember: () => void;
  react: (event: SimEvent) => void;
  draw: (dt: number, shot: Shot) => void;
  wear: (hat: Hat, his: boolean) => void;
  /** The jumper's colour; olive when nobody plays against anybody. */
  jumper: (color: string | null) => void;
  bounce: () => void;
  /** He is glad with two more of him; `best` when it took no throw too many. */
  feast: (best: boolean) => void;
  /** Makes the two, and whoever is to be in the crate, ahead of time. */
  expect: (who?: Comer) => void;
  /** A crate comes down, and opens later. */
  bring: (who: Comer) => void;
  open: () => void;
  leave: (part: Free | null) => void;
  /** How much of the picture's foot lies under something, in shares of its height. */
  cover: (share: number) => void;
  /** Others stand on the track. */
  restand: () => void;
  /** Looks over the walls for a moment; unasked not for one who wants little motion. */
  peek: (asked?: boolean) => void;
  /** The way of the last throw. */
  trail: (points: readonly Point[]) => void;
  /** A picture of a friend, for choosing. */
  portrait: (who: Friend) => string;
  /** What is under a point of the screen: a crate near it, or a place as far off as the crates. */
  under: (x: number, y: number) => Point;
  /** Where a point of the field is on the screen, in its pixels. */
  locate: (point: Point) => { x: number; y: number };
  dispose: () => void;
}

const START = new Vector3(0, RADIUS, 0);
/** Frames slower than this, for so long, draw fewer pixels, and at last no shadows. */
const LATE = { seconds: 0.026, frames: 50 };
const PIXELS = [2, 1.5, 1];

const isBeast = (who: Comer, models: Models): who is Beast => who in models;
const isFriend = (who?: Comer): who is Friend => FRIENDS.includes(who as Friend);

/** Null where the device cannot draw it. */
export async function createScene(canvas: HTMLCanvasElement, calm: boolean): Promise<Scene | null> {
  let gl: WebGLRenderer;
  try {
    gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  const models = await loadModels().catch((error: unknown) => {
    gl.dispose();
    throw error;
  });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFShadowMap;
  gl.toneMapping = ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.12;

  const stage = new Stage();
  const eye = makeEye();
  const places = makePlaces(stage);
  const bits = makeBits(stage, calm);
  const dots = makeWay(stage);
  const trail = makeTrail(stage);
  const lalli = makeBall();
  const friends = new Map<Friend, ReturnType<typeof makeFriend>>();
  const friendOf = (who: Friend) => {
    const one = friends.get(who) ?? makeFriend(who);
    friends.set(who, one);
    return one;
  };
  stage.add(lalli.root);
  /** Ossu's three, made when he first stands on a track. */
  let meat: Group[] = [];
  const makeMeat = () => {
    const one = makeMeatball();
    meat = [one, one.clone(), one.clone()];
    for (const ball of meat) ball.visible = false;
    stage.add(...meat);
  };
  const wreck = makeWreck(stage);
  const guests = makeGuests(stage, models);
  const ring = new Group();
  for (const [inner, outer, color] of [
    [1.36, 1.58, '#1b2b26'],
    [1.4, 1.54, '#f6c343'],
  ] as const) {
    const material = new MeshBasicMaterial({ color, toneMapped: false, depthTest: false });
    const mesh = new Mesh(new RingGeometry(inner * RADIUS, outer * RADIUS, 48), material);
    mesh.renderOrder = color === '#1b2b26' ? 2 : 3;
    ring.add(mesh);
  }
  // What a touch does now: two signs that point up make Lallipall jump.
  const signs = makeSigns();
  ring.add(...signs.values());
  ring.visible = false;
  stage.add(ring);
  // The frog's throat blown up, with him to be seen in it.
  const throat = new Mesh(
    new SphereGeometry(1, 32, 24),
    clay('#cfe6a2', { roughness: 0.2, transparent: true, opacity: 0.5, depthWrite: false }),
  );
  stage.add(throat);

  const box = crateGeometry();
  const wood = crateWood();
  const shared = new Set<BufferGeometry | Material>([box, wood, ...Object.values(models)]);
  /** The crates of each place that has been played on. */
  const looks: Partial<Record<Place, ReturnType<typeof crateOf>>> = {};
  const lookOf = (where: Place) => {
    const known = looks[where];
    if (known) return known;
    const look = (looks[where] = crateOf(where));
    for (const part of [look.box, ...Object.values(look.plain), ...Object.values(look.lit)])
      shared.add(part);
    // Not first in the picture in which one cracks.
    gl.initTexture(look.plain.cracked.map!);
    return look;
  };

  const feast = makeFeast(stage, bits, box, wood, calm);

  let laid = new Group();
  stage.add(laid);
  let sim: Sim | null = null;
  let crates: Mesh[] = [];
  let heap = new Group();
  /** They make way for what a level has brought. */
  let beasts: LiveBeast[] = [];
  let bouncers: { thing: Group; since: number }[] = [];
  let walls: Group[] = [];
  let place: Place = 'bog';
  let target: Point = { x: 10, y: 0.5, z: 0 };
  let size = { width: 1, height: 1 };
  let quality = 0;
  /** The one before the last step down. */
  let sharper = 0;
  let late = 0;
  let settled = false;
  let mean = 1 / 60;
  /** How long a frame took before the last step down. */
  let slower: number | null = null;
  let time = 0;
  const rubber = { at: 0, speed: 0 };
  let rolled = 0;
  let hat: Group | null = null;
  let blades: Object3D | null = null;
  /** What he has on from a friend, and who that is. */
  const gears = new Map<Friend, Group>();
  let geared: Flyer = 'lalli';
  let opened = 0;
  /** Seconds it still looks over the walls. */
  let peeks = 0;
  /** The view that comes by itself, for who wants little motion: it is cut to, not flown to. */
  let viewed = '';
  const showHair = (under: Hat, covered = false) => {
    lalli.hair.tuft.visible = !covered && LEAVES_TUFT.includes(under);
    lalli.hair.locks.visible = !covered && !HIDES_LOCKS.includes(under);
  };
  const gearUp = (who: Flyer) => {
    if (who === geared) return;
    if (geared !== 'lalli') lalli.turner.remove(gears.get(geared)!);
    geared = who;
    if (who !== 'lalli') {
      const gear = gears.get(who) ?? makeGear(who);
      gears.set(who, gear);
      lalli.turner.add(gear);
      opened = 0;
    }
    if (hat) hat.visible = !COVERS.has(who);
    showHair((hat?.name ?? 'none') as Hat, COVERS.has(who));
  };
  const from = new Vector3();
  const at = new Vector3();
  const before = {
    ball: START.clone(),
    small: [new Vector3(), new Vector3()],
    crates: [] as { at: Vector3; turn: Quaternion }[],
  };
  /** How far he is up out of the frog's mouth. */
  let risen = 0;
  /** Pulled back from where he is, with a face to it. */
  const drawBack = ({ pull, turn }: Aim) => {
    lalli.root.position.x -= Math.cos(turn) * pull * 0.62;
    lalli.root.position.z -= Math.sin(turn) * pull * 0.62;
    lalli.face({ wide: 1 + pull * 0.24, brow: pull, x: -turn * 0.8, y: 0.35 });
  };
  const facing = new Quaternion();
  const wanted = new Quaternion();
  const roll = new Quaternion();
  const euler = new Euler();
  const forward = new Vector3(0, 0, 1);
  const across = new Vector3(1, 0, 0);
  /** How far he leans into it with his helmet, 0 to 1. */
  let dives = 0;

  const ratio = (step: number) => Math.min(PIXELS[step]!, pixelScale(size.width, size.height));
  const fit = () => {
    gl.setPixelRatio(ratio(quality));
    gl.setSize(size.width, size.height, false);
  };
  const draws = (next: number) => {
    quality = next;
    const shadows = quality < PIXELS.length - 1;
    if (gl.shadowMap.enabled !== shadows) {
      gl.shadowMap.enabled = shadows;
      stage.traverse((one) => {
        if (one instanceof Mesh)
          for (const material of [(one as Mesh).material].flat()) material.needsUpdate = true;
      });
      // The stuff of the crates is not all on the stage: cracked ones, and those of other places.
      for (const { plain, lit } of Object.values(looks))
        for (const material of [plain, lit].flatMap((worn) => Object.values(worn)))
          material.needsUpdate = true;
    }
    fit();
  };
  /**
   * A phone that cannot keep up gets fewer pixels, not fewer frames. Where that makes them no faster it
   * is the phone that shows so few, to save its battery say, and the picture is as sharp as before.
   */
  const keepUp = (dt: number) => {
    if (settled) return;
    mean += (dt - mean) * 0.05;
    late = dt > LATE.seconds ? late + 1 : Math.max(0, late - 2);
    if (late < LATE.frames) return;
    late = 0;
    const helped = slower === null || mean < slower * 0.9;
    const last = PIXELS.length - 1;
    settled = !helped || quality === last;
    slower = mean;
    if (!helped) return draws(sharper);
    if (settled) return;
    sharper = quality;
    // A step that would draw as many pixels on this screen tells nothing.
    let next = quality + 1;
    while (next < last && ratio(next) === ratio(quality)) next++;
    draws(next);
  };

  /** The friends stay made, since a head takes long; the animals stay as they are till the next track. */
  const standers = new Map<Friend, ReturnType<typeof makeStander>>();
  const standerOf = (who: Friend) => {
    const stander = standers.get(who) ?? makeStander(who, calm);
    standers.set(who, stander);
    return stander;
  };
  const animals = new Map<Dweller, LiveBeast>();
  let stones = new Group();
  const clearStones = () => {
    standers.forEach(({ root }) => stones.remove(root));
    laid.remove(stones);
    dispose(stones);
  };
  /** Who stands on the track now, and the stones that are free. */
  const stand = () => {
    if (!sim) return;
    clearStones();
    stones = new Group();
    laid.add(stones);
    const { beasts: all, spots = [] } = sim.track;
    beasts = all.map((one) => {
      if (one.gives) {
        const stander = standerOf(one.gives);
        stander.root.visible = true;
        stander.place(one);
        addShore(stones, place, one);
        stones.add(stander.root);
        return stander;
      }
      const known = animals.get(one);
      if (known) return known;
      const beast = makeBeast(one, models, calm);
      animals.set(one, beast);
      addShore(laid, place, one);
      laid.add(beast.root);
      return beast;
    });
    for (const spot of spots) {
      if (all.some(({ x, z }) => x === spot.x && z === spot.z)) continue;
      addShore(stones, place, spot);
      for (const [inner, outer, color, up] of [
        [0.78, 1.16, '#1b2b26', 0.1],
        [0.85, 1.09, '#f6c343', 0.12],
      ] as const) {
        const look = new MeshBasicMaterial({ color, toneMapped: false });
        const mark = new Mesh(new RingGeometry(inner, outer, 40).rotateX(-Math.PI / 2), look);
        mark.position.set(spot.x, SHORE + up, spot.z);
        stones.add(mark);
      }
    }
    if (all.some(({ gives }) => gives === 'ossu') && meat.length === 0) makeMeat();
  };

  const lay = (next: Sim | null, where: Place) => {
    feast.clear();
    clearStones();
    animals.clear();
    stage.remove(laid);
    dispose(laid, shared);
    laid = new Group();
    stage.add(laid);
    sim = next;
    place = where;
    places.go(place, next?.track.wind ?? 0);
    addStand(laid, place, { x: 0, z: 0, radius: 1.5, top: 0 });
    crates = [];
    beasts = [];
    bouncers = [];
    walls = [];
    wreck.clear();
    guests.lay(sim);
    dots.show(null);
    lalli.lily.visible = false;
    if (!next) return;
    const { track } = next;
    for (const stand of track.stands) addStand(laid, place, stand);
    walls = track.walls.map((wall, i) => {
      const whole = new Group();
      if (!next.broken[i]) addWall(whole, place, wall);
      laid.add(whole);
      return whole;
    });
    bouncers = track.bouncers.map((one) => {
      const thing = makeBouncer(place, one);
      laid.add(thing);
      return { thing, since: 9 };
    });
    stand();
    heap = new Group();
    laid.add(heap);
    const { box: crateBox, plain } = lookOf(where);
    crates = next.crates.map(() => {
      const crate = new Mesh(crateBox, plain.whole);
      crate.castShadow = crate.receiveShadow = true;
      heap.add(crate);
      return crate;
    });
    const middle = (axis: 'x' | 'z') =>
      track.stands.reduce((sum, stand) => sum + stand[axis], 0) / track.stands.length;
    // The middle of the crates that stand highest.
    const highest = Math.max(
      ...track.stands.map(({ top, rows }) => top + (rows.length / 2 - 1) * CRATE),
    );
    target = {
      x: Math.max(...track.stands.map(({ x }) => x)),
      y: Math.max(0.8, highest),
      z: middle('z'),
    };
    eye.reach(
      cratesOf(track)
        .map((crate) => ({ ...crate, y: crate.y + CRATE / 2 }))
        .reduce((one, other) => (other.y > one.y ? other : one)),
    );
    scene.remember();
  };

  /** Where he is and how he is turned, by what is going on. */
  const pose = (dt: number, real: number, { at: where, aim, mood, between, back, slow }: Shot) => {
    const { root, turner } = lalli;
    const eyeAt = eye.camera.position;
    let much = 1;
    if (where === 'fly' && sim) {
      at.set(sim.body.position.x, sim.body.position.y, sim.body.position.z);
      root.position.lerpVectors(before.ball, at, between);
      much = sim.waits === 'pull' ? 1 : sim.size * sim.grown;
      const speed = sim.body.velocity.length();
      // Who stops the time, floats or goes helmet first is upright.
      const upright = sim.waits === 'point' || sim.floating !== null || sim.charging;
      if (upright)
        rolled += (Math.round(rolled / 6.2832) * 6.2832 - rolled) * Math.min(1, real * 14);
      else if (!calm) rolled -= Math.min(speed, 14) * dt * slow * 0.75;
      if (sim.trick) lalli.face({ open: 1, wide: 1.32, brow: 1 });
      else lalli.face({ open: sim.body.velocity.y > -1 ? 1 : 0.6, wide: 1.2, brow: 1 });
      from.copy(root.position);
    } else {
      rolled = 0;
      if (where === 'back') {
        root.position.lerpVectors(from, START, back);
        root.position.y += 16 * back * (1 - back);
        lalli.face(mood === 'sad' ? FACES.sad : { open: 1, wide: 1.1, brow: 0.6 });
      } else {
        root.position.copy(START);
        if (aim) drawBack(aim);
        else if (mood === 'waits' && where === 'home')
          lalli.face({ x: Math.sin(time * 0.7) * 0.35, y: 0.05 });
        else lalli.face(FACES[mood]);
        const hops = feast.hops();
        if (hops) {
          root.position.y += hops.high * 0.55;
          lalli.face(hops.face);
        }
      }
    }
    // His face is towards the player, also when he spins: like a wheel.
    const { tilt, round: ahead } = towards(root.position, eyeAt);
    const sways = where === 'face' ? Math.sin(time * 0.9) * 0.45 : 0;
    const round = ahead + (aim ? aim.turn * 0.5 : 0) + sways;
    wanted.setFromEuler(euler.set(tilt, round, 0, 'YXZ'));
    facing.slerp(wanted, 1 - Math.exp(-dt * (where === 'fly' ? 14 : 7)));
    turner.quaternion.copy(facing).multiply(roll.setFromAxisAngle(forward, rolled));
    const inAir = where === 'fly' ? sim : null;
    dives += ((inAir?.charging ? 1 : 0) - dives) * Math.min(1, dt * 16);
    if (dives > 0.01) turner.quaternion.multiply(roll.setFromAxisAngle(across, -1.15 * dives));

    // A spring for the rubber in him.
    const pull = aim ? aim.pull * 0.24 : 0;
    sway(rubber, RUBBER.his, dt, pull);
    const squash = rubber.at;
    const rests = where === 'home' || where === 'face';
    const breathe = rests && !aim && !calm ? Math.sin(time * 3) * 0.014 : 0;
    const wide = (1 + squash * 0.5 - breathe) * much;
    root.scale.set(wide, (1 - squash + breathe) * much, wide);
    if (rests) root.position.y -= RADIUS * (squash - breathe);
    const trick = where === 'fly' ? sim?.trick : null;
    const frog = trick?.beast === 'frog' && trick.time >= 0.2 ? beasts[trick.index]?.root : null;
    throat.visible = !!frog && !trick?.waits;
    if (!trick?.waits) risen = 0;
    if (!frog || !trick) return;
    if (trick.waits) {
      // He looks out of its mouth, and is pulled back from there as from his stump.
      const { x: mx, y: my, z: mz } = trick.leaving().at;
      // By the clock, since the time of the trick stands still.
      risen = Math.min(1, risen + dt * 4);
      root.position.set(mx, my - 1.2 * (1 - risen), mz);
      if (aim) drawBack(aim);
      return;
    }
    const { x: fx, z: fz } = frog.position;
    const wobble = Math.sin(trick.time * 19) * 0.07;
    const out = Math.min(1, (trick.time - 0.2) / 0.15);
    root.position.set(
      fx + Math.sin(frog.rotation.y) * out,
      SHORE + 0.85,
      fz + Math.cos(frog.rotation.y) * out,
    );
    root.scale.setScalar(0.78);
    throat.position.copy(root.position);
    throat.scale.set(0.84 * (1 + wobble), 0.8 * (1 - wobble), 0.84 * (1 + wobble));
  };

  /** Ossu as three, for as long as he is. */
  const drawMeat = (inAir: boolean, between: number, dt: number) => {
    const small = (inAir && sim?.balls) || [];
    lalli.turner.visible = small.length === 0;
    meat.forEach((one, i) => {
      one.visible = small.length > 0;
      if (!one.visible) return;
      const body = i === 0 ? sim!.body : small[i - 1]!;
      if (i === 0) one.position.copy(lalli.root.position);
      else {
        const { x, y, z } = body.position;
        one.position.lerpVectors(before.small[i - 1]!, at.set(x, y, z), between);
      }
      one.userData.rolled =
        ((one.userData.rolled as number | undefined) ?? 0) -
        Math.min(body.velocity.length(), 14) * dt;
      one.quaternion
        .copy(facing)
        .multiply(roll.setFromAxisAngle(forward, one.userData.rolled as number));
    });
  };

  const drawCrates = (between: number, way: Way | null) => {
    if (!sim) return;
    const hit = way?.crate != null ? sim.crates[way.crate]?.body.position : undefined;
    const shown = sim.waits === 'point' && !way;
    const look = lookOf(place);
    sim.crates.forEach(({ body: { position, quaternion }, goneIn, held, wear, holds }, i) => {
      const crate = crates[i]!;
      const was = before.crates[i]!;
      crate.position.set(position.x, position.y, position.z).lerp(was.at, 1 - between);
      crate.quaternion.set(quaternion.x, quaternion.y, quaternion.z, quaternion.w);
      crate.quaternion.slerp(was.turn, 1 - between);
      const near = hit && goneIn === null && hit.distanceTo(position) < 1.2;
      crate.visible = wear !== 'broken';
      if (wear === 'broken') return;
      crate.material =
        look[near || (shown && goneIn === null) ? 'lit' : 'plain'][holds ? 'asking' : wear];
      // Smaller on him, or they hide who carries them.
      crate.scale.setScalar(held === 'stuck' ? 0.8 : 1);
    });
  };

  const watchOf = ({ at: where, aim }: Shot): Watch => {
    if (where === 'face') return { at: 'face' };
    const shows = feast.shows();
    if (where === 'home' && shows !== 'nothing')
      return { at: 'feast', gift: shows === 'gift' ? { ...GIFT, y: SHORE } : null };
    const helper =
      where === 'fly' && sim?.waits && sim.trick ? sim.track.beasts[sim.trick.index] : null;
    if (helper && !calm)
      return {
        at: 'home',
        pull: aim?.pull ?? 0,
        from: { ...helper, y: sim?.waits === 'tap' ? 2 : 0.9 },
      };
    if (where === 'fly' && sim && !calm) {
      const { x, y, z } = sim.body.position;
      if (sim.waits === 'point') return { at: 'home', pull: 0, from: { x, y, z } };
      if (sim.floating !== null) return { at: 'glide', ball: lalli.root.position };
      const { position: he } = lalli.root;
      const behind = !!sim?.track.walls.some(
        ({ x, z, half, top }, i) =>
          !sim!.broken[i] &&
          he.x > x &&
          he.y < top + RADIUS * sim!.grown &&
          Math.abs(he.z - z) < half + 1,
      );
      return { at: 'flight', ball: he, target, caught: !!sim?.trick, behind, large: sim.grown };
    }
    if (aim) peeks = 0;
    if (where === 'home' && peeks > 0 && sim) {
      const { stands } = sim.track;
      const [xs, zs] = [stands.map(({ x }) => x), stands.map(({ z }) => z)];
      const [near, far] = [Math.min(...xs), Math.max(...xs)];
      const [left, right] = [Math.min(...zs), Math.max(...zs)];
      return {
        at: 'peek',
        over: { x: (near + far) / 2, y: 0.5, z: (left + right) / 2 },
        wide: (right - left) / 2,
        deep: (far - near) / 2,
      };
    }
    return { at: 'home', pull: aim?.pull ?? 0 };
  };

  const scene: Scene = {
    resize: (width, height) => {
      if (width === 0 || height === 0) return;
      size = { width, height };
      eye.resize(width, height);
      fit();
      // Places on the screen may be asked for before the first picture.
      if (time === 0) eye.tick(0, { at: 'home', pull: 0 });
    },
    lay,
    restand: () => {
      stand();
    },
    remember: () => {
      const { x, y, z } = sim?.body.position ?? START;
      before.ball.set(x, y, z);
      sim?.balls.forEach(({ position: p }, i) => before.small[i]!.set(p.x, p.y, p.z));
      sim?.crates.forEach(({ body: { position: p, quaternion: q } }, i) => {
        const kept = (before.crates[i] ??= { at: new Vector3(), turn: new Quaternion() });
        kept.at.set(p.x, p.y, p.z);
        kept.turn.set(q.x, q.y, q.z, q.w);
      });
      guests.remember(sim);
    },
    react: (event) => {
      const ice = place === 'ice';
      switch (event.what) {
        case 'bounce':
          rubber.speed = clamp(event.hit, 2, 12);
          break;
        case 'boing':
          rubber.speed = 12;
          bouncers[event.bouncer]!.since = 0;
          break;
        case 'slam':
          if (!calm) eye.bump(Math.min(0.5, event.hit * 0.03));
          rubber.speed = event.hit * 0.6;
          break;
        case 'splash':
          bits.splash(event.x, event.z, event.size, ice);
          break;
        case 'skid':
          bits.skid(event.x, event.z);
          break;
        case 'gone':
          if (!event.broke) bits.splash(event.x, event.z, 0.4, ice);
          break;
        case 'broke':
          wreck.shatter(event.at, event.speed, place);
          if (!calm) eye.bump(0.18);
          break;
        case 'opens':
          if (event.holds === 'spring') guests.springs(event.at);
          for (let i = 0; i < 12; i++) bits.air(event.at);
          if (!calm) eye.bump(0.2);
          break;
        case 'leaps':
          if (!calm) eye.bump(0.15);
          break;
        case 'jump':
          rubber.speed = -10;
          break;
        case 'smash': {
          const wall = sim!.track.walls[event.wall]!;
          laid.remove(walls[event.wall]!);
          dispose(walls[event.wall]!, shared);
          wreck.burst(wall, event, place);
          if (!calm) eye.bump(0.45);
          break;
        }
        case 'split':
          sim?.balls.forEach((_, i) => before.small[i]!.copy(before.ball));
          for (let i = 0; i < 14; i++) bits.air(lalli.root.position);
          break;
        case 'charge':
        case 'dart':
          rubber.speed = -11;
          for (let i = 0; i < 10; i++) bits.air(lalli.root.position);
          break;
        case 'shake':
          rubber.speed = 12;
          break;
        case 'trick':
          beasts[event.beast]!.poke(event.moment);
          if (event.moment === 'belly') rubber.speed = 12;
          else if (event.moment === 'juggle') rubber.speed = 5;
          else if (['burst', 'toss', 'push', 'kick'].includes(event.moment)) rubber.speed = -11;
          break;
      }
    },
    draw: (real, shot) => {
      const dt = real * shot.slow;
      peeks -= real;
      time += dt;
      const watch = watchOf(shot);
      const view =
        watch.at === 'feast' ? `feast ${!!watch.gift}` : watch.at === 'peek' ? 'peek' : '';
      if (calm && view !== viewed) eye.cut();
      viewed = view;
      eye.tick(real, watch);
      pose(dt, real, shot);
      lalli.tick(dt);
      // He comes home from a swim with a lily pad on his head.
      lalli.lily.visible = place === 'bog' && shot.at === 'back' && hat?.name === 'none';
      gearUp(shot.at === 'fly' && sim ? sim.who : 'lalli');
      if (geared === 'liisu') {
        opened += ((sim?.floating != null ? 1 : 0.45) - opened) * Math.min(1, dt * 10);
        gears.get('liisu')!.scale.setScalar(opened * (1 + Math.sin(time * 9) * 0.06));
      }
      drawMeat(shot.at === 'fly', shot.between, dt);
      blades?.rotateY(dt * (shot.at === 'fly' ? 26 : 3));
      drawCrates(shot.between, shot.way);
      guests.tick(dt, sim, shot.between);
      const trick = sim?.trick ?? null;
      beasts.forEach((beast, i) =>
        beast.tick(dt, lalli.root.position, trick?.index === i ? trick : null, shot.aim?.pull ?? 0),
      );
      if (trick?.beast === 'hedgehog' && Math.random() < 0.22) bits.air(lalli.root.position);
      for (const one of bouncers) {
        one.since += dt;
        const k = Math.exp(-one.since * 5) * Math.cos(one.since * 24) * 0.3;
        one.thing.scale.set(1 + k * 0.6, 1 - k, 1 + k * 0.6);
      }
      dots.show(shot.way);
      ring.visible = shot.taps;
      if (shot.taps) {
        ring.position.copy(lalli.root.position);
        ring.quaternion.copy(eye.camera.quaternion);
        ring.scale.setScalar((sim?.grown ?? 1) * (calm ? 1 : 1 + Math.sin(time * 9) * 0.09));
        signs.forEach((sign, who) => (sign.visible = who === (sim?.who ?? 'lalli')));
      }
      feast.tick(dt, lalli.root.position);
      bits.tick(dt);
      wreck.tick(dt);
      places.tick(dt, time);
      gl.render(stage, eye.camera);
      keepUp(real);
    },
    wear: (kind, his) => {
      if (hat) {
        lalli.turner.remove(hat);
        dispose(hat);
      }
      hat = makeHat(kind);
      hat.name = kind;
      lalli.turner.add(hat);
      blades = hat.getObjectByName(SPINS) ?? null;
      showHair(kind);
      if (his) return;
      // One not won yet is a dark shape.
      const dark = clay('#33433e', { roughness: 1 });
      hat.traverse((one) => {
        if (!(one instanceof Mesh)) return;
        [(one as Mesh<BufferGeometry, MeshStandardMaterial>).material].flat().forEach((old) => {
          old.dispose();
        });
        one.material = dark;
      });
    },
    jumper: (color) => lalli.wear(color ?? OLIVE),
    bounce: () => {
      rubber.speed = 8;
    },
    feast: (best) => feast.join(place, best),
    expect: (who) => {
      if (isFriend(who)) standerOf(who);
    },
    bring: (who) => {
      // Who stood on the track would stand right behind it.
      for (const { root } of beasts) root.visible = false;
      stones.visible = false;
      // A crate the child has come back for finds the track as it was before it was cleared.
      heap.visible = false;
      if (isBeast(who, models))
        return feast.bring(place, makeBeast({ beast: who, x: GIFT.x, z: GIFT.z }, models, calm));
      if (!isFriend(who)) return feast.bring(place, hatComer(makeHat(who), calm));
      const stander = standerOf(who);
      stander.place(GIFT);
      stander.root.visible = true;
      feast.bring(place, stander);
    },
    open: feast.open,
    leave: eye.leave,
    cover: (share) => {
      eye.cover(share);
      if (calm) eye.cut();
    },
    peek: (asked = false) => {
      if (sim?.track.walls.length && (asked || !calm)) peeks = 2;
    },
    trail,
    portrait: (who) => {
      const { turner, root, face, tick } = friendOf(who);
      const studio = new Stage();
      studio.add(new HemisphereLight('#ffffff', '#c9b48f', 2.2));
      const sun = new DirectionalLight('#fff4e0', 2.4);
      sun.position.set(-2, 4, 5);
      studio.add(sun);
      const camera = new PerspectiveCamera(27, 1, 0.1, 50);
      camera.position.set(0, 0.5, 6.6);
      camera.lookAt(0, 0.27, 0);
      gl.setPixelRatio(1);
      gl.setSize(176, 176, false);
      gl.setClearAlpha(0);
      face(CALM);
      tick(1);
      const turned = turner.quaternion.clone();
      turner.quaternion.identity();
      studio.add(turner);
      gl.render(studio, camera);
      const picture = canvas.toDataURL('image/png');
      turner.quaternion.copy(turned);
      root.add(turner);
      gl.setClearAlpha(1);
      fit();
      return picture;
    },
    under: (x, y) => {
      const near = (sim?.crates ?? [])
        .filter(({ goneIn }) => goneIn === null)
        .map(({ body: { position: p } }) => ({ p, on: scene.locate(p) }))
        .map(({ p, on }) => ({ p, off: Math.hypot(on.x - x, on.y - y) }))
        .sort((a, b) => a.off - b.off)[0];
      if (near && near.off < 70) return { x: near.p.x, y: near.p.y, z: near.p.z };
      const eyeAt = eye.camera.position;
      at.set((x / size.width) * 2 - 1, 1 - (y / size.height) * 2, 0.5)
        .unproject(eye.camera)
        .sub(eyeAt);
      const far = at.x > 0.01 ? (target.x - eyeAt.x) / at.x : 0;
      // What is under the water or beside the field is not gone to.
      return {
        x: target.x,
        y: clamp(eyeAt.y + at.y * far, 0, 9),
        z: clamp(eyeAt.z + at.z * far, -9, 9),
      };
    },
    locate: ({ x, y, z }) => {
      at.set(x, y, z).project(eye.camera);
      return { x: ((at.x + 1) / 2) * size.width, y: ((1 - at.y) / 2) * size.height };
    },
    dispose: () => {
      feast.dispose();
      dispose(stage);
      dispose(lalli.root);
      friends.forEach(({ root }) => dispose(root));
      gears.forEach((gear) => dispose(gear));
      standers.forEach(({ root }) => dispose(root));
      gl.dispose();
      gl.forceContextLoss();
    },
  };
  lalli.face(CALM);
  scene.wear('none', true);
  lay(null, place);
  return scene;
}
