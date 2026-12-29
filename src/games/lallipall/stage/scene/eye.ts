/** The camera: behind him, after him in the air, and close before his face among the hats. */
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { clamp } from '../../../../utils/clamp';
import type { Point } from '../measures';

/** The part of the screen that is left free for him, in shares of it. */
export interface Free {
  left: number;
  top: number;
  width: number;
  height: number;
}
/** How far under the middle of the picture he may stand, and how far over it a crate, of its half. */
const LOWEST = 0.72;
/** The same with an animal, which stands under him and is to be seen too. */
const LOWEST_HELD = 0.46;
const HIGHEST = 0.36;
const STUMP: Point = { x: 0, y: 0, z: 0 };
const WHOLE: Free = { left: 0, top: 0, width: 1, height: 1 };

export type Watch =
  /** Behind him, on his stump or with the animal that has him. */
  | { at: 'home'; pull: number; from?: Point }
  /** `caught`: an animal has him, and is to be seen with him. `behind`: he lies low behind a wall. `large`: how far he has grown. */
  | { at: 'flight'; ball: Point; target: Point; caught: boolean; behind: boolean; large: number }
  /** After her as she floats, with what lies ahead to both sides. */
  | { at: 'glide'; ball: Point }
  /** From high up, at what stands behind the walls. */
  | { at: 'peek'; over: Point; wide: number; deep: number }
  /** Him hopping, or the crate that has come down before him. */
  | { at: 'feast'; gift: Point | null }
  | { at: 'face' };

