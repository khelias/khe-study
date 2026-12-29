/** After a cleared track he hops for joy, and after a level a crate comes with whoever helps on the next, or a hat. */
import {
  BoxGeometry,
  Group,
  Mesh,
  Vector3,
  type BufferGeometry,
  type Material,
  type Scene,
} from 'three';
import type { Friend, Hat } from '../../../../engine/lallipall';
import type { Beast, Place } from '../../tracks';
import { clamp } from '../../../../utils/clamp';
import { CRATE, FALLS, GRAVITY, HAT_LANDS, SHORE, WATER, type Point } from '../measures';
import type { Face } from './ball';
import type { makeBits } from './bits';
import { dispose, put } from './clay';
import { addShore } from './things';

/** Who comes out of the crate, or the hat that does. */
export type Comer = Beast | Friend | Hat;
interface Live {
  root: Group;
  tick: (dt: number, ball: Point, trick: null, pull: number) => void;
  /** Made for this crate alone, so it goes with it. */
  own?: true;
}
/** A hat that comes out, turns to be seen, and flies to him. */
export function hatComer(hat: Group, calm: boolean): Live {
  const root = new Group();
  root.add(hat);
  const from = { x: GIFT.x, y: SHORE + 1.1, z: GIFT.z };
  root.position.set(from.x, from.y, from.z);
  root.rotation.y = -Math.PI / 2;
  let time = 0;
  return {
    root,
    own: true,
    tick: (dt, him) => {
      time += dt;
      const holder = root.parent;
      if (!holder) return;
      const k = clamp((time - 0.9) / (HAT_LANDS - 0.9), 0, 1);
      const [size, by] = [holder.scale.x, holder.position];
      // Where he is, told in the holder's own measure.
      const to = { x: (him.x - by.x) / size, y: (him.y - by.y) / size, z: (him.z - by.z) / size };
      root.position.set(
        from.x + (to.x - from.x) * k,
        from.y + (to.y - from.y) * k + 5 * k * (1 - k),
        from.z + (to.z - from.z) * k,
      );
      root.rotation.y = -Math.PI / 2 + (calm ? 0 : Math.PI * 2 * Math.min(1, time / 0.9) ** 2);
      root.scale.setScalar(1 + (1 / size - 1) * k);
      root.visible = k < 1;
    },
  };
}

/** Where the crate comes down, and how large it is. */
export const GIFT = { x: 4.9, z: 0, size: 2.1 };
/** Who comes out is a little larger than on a track. */
const LARGER = 1.25;
const HOP = 0.78;

export function makeFeast(
  stage: Scene,
  bits: ReturnType<typeof makeBits>,
  box: BufferGeometry,
  wood: Material,
  calm: boolean,
) {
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

  /** The hat that was in the crate is on his head by now, and he is to be seen with it. */
  const isWorn = () => gift?.comer.own === true && (gift.opened ?? 0) > HAT_LANDS;
  const clear = () => {
    since = null;
    if (!gift) return;
    if (!gift.comer.own) gift.holder.remove(gift.comer.root);
    stage.remove(gift.all);
    dispose(gift.all, new Set<BufferGeometry | Material>([box, wood]));
    gift = null;
  };

  return {
    clear,
    /** What there is to look at. */
    shows: (): 'nothing' | 'joy' | 'gift' =>
      gift && !isWorn() ? 'gift' : since === null ? 'nothing' : 'joy',
    /** How he hops; null when there is nothing to be glad of. */
    hops: () => {
      if (since === null) return null;
      const high = gift && !isWorn() ? 0 : hopOf(since);
      return { high, face: faceOf(high) };
    },
    /** He hops; with bright bits all over when it was done in as few throws as it can be. */
    join: (where: Place, best: boolean) => {
      place = where;
      since = 0;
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
      since ??= 0;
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
    tick: (dt: number, him: Point) => {
      if (since !== null) since += dt;
      drawGift(dt, him);
    },
    dispose: clear,
  };
}
