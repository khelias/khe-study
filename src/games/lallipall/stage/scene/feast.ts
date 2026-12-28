/** After a cleared track two more of him come hopping, and after a level a crate with whoever helps on the next. */
import {
  BoxGeometry,
  Group,
  Mesh,
  Vector3,
  type BufferGeometry,
  type Material,
  type Scene,
} from 'three';
import type { Friend } from '../../../../engine/lallipall';
import type { Beast, Place } from '../../tracks';
import { clamp } from '../../../../utils/clamp';
import { CRATE, FALLS, GRAVITY, RADIUS, SHORE, WATER, type Point } from '../measures';
import { makeBall, towards, type Face } from './ball';
import type { makeBits } from './bits';
import { dispose, put } from './clay';
import { addShore } from './things';

/** Who comes out of the crate. */
export type Comer = Beast | Friend;
interface Live {
  root: Group;
  tick: (dt: number, ball: Point, trick: null, pull: number) => void;
}

/** Where the crate comes down, and how large it is. */
export const GIFT = { x: 4.9, z: 0, size: 2.1 };
/** Who comes out is a little larger than on a track. */
const LARGER = 1.25;
const SIDE = 1.95;
const COMES = 0.75;
const HOP = 0.78;

export function makeFeast(
  stage: Scene,
  bits: ReturnType<typeof makeBits>,
  box: BufferGeometry,
  wood: Material,
  calm: boolean,
) {
  const twins = [-1, 1].map((side) => ({ side, ball: null as ReturnType<typeof makeBall> | null }));
  const high = CRATE * GIFT.size;
  let since: number | null = null;
  let place: Place = 'bog';
  let gift: {
    all: Group;
    crate: Mesh;
    comer: Live;
    holder: Group;
    fell: number;
    opened: number | null;
    planks: { mesh: Mesh; speed: Vector3; spin: Vector3 }[];
  } | null = null;

  const hopOf = (time: number) => (calm ? 0 : Math.abs(Math.sin((time * Math.PI) / HOP)));
  const faceOf = (hop: number): Partial<Face> => ({ open: hop > 0.45 ? 1 : 0, wide: 1.1, brow: 1 });
  const drawTwins = (dt: number, eye: Point) => {
    // They dive as the crate comes, so that there is one thing to look at.
    const dives = gift ? Math.min(1, gift.fell / 0.45) : 0;
    twins.forEach(({ side, ball }, i) => {
      if (!ball || since === null) return;
      const time = since - i * 0.16;
      const lies = WATER + (place === 'ice' ? RADIUS : RADIUS * 0.6);
      const k = calm ? 1 : clamp(time / COMES, 0, 1);
      const hop = k < 1 ? 0 : hopOf(time - COMES);
      ball.face(faceOf(hop));
      const { root, turner } = ball;
      root.visible = (time >= 0 || calm) && dives < 1;
      if (!root.visible) return;
      root.position.set(
        5 * (1 - k) - 0.3,
        lies + 11 * k * (1 - k) + hop * 1.15 - dives * dives * 2.6,
        side * (SIDE + 2.4 * (1 - k)),
      );
      const lands =
        k === 1 && Math.floor((time - COMES) / HOP) !== Math.floor((time - COMES - dt) / HOP);
      if (lands && !calm) bits.splash(root.position.x, root.position.z, 0.25, place === 'ice');
      const down = k === 1 && !calm ? Math.max(0, 0.25 - hop) * 0.7 : 0;
      root.scale.set(1 + down * 0.5, 1 - down, 1 + down * 0.5);
      const { tilt, round } = towards(root.position, eye);
      turner.rotation.set(tilt, round, (1 - k) * side * 6.28, 'YXZ');
      ball.tick(dt);
    });
  };

  const drawGift = (dt: number, him: Point) => {
    if (!gift) return;
    const { crate, comer, holder, planks } = gift;
    if (gift.opened === null) {
      const was = gift.fell;
      gift.fell += dt;
      const k = calm ? 1 : Math.min(1, gift.fell / FALLS);
      crate.position.y = SHORE + high / 2 + 11 * (1 - k * k);
      if (calm ? was === 0 : was < FALLS && k === 1)
        bits.splash(GIFT.x, GIFT.z, 0.8, place === 'ice');
      // Somebody in there wants out.
      const beat = (gift.fell - FALLS) % 1.3;
      const shakes = !calm && k === 1 && beat < 0.5 ? Math.sin(beat * 38) * (0.5 - beat) * 0.22 : 0;
      crate.rotation.set(shakes, -0.5 + shakes * 0.6, shakes);
      // Drawn inside it already, so that nothing has to be got ready as it opens.
      holder.position.set(GIFT.x * 0.7, crate.position.y, GIFT.z * 0.7);
      return;
    }
    gift.opened += dt;
    const out = calm ? 1 : Math.min(1, gift.opened / 0.7);
    const size = LARGER * (0.3 + 0.7 * Math.min(1, out * 1.8));
    holder.scale.setScalar(size);
    holder.position.set(
      GIFT.x * (1 - size),
      SHORE * (1 - size) + 8.4 * out * (1 - out),
      GIFT.z * (1 - size),
    );
    comer.tick(dt, him, null, 0);
    for (const { mesh, speed, spin } of planks) {
      speed.y -= GRAVITY * dt;
      mesh.position.addScaledVector(speed, dt);
      mesh.rotation.x += spin.x * dt;
      mesh.rotation.y += spin.y * dt;
      mesh.rotation.z += spin.z * dt;
      mesh.visible = mesh.position.y > WATER - 1;
    }
  };

  const make = () => {
    for (const twin of twins) {
      if (twin.ball) continue;
      twin.ball = makeBall();
      // Only what is large throws a shadow: the two are drawn beside all the rest.
      twin.ball.root.traverse((one) => {
        if (!(one instanceof Mesh)) return;
        const { geometry } = one as Mesh<BufferGeometry>;
        geometry.computeBoundingSphere();
        one.castShadow &&= geometry.boundingSphere!.radius > RADIUS * 0.6;
      });
    }
  };
  const clear = () => {
    since = null;
    for (const { ball } of twins) if (ball) stage.remove(ball.root);
    if (!gift) return;
    gift.holder.remove(gift.comer.root);
    stage.remove(gift.all);
    dispose(gift.all, new Set<BufferGeometry | Material>([box, wood]));
    gift = null;
  };

  return {
    clear,
    /** What there is to look at. */
    shows: (): 'nothing' | 'three' | 'gift' =>
      gift ? 'gift' : since === null ? 'nothing' : 'three',
    /** How he hops with them; null when there is nothing to be glad of. */
    hops: () => {
      if (since === null) return null;
      const high = gift ? 0 : hopOf(since);
      return { high, face: faceOf(high) };
    },
    make,
    /** Two more of him; with bright bits all over when it was done in as few throws as it can be. */
    join: (where: Place, best: boolean) => {
      place = where;
      since = 0;
      make();
      for (const { ball } of twins) if (ball) stage.add(ball.root);
      if (best) bits.confetti({ x: 1.5, y: 1.5, z: 0 });
    },
    /** A large crate comes down with this one in it. */
    bring: (where: Place, comer: Live) => {
      place = where;
      const all = new Group();
      addShore(all, place, GIFT);
      const crate = put(all, box, wood, GIFT.x, 20, GIFT.z);
      crate.scale.setScalar(GIFT.size);
      const holder = new Group();
      holder.add(comer.root);
      holder.scale.setScalar(0.3);
      all.add(holder);
      stage.add(all);
      gift = { all, crate, comer, holder, fell: 0, opened: null, planks: [] };
    },
    open: () => {
      if (!gift || gift.opened !== null) return;
      const { all } = gift;
      gift.opened = 0;
      gift.crate.visible = false;
      const half = high / 2;
      const middle = new Vector3(GIFT.x, SHORE + half, GIFT.z);
      gift.planks = (
        [
          [1, 0, 0],
          [-1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
          [0, 0, -1],
        ] as const
      ).map(([x, y, z]) => {
        const thin = (axis: number) => (axis ? 0.14 : high);
        const mesh = put(all, new BoxGeometry(thin(x), thin(y), thin(z)), wood);
        mesh.position.set(x, y, z).multiplyScalar(half).add(middle);
        return {
          mesh,
          // The lid goes off behind, or it would fall back on whoever comes out.
          speed: new Vector3(x * 4 + y * 5, 5 + y * 6, z * 5 + y * 3),
          spin: new Vector3(z * 5 + y * 3, y * 2, -x * 5),
        };
      });
      bits.confetti(middle);
    },
    tick: (dt: number, him: Point, eye: Point) => {
      if (since !== null) {
        since += dt;
        drawTwins(dt, eye);
      }
      drawGift(dt, him);
    },
    dispose: () => {
      clear();
      for (const { ball } of twins) if (ball) dispose(ball.root);
    },
  };
}
