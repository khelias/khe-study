/** Drops, snow, air and confetti are one cloud of small balls; rings run out over the water. */
import {
  Color,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  Vector3,
  type Scene,
} from 'three';
import { GRAVITY, WATER, type Point } from '../measures';

const MANY = 150;
const RINGS = 8;
const PARTY = ['#d2382f', '#f6c343', '#2c7fb8', '#4f9a4a', '#ffffff'];
const between = (from: number, to: number) => from + Math.random() * (to - from);

export function makeBits(scene: Scene, calm: boolean) {
  const cloud = new InstancedMesh(
    new SphereGeometry(0.1, 10, 8),
    new MeshStandardMaterial({ roughness: 0.3 }),
    MANY,
  );
  cloud.frustumCulled = false;
  cloud.visible = false;
  const color = new Color('#ffffff');
  const bits = Array.from({ length: MANY }, (_, i) => {
    cloud.setColorAt(i, color);
    return { at: new Vector3(0, -9, 0), speed: new Vector3(), falls: GRAVITY };
  });
  const rings = Array.from({ length: RINGS }, () => {
    const material = new MeshBasicMaterial({
      color: '#e6fbff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new Mesh(new RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), material);
    mesh.position.y = WATER + 0.05;
    scene.add(mesh);
    return { mesh, material, age: 9 };
  });
  scene.add(cloud);
  let nextBit = 0;
  let nextRing = 0;
  const matrix = new Matrix4();

  const fly = (from: Point, speed: Point, shade: string, falls = GRAVITY) => {
    const i = nextBit++ % MANY;
    const bit = bits[i]!;
    bit.at.set(from.x, from.y, from.z);
    bit.speed.set(speed.x, speed.y, speed.z);
    bit.falls = falls;
    cloud.visible = true;
    cloud.setColorAt(i, color.set(shade));
    if (cloud.instanceColor) cloud.instanceColor.needsUpdate = true;
  };
  const burst = (count: number, from: Point, out: number, up: readonly [number, number]) =>
    Array.from({ length: Math.round(calm ? count / 5 : count) }, () => {
      const [angle, speed] = [between(0, 6.3), between(0.15, 1) * out];
      return {
        from,
        speed: { x: Math.cos(angle) * speed, y: between(...up), z: Math.sin(angle) * speed },
      };
    });

  return {
    splash: (x: number, z: number, size: number, ice: boolean) => {
      const k = (0.5 + size * 0.6) * (ice ? 0.55 : 1);
      const out = 2.8 * (0.5 + size) * (ice ? 0.7 : 1);
      for (const { from, speed } of burst(8 + size * 16, { x, y: WATER, z }, out, [
        2.5 * k,
        6.5 * k,
      ]))
        fly(from, speed, ice ? '#ffffff' : '#c9eef4');
      if (ice) return;
      const ring = rings[nextRing++ % RINGS]!;
      ring.age = 0;
      ring.mesh.position.x = x;
      ring.mesh.position.z = z;
    },
    skid: (x: number, z: number) =>
      fly(
        { x, y: WATER + 0.05, z },
        { x: between(-1, 1), y: between(1, 2.5), z: between(-1, 1) },
        '#ffffff',
      ),
    /** Air out of the hole a needle has made. */
    air: (from: Point) =>
      fly(from, { x: between(-1, 1), y: between(-1, 1), z: between(-1, 1) }, '#ffffff', 2),
    confetti: (from: Point) => {
      for (const [i, { speed }] of burst(110, from, 3.6, [4, 8.5]).entries())
        fly({ ...from, y: from.y + 0.8 }, speed, PARTY[i % PARTY.length]!, 7);
    },
    tick: (dt: number) => {
      let up = false;
      const place = ({ at, speed, falls }: (typeof bits)[number], i: number) => {
        speed.y -= falls * dt;
        if (falls < GRAVITY) speed.multiplyScalar(Math.exp(-dt * 0.8));
        at.addScaledVector(speed, dt);
        if (at.y < WATER) at.y = -9;
        else up = true;
        cloud.setMatrixAt(i, matrix.makeTranslation(at.x, at.y, at.z));
      };
      if (cloud.visible) {
        bits.forEach(place);
        cloud.instanceMatrix.needsUpdate = true;
        cloud.visible = up;
      }
      for (const ring of rings) {
        ring.age += dt;
        ring.mesh.visible = ring.age < 1.2;
        ring.mesh.scale.setScalar(0.5 + ring.age * 3);
        ring.material.opacity = Math.max(0, 0.75 * (1 - ring.age / 1.2));
      }
    },
  };
}
