/** What comes out of a crate with a question mark: little ones of him, a frog that leaps, and a spring. */
import {
  CatmullRomCurve3,
  Group,
  Mesh,
  TubeGeometry,
  Vector3,
  type Object3D,
  type Scene,
} from 'three';
import type { Surprise } from '../../tracks';
import { LITTLE, type Sim } from '../sim';
import { RADIUS, type Point } from '../measures';
import { makeBall } from './ball';
import { furred, type Models } from './beasts';
import { clay } from './clay';
import { light } from './friends';

/** Seconds a spring is seen, how high it is, and how large the frog. */
const SPRING = { seconds: 0.9, high: 2.2 };
const FROG = 6.4;
const ROUNDS = 5;

const makeSpring = () => {
  const curve = new CatmullRomCurve3(
    Array.from({ length: ROUNDS * 8 + 1 }, (_, i) => {
      const turn = (i / 8) * Math.PI * 2;
      return new Vector3(Math.cos(turn) * 0.34, i / (ROUNDS * 8), Math.sin(turn) * 0.34);
    }),
  );
  const coil = new Mesh(
    new TubeGeometry(curve, ROUNDS * 16, 0.07, 8),
    clay('#e8473f', { roughness: 0.35, metalness: 0.2 }),
  );
  coil.castShadow = true;
  coil.visible = false;
  return coil;
};

/** One of him, in as few pieces as can be. */
const makeLittle = (): Group => {
  const { turner, face, tick } = makeBall();
  face({ open: 1 });
  tick(10);
  const hidden: Object3D[] = [];
  turner.traverse((one) => {
    if (!one.visible) hidden.push(one);
  });
  for (const one of hidden) one.removeFromParent();
  const one = new Group();
  one.add(light(turner));
  one.scale.setScalar(LITTLE.radius / RADIUS);
  return one;
};

export function makeGuests(scene: Scene, models: Models) {
  const spring = makeSpring();
  scene.add(spring);
  let since = Infinity;
  const little: Group[] = [];
  const frogs: Mesh[] = [];
  /** Where they were at the tick before. */
  let before: { little: Point[]; frogs: Point[] } = { little: [], frogs: [] };
  const at = new Vector3();
  const littleOnes = () => {
    const first = makeLittle();
    little.push(first);
    while (little.length < LITTLE.count) little.push(first.clone());
    scene.add(...little);
  };
  const frogAt = (i: number) => {
    const known = frogs[i];
    if (known) return known;
    const frog = furred(models, 'frog', FROG);
    scene.add(frog);
    return (frogs[i] = frog);
  };
  const goTo = (one: Object3D, from: Point | undefined, { x, y, z }: Point, between: number) => {
    at.set(x, y, z);
    if (from) one.position.set(from.x, from.y, from.z).lerp(at, between);
    else one.position.copy(at);
  };
  return {
    /** Made here, so that no picture waits for them when they come out. */
    lay: (sim: Sim | null) => {
      const has = (what: Surprise) => sim?.crates.some(({ holds }) => holds === what);
      if (little.length === 0 && has('balls')) littleOnes();
      if (has('frog')) frogAt(0);
      since = Infinity;
      for (const one of [spring, ...little, ...frogs]) one.visible = false;
    },
    springs: ({ x, y, z }: Point) => {
      since = 0;
      spring.position.set(x, y - 0.45, z);
    },
    remember: (sim: Sim | null) => {
      before = {
        little: sim?.little.map(({ position: { x, y, z } }) => ({ x, y, z })) ?? [],
        frogs: [...(sim?.frogs ?? [])],
      };
    },
    tick: (dt: number, sim: Sim | null, between: number) => {
      since += dt;
      spring.visible = since < SPRING.seconds;
      if (spring.visible) {
        const swings = 1 - Math.exp(-since * 9) * Math.cos(since * 26);
        const goes = Math.min(1, (SPRING.seconds - since) * 5);
        spring.scale.set(goes, Math.max(0.05, SPRING.high * swings * goes), goes);
      }
      const rolling = sim?.little ?? [];
      little.forEach((one, i) => {
        const body = rolling[i];
        one.visible = !!body;
        if (!body) return;
        const { position, velocity: v } = body;
        goTo(one, before.little[i], position, between);
        one.rotation.set(0, -Math.atan2(v.z, v.x), one.rotation.z - Math.min(v.length(), 12) * dt);
      });
      const leaping = sim?.frogs ?? [];
      leaping.forEach((leap, i) => {
        const frog = frogAt(i);
        goTo(frog, before.frogs[i], leap, between);
        frog.rotation.y = Math.PI / 2 - leap.way;
      });
      frogs.forEach((frog, i) => (frog.visible = i < leaping.length));
    },
  };
}
