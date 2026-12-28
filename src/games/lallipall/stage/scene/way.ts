/**
 * The way he will go, as dots, and a ring where he comes down on something other than a crate. The way a
 * helper sends him on is in smaller ones.
 */
import {
  BackSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  SphereGeometry,
  Vector3,
  type Scene,
} from 'three';
import { SHORE, WATER } from '../measures';
import type { Way } from '../sim';

const MOST = 60;
const APART = 0.62;
const INK = '#1b2b26';

/** The way of the last throw, faint, so that one sees by how much it was off. */
const TRAIL = 120;
export function makeTrail(scene: Scene) {
  const look = new MeshBasicMaterial({
    color: '#ffffff',
    toneMapped: false,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
  const dots = new InstancedMesh(new SphereGeometry(0.085, 8, 6), look, TRAIL);
  dots.frustumCulled = false;
  dots.count = 0;
  scene.add(dots);
  const matrix = new Matrix4();
  return (points: readonly { x: number; y: number; z: number }[]) => {
    dots.count = Math.min(TRAIL, points.length);
    points.slice(0, TRAIL).forEach(({ x, y, z }, i) => {
      dots.setMatrixAt(i, matrix.makeTranslation(x, y, z));
    });
    dots.instanceMatrix.needsUpdate = true;
  };
}

export function makeWay(scene: Scene) {
  const whole = new Group();
  const plain = (color: string) => new MeshBasicMaterial({ color, toneMapped: false });
  const dots = new InstancedMesh(new SphereGeometry(0.13, 12, 10), plain('#ffffff'), MOST);
  // A dark shell behind each dot, so that it is seen on snow too.
  const shell = new MeshBasicMaterial({ color: INK, side: BackSide, toneMapped: false });
  const edges = new InstancedMesh(new SphereGeometry(0.185, 12, 10), shell, MOST);
  edges.instanceMatrix = dots.instanceMatrix;
  dots.frustumCulled = edges.frustumCulled = false;
  const ringOf = (inner: number, outer: number, color: string, y: number) => {
    const material = plain(color);
    material.depthWrite = false;
    const ring = new Mesh(new RingGeometry(inner, outer, 48).rotateX(-Math.PI / 2), material);
    ring.position.y = y;
    return ring;
  };
  const spot = new Group();
  spot.add(ringOf(0.5, 0.9, INK, 0), ringOf(0.57, 0.83, '#ffffff', 0.01));
  whole.add(dots, edges, spot);
  whole.visible = false;
  scene.add(whole);
  const matrix = new Matrix4();
  const at = new Vector3();
  const next = new Vector3();
  let shown: Way | null = null;

  return {
    show: (way: Way | null) => {
      if (way === shown) return;
      shown = way;
      whole.visible = way !== null && way.points.length > 1;
      if (!way || !whole.visible) return;
      let count = 0;
      // The first dot is clear of him.
      let left = 1.1;
      const from = way.points[0]!;
      at.set(from.x, from.y, from.z);
      const own = way.points.length;
      for (const [i, { x, y, z }] of [...way.points, ...way.on].entries()) {
        if (i === 0) continue;
        next.set(x, y, z);
        // From where a helper lets him go.
        if (i === own) at.copy(next);
        let far = at.distanceTo(next);
        while (far >= left && count < MOST) {
          at.lerp(next, left / far);
          const size = (1 - count * 0.012) * (i < own ? 1 : 0.7);
          matrix.makeScale(size, size, size);
          matrix.setPosition(at);
          dots.setMatrixAt(count, matrix);
          count++;
          far = at.distanceTo(next);
          left = APART;
        }
        left -= far;
        at.copy(next);
      }
      dots.count = edges.count = count;
      dots.instanceMatrix.needsUpdate = true;
      const { hit } = way;
      spot.visible = hit !== null && hit.on !== 'crate';
      if (!hit) return;
      const onWater = hit.on === 'water';
      const y = onWater ? WATER : hit.on === 'beast' ? SHORE + 0.2 : hit.at.y - 0.6;
      spot.position.set(hit.at.x, y + 0.08, hit.at.z);
      // On the water the mark is faint: there is nothing to win there.
      spot.scale.setScalar(onWater ? 0.8 : 1.3);
      for (const ring of spot.children) {
        const { material } = ring as Mesh<RingGeometry, MeshBasicMaterial>;
        material.transparent = onWater;
        material.opacity = onWater ? 0.45 : 1;
      }
    },
  };
}
