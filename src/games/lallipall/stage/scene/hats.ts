/** What he can put on. Each hangs on the ball's own group, so it flies with him. */
import {
  CircleGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { Hat } from '../../../../engine/lallipall';
import { RADIUS as R } from '../measures';
import { clay, joined, put } from './clay';

const TILT = -0.12;
const onHead = (tilt = TILT): Group => {
  const hat = new Group();
  hat.rotation.x = tilt;
  return hat;
};
const turned = (points: readonly (readonly [number, number])[], sides = 40) =>
  new LatheGeometry(
    points.map(([x, y]) => new Vector2(x, y)),
    sides,
  );
const ring = (radius: number, thick: number, sides = 50) =>
  new TorusGeometry(radius, thick, 10, sides).rotateX(Math.PI / 2);

/** A dome over his hair, and the ring it ends in. */
const DOME = R * 1.21;
const DOWN = Math.PI * 0.34;
const RIM = DOME * Math.sin(DOWN);
const LOW = DOME * Math.cos(DOWN);

/** Those under which his locks would stick out. */
export const HIDES_LOCKS: readonly Hat[] = ['bobble', 'sauna', 'propeller', 'tophat'];
/** Those that leave the tuft on the crown of his head. */
export const LEAVES_TUFT: readonly Hat[] = ['none', 'goggles'];

/** One of the moose's own antlers (`moose` in `art/animals.py`), from where it leaves the stem: a broad blade, for a narrow one with long points is a hand. */
const BLADE = [
  [-0.015, -0.02],
  [0.015, -0.028],
  [0.057, -0.018],
  [0.091, 0],
  [0.073, 0.012],
  [0.101, 0.036],
  [0.078, 0.04],
  [0.095, 0.07],
  [0.067, 0.064],
  [0.071, 0.096],
  [0.043, 0.076],
  [0.029, 0.098],
  [0.015, 0.062],
  [0.001, 0.03],
] as const;

const MAKE: Readonly<Record<Hat, () => Group>> = {
  none: () => new Group(),
  bobble: () => {
    const hat = onHead();
    const [red, white] = ['#c8323f', '#fff6e8'].map((c) => clay(c, { roughness: 0.95 })) as [
      ReturnType<typeof clay>,
      ReturnType<typeof clay>,
    ];
    put(hat, new SphereGeometry(DOME, 36, 16, 0, Math.PI * 2, 0, DOWN), red);
    put(hat, ring(RIM, 0.095, 60), white, 0, LOW);
    put(hat, ring(DOME * 0.6, 0.035), white, 0, DOME * 0.81);
    for (let i = 0; i < 26; i++) {
      const [round, down] = [i * 2.4, Math.acos(1 - (2 * (i + 0.5)) / 26)];
      put(
        hat,
        new SphereGeometry(0.075, 10, 8),
        white,
        Math.sin(down) * Math.cos(round) * 0.13,
        DOME + 0.13 + Math.cos(down) * 0.13,
        Math.sin(down) * Math.sin(round) * 0.13,
      );
    }
    return hat;
  },
  goggles: () => {
    const hat = new Group();
    for (const side of [-1, 1]) {
      const glass = new Group();
      glass.position.set(Math.sin(side * 0.36) * R * 1.02, 0.135, Math.cos(0.36) * R * 1.04);
      glass.rotation.y = side * 0.36;
      hat.add(glass);
      put(glass, new TorusGeometry(0.2, 0.05, 14, 36), clay('#1f7fc0', { roughness: 0.35 }));
      const pane = clay('#9fe3ff', { transparent: true, opacity: 0.32, roughness: 0.05 });
      put(glass, new CircleGeometry(0.19, 30), pane, 0, 0, 0.035).castShadow = false;
    }
    const strap = new TorusGeometry(R * 1.1, 0.035, 10, 60, Math.PI * 1.55)
      .rotateX(Math.PI / 2)
      .rotateY(Math.PI * 1.275);
    put(hat, strap, clay('#174f7a', { roughness: 0.5 }), 0, 0.16);
    return hat;
  },
  sauna: () => {
    const hat = onHead(-0.16);
    const shape = turned([
      [RIM * 1.2, LOW - 0.12],
      [RIM * 1.06, LOW + 0.02],
      [RIM * 0.98, LOW + 0.2],
      [RIM * 0.78, LOW + 0.48],
      [RIM * 0.42, LOW + 0.78],
      [RIM * 0.12, LOW + 0.98],
      [0.001, LOW + 1.02],
    ]);
    put(hat, shape, clay('#d9d2c2', { roughness: 1, side: DoubleSide }));
    const red = clay('#b5342c', { roughness: 0.9 });
    put(hat, ring(RIM * 1.2, 0.04, 60), red, 0, LOW - 0.12);
    put(hat, new TorusGeometry(0.07, 0.02, 8, 20), red, 0, LOW + 1.09);
    return hat;
  },
  wreath: () => {
    const hat = onHead(-0.2);
    const y = LOW + 0.1;
    put(hat, ring(RIM, 0.06), clay('#5b8f3c'), 0, y);
    // Daisy, cornflower and buttercup.
    const petals = ['#ffffff', '#3f66c9', '#f2b632'].map((c) => clay(c));
    const hearts = ['#f2b632', '#7a3f8f', '#7a3f8f'].map((c) => clay(c));
    for (let i = 0; i < 15; i++) {
      const round = (i / 15) * Math.PI * 2;
      const flower = new Group();
      flower.position.set(Math.sin(round) * RIM * 1.06, y + 0.05, Math.cos(round) * RIM * 1.06);
      flower.rotation.set(-0.5, round, 0, 'YXZ');
      hat.add(flower);
      for (let j = 0; j < 7; j++) {
        const at = (j / 7) * Math.PI * 2;
        const [x, up] = [Math.cos(at) * 0.07, Math.sin(at) * 0.07];
        put(flower, new SphereGeometry(0.052, 10, 8), petals[i % 3]!, x, up, 0.02).scale.z = 0.5;
      }
      put(flower, new SphereGeometry(0.042, 10, 8), hearts[i % 3]!, 0, 0, 0.05);
    }
    return hat;
  },
  propeller: () => {
    const hat = onHead(-0.1);
    const colors = ['#d2382f', '#f2b632', '#2c7fb8', '#4f9a4a'].map((c) =>
      clay(c, { roughness: 0.5 }),
    );
    for (let i = 0; i < 8; i++)
      put(
        hat,
        new SphereGeometry(DOME, 8, 16, (i * Math.PI) / 4, Math.PI / 4, 0, DOWN),
        colors[i % 4]!,
      );
    const peak = put(
      hat,
      new CylinderGeometry(RIM * 0.72, RIM * 0.72, 0.05, 30, 1, false, -Math.PI / 2, Math.PI),
      colors[2]!,
      0,
      LOW + 0.02,
      RIM * 0.62,
    );
    peak.rotation.x = 0.12;
    put(hat, new CylinderGeometry(0.03, 0.03, 0.2, 10), clay('#888888'), 0, DOME + 0.08);
    const blades = new Group();
    blades.position.y = DOME + 0.18;
    blades.name = SPINS;
    hat.add(blades);
    for (const side of [-1, 1]) {
      const blade = put(
        blades,
        new SphereGeometry(0.2, 16, 10),
        colors[side > 0 ? 0 : 1]!,
        side * 0.21,
      );
      blade.scale.set(1.1, 0.12, 0.42);
      blade.rotation.x = side * 0.4;
    }
    put(blades, new SphereGeometry(0.055, 12, 10), clay('#fff6e8'));
    return hat;
  },
  antlers: () => {
    const hat = onHead(-0.1);
    const horn = clay('#a87848');
    put(hat, new TorusGeometry(R * 1.1, 0.04, 10, 50, Math.PI), clay('#7a5330'), 0, 0.12);
    for (const side of [-1, 1]) {
      const stem = new CatmullRomCurve3([
        new Vector3(side * 0.4, 0.78, 0),
        new Vector3(side * 0.54, 0.88, 0),
        new Vector3(side * 0.7, 0.96, 0.02),
      ]);
      put(hat, new TubeGeometry(stem, 14, 0.07, 8), horn);
      const blade = new ExtrudeGeometry(
        new Shape(BLADE.map(([x, y]) => new Vector2(side * x * 5.3, y * 5.3))),
        { depth: 0.03, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4 },
      );
      put(hat, blade, horn, side * 0.68, 0.94);
    }
    return hat;
  },
  tophat: () => {
    const hat = onHead(-0.14);
    const shape = turned(
      [
        [RIM * 1.42, LOW + 0.05],
        [RIM * 1.3, LOW],
        [RIM * 0.93, LOW + 0.02],
        [RIM * 0.86, LOW + 0.3],
        [RIM * 0.9, LOW + 0.92],
        [RIM * 0.86, LOW + 0.96],
        [0.001, LOW + 0.97],
      ],
      48,
    );
    put(hat, shape, clay('#23222b', { roughness: 0.32, side: DoubleSide }));
    const band = new CylinderGeometry(RIM * 0.9, RIM * 0.94, 0.17, 40, 1, true);
    put(hat, band, clay('#c8323f', { roughness: 0.4 }), 0, LOW + 0.16);
    return hat;
  },
  crown: () => {
    const hat = onHead(-0.14);
    const gold = clay('#f0b429', { roughness: 0.25, metalness: 0.55, side: DoubleSide });
    const points = 8;
    const band = new CylinderGeometry(RIM * 1.04, RIM * 0.98, 0.5, points * 8, 1, true);
    const { position } = band.attributes;
    for (let i = 0; i < position!.count; i++) {
      if (position!.getY(i) <= 0) continue;
      const round = Math.atan2(position!.getZ(i), position!.getX(i)) / (Math.PI * 2);
      const k = Math.abs(((((round * points) % 1) + 1) % 1) - 0.5) * 2;
      position!.setY(i, 0.02 + k * 0.42);
    }
    band.computeVertexNormals();
    put(hat, band, gold, 0, LOW + 0.24);
    put(hat, ring(RIM * 0.99, 0.045), gold, 0, LOW + 0.02);
    const gems = ['#c8323f', '#2c7fb8', '#4f9a4a'].map((c) => clay(c, { roughness: 0.2 }));
    const pearl = clay('#ffffff', { roughness: 0.2 });
    for (let i = 0; i < points; i++) {
      const round = (i / points) * Math.PI * 2;
      const at = (angle: number, r: number) => [Math.cos(angle) * r, Math.sin(angle) * r] as const;
      const [x, z] = at(round, RIM * 1.04);
      put(hat, new SphereGeometry(0.06, 14, 10), gems[i % 3]!, x, LOW + 0.72, z);
      const [px, pz] = at(round + 0.39, RIM * 1.02);
      put(hat, new SphereGeometry(0.055, 14, 10), pearl, px, LOW + 0.18, pz);
    }
    return hat;
  },
};

/** The name of the part of a hat that turns by itself. */
export const SPINS = 'spins';
export function makeHat(kind: Hat): Group {
  const hat = MAKE[kind]();
  const blades = hat.getObjectByName(SPINS);
  blades?.removeFromParent();
  joined(hat);
  if (blades) hat.add(blades);
  return hat;
}
