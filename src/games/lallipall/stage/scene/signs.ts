/** What a touch does now, over the one who is thrown: a sign for each of them, in ink and sun. */
import {
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  Shape,
  ShapeGeometry,
  Vector2,
  type BufferGeometry,
} from 'three';
import type { Flyer } from '../../../../engine/lallipall';
import { RADIUS } from '../measures';

/** A chevron that points up, `more` larger all round. */
function chevron(more: number): ShapeGeometry {
  const [wide, high, thick] = [0.42 + more, 0.3, 0.13 + more];
  return new ShapeGeometry(
    new Shape(
      [
        [-wide, -thick],
        [0, high - thick],
        [wide, -thick],
        [wide, thick],
        [0, high + thick],
        [-wide, thick],
      ].map(([x, y]) => new Vector2(x, y)),
    ),
  );
}
type Draw = (more: number) => BufferGeometry[];
const arrow =
  (x: number, y: number, turn: number, size = 1) =>
  (more: number) =>
    chevron(more).scale(size, size, 1).rotateZ(turn).translate(x, y, 0);
const [LOW, HIGH] = [1.95 * RADIUS, 2.4 * RADIUS];
const SIGNS: Readonly<Record<Flyer, Draw>> = {
  lalli: (more) => [arrow(0, LOW, 0)(more), arrow(0, HIGH, 0)(more)],
  // The crates fly off to all sides.
  krastu: (more) =>
    [-1.1, 0, 1.1].map((turn) =>
      arrow(-Math.sin(turn) * 1.95 * RADIUS, Math.cos(turn) * 1.95 * RADIUS, turn, 0.8)(more),
    ),
  // Straight on, fast.
  nunnu: (more) => [-0.35, 0, 0.35].map((up) => arrow(0, LOW + 0.3 + up, 0, 1.2)(more)),
  ossu: (more) =>
    [-0.55, 0, 0.55].map((x) =>
      new CircleGeometry(0.2 + more, 24).translate(x, LOW + (x === 0 ? 0.3 : 0.1), 0),
    ),
  // A clock.
  muki: (more) => [
    new RingGeometry(0.4 - more, 0.52 + more, 32).translate(0, LOW + 0.4, 0),
    new CircleGeometry(0.07 + more, 4, 0.785).scale(1, 3, 1).translate(0, LOW + 0.5, 0),
    new CircleGeometry(0.07 + more, 4, 0.785).scale(2.4, 1, 1).translate(0.1, LOW + 0.4, 0),
  ],
  liisu: (more) => [
    arrow(-1.75 * RADIUS, 0.4, Math.PI / 2)(more),
    arrow(1.75 * RADIUS, 0.4, -Math.PI / 2)(more),
  ],
};

export function makeSigns(): Map<Flyer, Group> {
  const plain = (color: string) =>
    new MeshBasicMaterial({ color, toneMapped: false, depthTest: false });
  const [ink, sun] = [plain('#1b2b26'), plain('#f6c343')];
  return new Map(
    (Object.keys(SIGNS) as Flyer[]).map((who) => {
      const sign = new Group();
      for (const [material, more, order] of [
        [ink, 0.08, 2],
        [sun, 0, 3],
      ] as const)
        for (const geometry of SIGNS[who](more)) {
          const mesh = new Mesh(geometry, material);
          mesh.renderOrder = order;
          sign.add(mesh);
        }
      sign.visible = false;
      return [who, sign];
    }),
  );
}
