/** Lallipall and his hats as `src/games/lallipall/stage/scene/` models them, a file for each face (`him.mjs`). */
import {
  BufferGeometry,
  CatmullRomCurve3,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type MeshStandardMaterial,
  type Object3D,
} from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { HATS, type Hat } from '../src/engine/lallipall';
import { makeBall, type Face } from '../src/games/lallipall/stage/scene/ball';
import { clay } from '../src/games/lallipall/stage/scene/clay';
import { HIDES_LOCKS, LEAVES_TUFT, makeHat } from '../src/games/lallipall/stage/scene/hats';
import { RADIUS as R } from '../src/games/lallipall/stage/measures';

type Mouth = 'smile' | 'laugh' | 'small';
interface Pose {
  face?: Partial<Face>;
  mouth?: Mouth;
  /** Turned to a side, and thrown back. */
  turn?: number;
  back?: number;
  eyes?: 'shut' | 'laugh';
}
/** In the order of `src/engine/alive.ts`, and last how he sits by when a round is lost. */
const POSES: readonly Pose[] = [
  {},
  { eyes: 'shut' },
  ...[1, -1].flatMap((side) =>
    [0.35, 0.7, 1].map((k) => ({ face: { x: side * 0.42 * k }, turn: side * 0.34 * k })),
  ),
  { mouth: 'laugh', face: { brow: 0.6 }, back: 0.08 },
  { mouth: 'laugh', face: { brow: 1 }, eyes: 'laugh', back: 0.2 },
  { mouth: 'small', face: { brow: -0.7, y: 0.06 }, turn: -0.12 },
];
const REST: Mouth = 'smile';
export const poses = POSES.length;
export const hats = HATS;

const on = (lon: number, lat: number, r: number) =>
  new Vector3(
    Math.sin(lon) * Math.cos(lat),
    Math.sin(lat),
    Math.cos(lon) * Math.cos(lat),
  ).multiplyScalar(R * r);
const line = (points: Vector3[], thick: number, color: string) =>
  new Mesh(
    new TubeGeometry(new CatmullRomCurve3(points), 40, thick, 12),
    clay(color, { roughness: 0.6 }),
  );

