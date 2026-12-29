/** The pieces of a wall that is broken through, and of broken crates, until they are in the water or have melted on the ice. */
import {
  BoxGeometry,
  Color,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type Scene,
} from 'three';
import type { Place, Wall } from '../../tracks';
import { CRATE, GRAVITY, WATER, type Point } from '../measures';
import { between } from './bits';
import { PIECES } from './crates';
import { WALL_SHADES } from './things';

const MOST = 260;
/** Pieces of one crate. */
const OF_CRATE = 7;

export function makeWreck(scene: Scene) {
  const heap = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    new MeshStandardMaterial({ roughness: 0.8 }),
    MOST,
  );
  heap.castShadow = true;
  heap.frustumCulled = false;
  heap.visible = false;
  scene.add(heap);
  const pieces = Array.from({ length: MOST }, () => ({
    at: new Vector3(0, -9, 0),
    speed: new Vector3(),
    size: new Vector3(),
    turn: new Quaternion(),
    axis: new Vector3(1, 0, 0),
    spin: 0,
    left: 0,
  }));
  const [matrix, step, scale, color] = [
    new Matrix4(),
    new Quaternion(),
    new Vector3(),
    new Color(),
  ];
  let next = 0;
  // So that there are colours before the first picture.
  for (let i = 0; i < MOST; i++) heap.setColorAt(i, color.set('#ffffff'));

  /** The next piece, the oldest when all are out; where it is, how fast and how large the caller says. */
  const launch = (shade: string, spin: number, left: number) => {
    const piece = pieces[next]!;
    piece.turn.identity();
    piece.axis.set(between(-1, 1), between(-1, 1), between(-1, 1)).normalize();
    piece.spin = spin;
    piece.left = left;
    heap.setColorAt(next, color.set(shade));
    if (heap.instanceColor) heap.instanceColor.needsUpdate = true;
    heap.visible = true;
    next = (next + 1) % MOST;
    return piece;
  };

  return {
    clear: () => {
      for (const piece of pieces) piece.left = 0;
      heap.visible = false;
      next = 0;
    },
    burst: (
      { x, z, half, top }: Wall,
      { at: hit, way, speed }: { at: Point; way: number; speed: number },
      place: Place,
    ) => {
      const high = top - WATER;
      const [across, up] = [Math.max(3, Math.round(half * 2)), 4];
      for (let i = 0; i < across; i++)
        for (let j = 0; j < up; j++) {
          const piece = launch(WALL_SHADES[place][(i + j) % 3]!, between(3, 10), 2.4);
          piece.at.set(
            x,
            WATER + (high * (j + 0.5)) / up,
            z - half + (half * 2 * (i + 0.5)) / across,
          );
          // What is near the hole flies furthest.
          const off = Math.hypot(piece.at.y - hit.y, piece.at.z - hit.z);
          const push = Math.max(1, Math.min(14, speed) * Math.exp(-off * 0.45));
          piece.speed.set(
            Math.cos(way) * push * between(0.6, 1.1),
            between(1, 3) + push * 0.35,
            Math.sin(way) * push + (piece.at.z - hit.z) * between(0.8, 2),
          );
          piece.size.set(0.7, (high / up) * 0.85, ((half * 2) / across) * 0.85);
        }
    },
    /** A crate flies to pieces the way it was hit. */
    shatter: (at: Point, speed: Point, place: Place) => {
      const { sizes, shades } = PIECES[place];
      for (let i = 0; i < OF_CRATE; i++) {
        const piece = launch(shades[i % shades.length]!, between(5, 14), between(1.4, 2.2));
        const off = () => between(-0.4, 0.4) * CRATE;
        const [x, y, z] = [off(), off(), off()];
        piece.at.set(at.x + x, at.y + y, at.z + z);
        piece.speed.set(
          speed.x * between(0.3, 0.7) + x * 9,
          Math.max(0, speed.y) * 0.5 + between(2, 5) + y * 5,
          speed.z * between(0.3, 0.7) + z * 9,
        );
        piece.size.set(...sizes[i % sizes.length]!);
      }
    },
    tick: (dt: number) => {
      if (!heap.visible) return;
      let some = false;
      let last = 0;
      pieces.forEach((piece, i) => {
        if (piece.left <= 0) return;
        piece.left -= dt;
        some = true;
        last = i;
        piece.speed.y -= GRAVITY * dt;
        piece.at.addScaledVector(piece.speed, dt);
        if (piece.at.y < WATER + 0.1) {
          piece.at.y = WATER + 0.1;
          piece.speed.multiplyScalar(Math.exp(-dt * 6));
          piece.speed.y = 0;
          piece.spin *= Math.exp(-dt * 6);
        }
        piece.turn.multiply(step.setFromAxisAngle(piece.axis, piece.spin * dt));
        scale.copy(piece.size).multiplyScalar(Math.max(0.0001, Math.min(1, piece.left * 1.6)));
        heap.setMatrixAt(i, matrix.compose(piece.at, piece.turn, scale));
      });
      heap.count = last + 1;
      heap.instanceMatrix.needsUpdate = true;
      heap.visible = some;
      if (!some) next = 0;
    },
  };
}
