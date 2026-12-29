/** A draft: what Lallipall has on while he has a friend's skill, and a friend who stands on the track. */
import {
  BoxGeometry,
  IcosahedronGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import type { Flyer, Friend } from '../../../../engine/lallipall';
import type { Spot } from '../../tracks';
import { RADIUS as R, SHORE, turnBetween, type Point } from '../measures';
import type { Trick } from '../tricks';
import { clay, joined, put } from './clay';
import { clamp } from '../../../../utils/clamp';
import { makeFriend, spreadHair } from './friends';

const helmet = (): Group => {
  const hat = new Group();
  const yellow = clay('#f2b41f', { roughness: 0.35, side: DoubleSide });
  put(hat, new SphereGeometry(R * 1.2, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.4), yellow);
  put(hat, new CylinderGeometry(R * 1.42, R * 1.42, 0.07, 40), yellow, 0, R * 0.38);
  const ridge = put(hat, new TorusGeometry(R * 1.2, 0.07, 10, 30, Math.PI * 0.8), yellow);
  ridge.rotation.set(0, Math.PI / 2, 0);
  ridge.rotation.z = Math.PI * 0.1;
  return hat;
};
const toque = (): Group => {
  const hat = new Group();
  const white = clay('#ffffff', { side: DoubleSide });
  put(hat, new CylinderGeometry(R * 0.74, R * 0.7, 0.5, 30), white, 0, R * 1.05);
  for (let i = 0; i < 6; i++) {
    const round = (i / 6) * Math.PI * 2;
    put(
      hat,
      new SphereGeometry(0.36, 18, 12),
      white,
      Math.cos(round) * 0.38,
      R * 1.6,
      Math.sin(round) * 0.38,
    );
  }
  put(hat, new SphereGeometry(0.44, 18, 12), white, 0, R * 1.85);
  return joined(hat);
};
const burrs = (): Group => {
  const all = new Group();
  const green = clay('#6d8b3c', { roughness: 0.9 });
  for (let i = 0; i < 26; i++) {
    const [round, up] = [i * 2.4, 0.75 - (i / 25) * 1.5];
    const flat = Math.sqrt(1 - up * up);
    const [x, y, z] = [Math.cos(round) * flat, up, Math.sin(round) * flat];
    // His face stays free.
    if (z > 0.45 && Math.abs(y) < 0.62) continue;
    put(all, new IcosahedronGeometry(0.16), green, x * R * 1.12, y * R * 1.12, z * R * 1.12);
  }
  return joined(all);
};
const glasses = (): Group => {
  const all = new Group();
  const black = clay('#1d1a18', { roughness: 0.3 });
  for (const side of [-1, 1])
    put(all, new TorusGeometry(0.21, 0.045, 10, 30), black, side * 0.26, 0.14, R * 1.12);
  put(all, new BoxGeometry(0.12, 0.05, 0.05), black, 0, 0.16, R * 1.14);
  return all;
};
const GEAR: Readonly<Record<Friend, () => Group>> = {
  nunnu: helmet,
  ossu: toque,
  liisu: spreadHair,
  krastu: burrs,
  muki: glasses,
};
export const makeGear = (who: Friend): Group => GEAR[who]();
/** These go on his head in place of his own hat and hair. */
export const COVERS: ReadonlySet<Flyer> = new Set(['nunnu', 'ossu', 'liisu']);

/** Stands on the track, looks at him, and is pressed down as he bounces off that head. */
export function makeStander(who: Friend, calm: boolean) {
  const one = makeFriend(who);
  const root = new Group();
  root.add(one.root);
  root.rotation.y = -Math.PI / 2;
  let spring = 0;
  let speed = 0;
  let clock = 0;
  return {
    root,
    place: ({ x, z }: Spot) => {
      root.position.set(x, SHORE + R + 0.12, z);
      clock = x + z;
    },
    poke: () => {
      speed -= 5;
    },
    tick: (dt: number, ball: Point, trick: Trick | null) => {
      clock += dt;
      if (trick && trick.time > 0.12 && trick.time < 0.3) speed += 60 * dt;
      speed += (-spring * 190 - speed * 8) * dt;
      spring = clamp(spring + speed * dt, -0.4, 0.45);
      const down = spring + (calm ? 0 : Math.sin(clock * 2.6) * 0.02);
      one.root.scale.set(1 + down * 0.5, 1 - down, 1 + down * 0.5);
      one.root.position.y =
        -R * down + (calm || trick ? 0 : Math.max(0, Math.sin(clock * 1.5) - 0.9) * 3);
      one.face(trick ? { open: 1, wide: 1.25, brow: 1 } : { y: 0.2 });
      one.tick(dt);
      const looks = Math.atan2(ball.x - root.position.x, ball.z - root.position.z);
      if (!trick) root.rotation.y += turnBetween(root.rotation.y, looks) * (1 - Math.exp(-dt * 6));
    },
  };
}