export function makeEye() {
  const camera = new PerspectiveCamera(42, 1, 0.3, 200);
  const place = new Vector3();
  const look = new Vector3();
  const toPlace = new Vector3();
  const toLook = new Vector3();
  let tall = false;
  let free = WHOLE;
  let highest: Point = { x: 10, y: 0, z: 0 };
  let shake = 0;
  /** How much of the picture's foot lies under something, and how far the picture has gone up for it. */
  let covered = 0;
  let lift = 0;
  const raise = () => camera.setViewOffset(camera.aspect, 1, 0, lift, camera.aspect, 1);
  /** The first look is there at once. */
  let cut = true;

  /** Before his face, so that he with his hat fills the free part. */
  const face = () => {
    const half = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const high = 2.8 / (free.height * 0.78 * 2 * half);
    const wide = 2.3 / (free.width * 0.8 * 2 * half * camera.aspect);
    const far = Math.max(high, wide);
    const up = (1 - 2 * (free.top + free.height / 2)) * half * far;
    const side = (2 * (free.left + free.width / 2) - 1) * half * far * camera.aspect;
    const y = 1.25;
    toLook.set(0, y - up, -side);
    toPlace.set(-far * 0.97, y - up + far * 0.25, -side);
  };
  const flight = ({ ball, target, caught, behind, large }: Extract<Watch, { at: 'flight' }>) => {
    // Near the crates it goes up and to the side, so that he does not hide what he hits.
    // An animal with him is seen from the side and from further off: he comes out of its front.
    const near = caught ? 0.55 : MathUtils.smoothstep(ball.x, target.x * 0.1, target.x * 0.75);
    const x = Math.min(ball.x, target.x - 1.2);
    const side = target.z > 0.5 ? -1 : 1;
    const back = tall ? 8.6 - near * 0.6 : 7.6 + near * 0.6;
    toPlace.set(
      x - back,
      Math.max(3.4, ball.y * 0.55 + 3.2) + near * 2.1,
      ball.z * 0.35 + side * near * (tall ? 2.6 : 3.6) * (caught ? 1.8 : 1),
    );
    toPlace.x -= (large - 1) * 3.4;
    toPlace.y += (large - 1) * 1.6;
    // Over the wall, from near enough to look down behind it.
    if (behind) toPlace.set(ball.x - 4, 7.4, toPlace.z);
    toLook.set(
      MathUtils.lerp(x + 3.2, target.x, near * 0.6),
      MathUtils.lerp(Math.max(0.6, ball.y * 0.5), target.y, near * 0.6),
      MathUtils.lerp(ball.z * 0.5, target.z, near * 0.6),
    );
  };
  /** Turns the look as little as keeps all of him in the picture, below the signs at its top. */
  const keep = (ball: Point) => {
    const [x, y, z] = [ball.x - place.x, ball.y - place.y, ball.z - place.z];
    const flat = Math.hypot(x, z);
    const [lx, ly, lz] = [look.x - place.x, look.y - place.y, look.z - place.z];
    const far = Math.hypot(lx, lz);
    const his = Math.atan(1 / Math.max(1, Math.hypot(flat, y)));
    const high = MathUtils.degToRad(camera.fov / 2);
    const wide = Math.atan(Math.tan(high) * camera.aspect);
    const [up, across] = [Math.atan2(y, flat), Math.atan2(z, x)];
    const low = Math.max(0, high - his);
    const beside = Math.max(0, wide - his);
    const signs = Math.atan((tall ? 0.68 : 0.4) * Math.tan(high));
    const pitch = clamp(Math.atan2(ly, far), up + his - signs, up + low);
    const yaw = clamp(Math.atan2(lz, lx), across - beside * 0.8, across + beside * 0.8);
    look.set(
      place.x + Math.cos(yaw) * far,
      place.y + Math.tan(pitch) * far,
      place.z + Math.sin(yaw) * far,
    );
  };
  /**
   * Behind him, so far that he and the highest crate are both in sight, the crate below the signs.
   */
  const home = (pull: number, { x: hx, y: hy, z: hz }: Point) => {
    const [back, up, ahead, down] = tall ? [-7.4, 6.3, 6.2, 0.1] : [-7.6, 4.7, 6.5, 1.1];
    const half = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const [below, above] = [
      Math.atan((hy > 0 ? LOWEST_HELD : LOWEST) * half),
      Math.atan(HIGHEST * half),
    ];
    let [x, y] = [back, up];
    let [his, theirs] = [0, 0];
    // With an animal he stands higher, and what lies to both sides is to be seen.
    for (let far = hy > 0 ? 1.22 : 1; far < (hy > 0 ? 3 : 2.4); far += 0.05) {
      [x, y] = [back * far, up * far];
      his = Math.atan2(0.6 + hy - y, -x);
      theirs = Math.atan2(highest.y - y, Math.max(3, highest.x - hx) - x);
      if (theirs - his <= below + above) break;
    }
    const pitch = clamp(Math.atan2(down - up, ahead - back), theirs - above, his + below);
    toPlace.set(hx + x - pull * 0.9, y, hz);
    toLook.set(hx + ahead, y + Math.tan(pitch) * (ahead - x), hz * 0.6);
  };

  const glide = ({ x, y, z }: Point) => {
    const [back, up] = tall ? [8.8, 5] : [7.4, 3.6];
    toPlace.set(x - back, y * 0.5 + 1 + up, z * 0.8);
    toLook.set(x + 5, y * 0.5 + 0.2, z * 0.7);
  };

  const feast = (gift: Point | null) => {
    if (gift) {
      toPlace.set(tall ? -6.4 : -7.4, tall ? 6.4 : 5.4, 0);
      toLook.set(gift.x, tall ? 0.1 : -0.7, 0);
    } else {
      toPlace.set(tall ? -11.2 : -7.6, tall ? 7 : 4, 0);
      toLook.set(2, tall ? 0.9 : 0.6, 0);
    }
  };

  return {
    camera,
    resize: (width: number, height: number) => {
      tall = width < height;
      camera.aspect = width / height;
      camera.fov = tall ? 58 : 40;
      raise();
    },
    leave: (part: Free | null) => {
      free = part ?? WHOLE;
    },
    /** This share of the picture lies under something at its foot, so what is in it goes up by half of that. */
    cover: (share: number) => {
      covered = share;
    },
    /** The top of the highest crate that is to be seen from behind him. */
    reach: (top: Point) => {
      highest = top;
    },
    bump: (much: number) => {
      shake = Math.max(shake, much);
    },
    /** The next look is there at once. */
    cut: () => {
      cut = true;
    },
    tick: (dt: number, watch: Watch) => {
      if (watch.at === 'face') face();
      else if (watch.at === 'flight') flight(watch);
      else if (watch.at === 'feast') feast(watch.gift);
      else if (watch.at === 'glide') glide(watch.ball);
      else if (watch.at === 'peek') {
        // Steep enough for the highest wall, and as far off as shows both sides.
        const { x, y, z } = watch.over;
        const { wide, deep } = watch;
        const half = Math.tan(MathUtils.degToRad(camera.fov / 2));
        const far = Math.max(
          tall ? 12.5 : 16,
          (wide + 2.3) / (half * camera.aspect),
          (deep + (tall ? 3.6 : 5.6)) / half,
        );
        toPlace.set(x - far * 0.42 + deep * 0.6, y + far * 0.9, z);
        // The signs lie over the top of the picture.
        toLook.set(x + (tall ? -0.6 : 1.2), y, z);
      } else home(watch.pull, watch.from ?? STUMP);
      const k = cut
        ? 1
        : 1 - Math.exp(-dt * (watch.at === 'flight' || watch.at === 'glide' ? 4.5 : 3));
      cut = false;
      if (lift !== covered / 2) {
        lift =
          Math.abs(covered / 2 - lift) < 0.001 ? covered / 2 : MathUtils.lerp(lift, covered / 2, k);
        raise();
      }
      place.lerp(toPlace, k);
      look.lerp(toLook, k);
      if (watch.at === 'flight' || watch.at === 'glide') keep(watch.ball);
      camera.position.copy(place);
      if (shake > 0.004) {
        camera.position.y += (Math.random() - 0.5) * shake;
        camera.position.z += (Math.random() - 0.5) * shake;
        shake *= Math.exp(-dt * 7);
      }
      camera.lookAt(look);
      camera.updateMatrixWorld();
    },
  };
}