/** A flat piece laid on the ball: its top and its foot at each share of its width. */
function patch(
  wide: number,
  top: (k: number) => number,
  foot: (k: number) => number,
  r: number,
  color: string,
) {
  const [across, down] = [40, 14];
  const at: number[] = [];
  const faces: number[] = [];
  for (let i = 0; i <= across; i++) {
    const k = (i / across) * 2 - 1;
    for (let j = 0; j <= down; j++) {
      const lat = top(k) + ((foot(k) - top(k)) * j) / down;
      at.push(...on(k * wide, lat, r).toArray());
      if (i === across || j === down) continue;
      const a = i * (down + 1) + j;
      faces.push(a, a + 1, a + down + 1, a + 1, a + down + 2, a + down + 1);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(at, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return new Mesh(shape, clay(color, { roughness: 0.5, side: DoubleSide }));
}

/** An open mouth with teeth and a tongue, as on the app's mark. */
function openMouth(wide: number, deep: number, high: number): Group {
  const mouth = new Group();
  const top = (k: number) => high + 0.05 * k * k;
  const round = (k: number) => Math.sqrt(Math.max(0, 1 - k ** 2)) ** 0.85;
  const foot = (k: number) => top(k) - deep * round(k);
  mouth.add(patch(wide, top, foot, 1.012, '#5a1a1c'));
  mouth.add(
    patch(
      wide * 0.9,
      (k) => top(k * 0.9),
      (k) => top(k * 0.9) - Math.min(deep * 0.3, deep * round(k * 0.9) * 0.9),
      1.022,
      '#fffaf2',
    ),
  );
  mouth.add(
    patch(
      wide * 0.55,
      (k) => foot(k * 0.55) + deep * 0.36 * round(k),
      (k) => foot(k * 0.55) + 0.012,
      1.02,
      '#e0665a',
    ),
  );
  const rim = Array.from({ length: 41 }, (_, i) => (i / 40) * 2 - 1);
  mouth.add(
    line(
      [
        ...rim.map((k) => on(k * wide, foot(k), 1.012)),
        ...rim.reverse().map((k) => on(k * wide, top(k), 1.012)),
      ],
      0.016,
      '#b0563f',
    ),
  );
  return mouth;
}
const curve = (wide: number, high: number, bend: number) =>
  Array.from({ length: 9 }, (_, i) => i / 4 - 1).map((k) =>
    on(k * wide, high + bend * k * k, 1.015),
  );

const MOUTHS: Readonly<Record<Mouth, () => Group>> = {
  smile: () => openMouth(0.44, 0.3, -0.2),
  laugh: () => openMouth(0.52, 0.4, -0.18),
  small: () => new Group().add(line(curve(0.24, -0.29, 0.05), 0.026, '#a8452f')),
};

/** The game's ball seen from afar and from above: larger pupils, the jumper lower and his own mouths. */
function dress(turner: Object3D, { mouth = REST, eyes }: Pose, hat: Hat): void {
  for (const part of turner.children) {
    const { geometry } = part as Mesh;
    if (geometry instanceof TorusGeometry && geometry.parameters.radius > R * 0.8) {
      part.position.y = -R * 0.69;
      part.scale.setScalar(0.87);
    }
    if (geometry instanceof SphereGeometry && geometry.parameters.thetaStart > Math.PI * 0.69) {
      // Knitted from a picture, it would be paler than its collar.
      ((part as Mesh).material as MeshStandardMaterial).color.multiplyScalar(0.6);
      (part as Mesh).geometry = new SphereGeometry(
        R * 1.035,
        48,
        20,
        0,
        Math.PI * 2,
        Math.PI * 0.745,
        Math.PI * 0.255,
      );
    }
    // The eyes, each with its gaze, are the only groups at their height; the mouths the only ones shown and hidden.
    if (part instanceof Group && part.children.length === 2 && part.children[1] instanceof Group) {
      part.children[1].scale.set(1.28, 1.28, 1);
      if (eyes) part.visible = false;
    }
  }
  if (eyes) {
    const bend = eyes === 'laugh' ? 0.17 : -0.09;
    for (const side of [-1, 1])
      turner.add(
        line(
          [-1, -0.5, 0, 0.5, 1].map((k) =>
            on(
              side * 0.36 + k * 0.19,
              0.17 + bend * (0.4 - k * k),
              hat === 'goggles' ? 1.16 : 1.03,
            ),
          ),
          0.034,
          '#3a2014',
        ),
      );
  }
  turner.add(MOUTHS[mouth]());
}

/** A mouth is lines on the face, below its middle: the game's grin, pout or open one. */
const LIPS = new Set(['b5533f', '5a1d1c']);
const isMouth = (part: Group): boolean =>
  part.children.some((one) => {
    const material = (one as Mesh).material as { color?: { getHexString(): string } } | undefined;
    return LIPS.has(material?.color?.getHexString() ?? '');
  });

export async function model(hat: Hat, at: number): Promise<string> {
  const { face, turn = 0, back = 0 } = POSES[at]!;
  const ball = makeBall();
  ball.face(face ?? {});
  for (let i = 0; i < 10; i++) ball.tick(0.16);
  // The game's own mouths are the three groups after his cheeks; the calm face shows only the grin.
  for (const one of ball.turner.children)
    if (one instanceof Group && one.visible && isMouth(one as Group)) one.visible = false;
  dress(ball.turner, POSES[at]!, hat);
  ball.turner.add(makeHat(hat));
  ball.hair.tuft.visible = LEAVES_TUFT.includes(hat);
  ball.hair.locks.visible = !HIDES_LOCKS.includes(hat);
  ball.turner.rotation.set(-0.2 - back, turn, 0);
  const all = new Group();
  all.add(ball.root);
  const file = (await new GLTFExporter().parseAsync(all, { binary: true })) as ArrayBuffer;
  let text = '';
  for (const byte of new Uint8Array(file)) text += String.fromCharCode(byte);
  return btoa(text);
}
