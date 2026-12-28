/** Lallipall himself: a ball with a grin, swept hair and a turtleneck. */
import {
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Material,
  type Object3D,
} from 'three';
import { createRng } from '../../../../engine/rng';
import { RADIUS as R, type Point } from '../measures';
import { clay, joined, painted, put } from './clay';

/** How he looks: mouth `open`, eyes `wide`, `brow` up or, below 0, down; `x` and `y` are where he looks. */
export interface Face {
  open: number;
  wide: number;
  brow: number;
  x: number;
  y: number;
}
/** How one at this place is turned to have his face, tilted up a little, towards the eye. */
export const towards = (from: Point, eye: Point) => ({
  tilt: -0.62 * Math.atan2(eye.y - from.y, Math.hypot(eye.x - from.x, eye.z - from.z)),
  round: Math.atan2(eye.x - from.x, eye.z - from.z),
});
export const CALM: Face = { open: 0, wide: 1, brow: 0, x: 0, y: 0 };

/** A point on the ball: `lon` 0 is the middle of the face, `lat` 0 the equator. */
export const on = (lon: number, lat: number, r = R): Vector3 =>
  new Vector3(
    Math.sin(lon) * Math.cos(lat),
    Math.sin(lat),
    Math.cos(lon) * Math.cos(lat),
  ).multiplyScalar(r);

/** A tube through points; a tapered one is thin at its ends. */
function tube(points: Vector3[], radius: number, material: Material, tapered = false): Mesh {
  const curve = new CatmullRomCurve3(points);
  const [along, round] = [28, 10];
  const geometry = new TubeGeometry(curve, along, radius, round, false);
  if (tapered) {
    const { position } = geometry.attributes;
    const centre = new Vector3();
    const point = new Vector3();
    for (let i = 0; i <= along; i++) {
      const k = i / along;
      const thick = Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.88)) ** 0.7;
      curve.getPointAt(k, centre);
      for (let j = 0; j <= round; j++) {
        const at = i * (round + 1) + j;
        point.fromBufferAttribute(position!, at).sub(centre).multiplyScalar(thick).add(centre);
        position!.setXYZ(at, point.x, point.y, point.z);
      }
    }
    geometry.computeVertexNormals();
  }
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = true;
  return mesh;
}

const knit = () =>
  painted(
    32,
    32,
    (paint) => {
      paint.fillStyle = '#d2cdc0';
      paint.fillRect(0, 0, 32, 32);
      paint.lineWidth = 6;
      paint.lineCap = 'round';
      paint.strokeStyle = '#fffaf0';
      paint.beginPath();
      paint.moveTo(4, 4);
      paint.lineTo(16, 24);
      paint.lineTo(28, 4);
      paint.stroke();
    },
    [34, 16],
  );

const stubble = () =>
  painted(512, 256, (paint) => {
    const rng = createRng(7);
    paint.clearRect(0, 0, 512, 256);
    for (let i = 0; i < 2600; i++) {
      const [x, y] = [rng() * 512, rng() * 256];
      const edge = Math.min(1, y / 90) * Math.min(1, x / 60, (512 - x) / 60);
      paint.strokeStyle = `rgba(150,92,48,${0.5 * edge})`;
      paint.lineWidth = 1.6;
      paint.beginPath();
      paint.moveTo(x, y);
      paint.lineTo(x + rng() * 3 - 1.5, y + 6);
      paint.stroke();
    }
  });

/** The jumper's colour when nobody plays against anybody. */
export const OLIVE = '#a5935f';

export function makeBall() {
  /** Squashed upright, while he turns inside it. */
  const root = new Group();
  const turner = new Group();
  root.add(turner);
  const skin = clay('#eda57c', { roughness: 0.72 });
  const hair = clay('#6b3d20', { roughness: 0.6 });
  const hairLight = clay('#87502a', { roughness: 0.6 });
  const dark = clay('#1d1512', { roughness: 0.25 });
  const lip = clay('#b5533f', { roughness: 0.72 });

  put(turner, new SphereGeometry(R, 48, 36), skin);

  // The jumper is the bottom of the ball; the chin sits in its ribbed collar.
  const wool = clay(OLIVE, { map: knit(), roughness: 0.95 });
  const rib = clay(OLIVE, { roughness: 0.95 });
  const jumper = new SphereGeometry(
    R * 1.035,
    48,
    20,
    0,
    Math.PI * 2,
    Math.PI * 0.695,
    Math.PI * 0.305,
  );
  put(turner, jumper, wool);
  const collar = new TorusGeometry(R * 0.845, 0.105, 12, 240);
  const { position } = collar.attributes;
  const point = new Vector3();
  for (let i = 0; i < position!.count; i++) {
    point.fromBufferAttribute(position!, i);
    const angle = Math.atan2(point.y, point.x);
    const centre = new Vector3(Math.cos(angle), Math.sin(angle), 0).multiplyScalar(R * 0.845);
    point
      .sub(centre)
      .multiplyScalar(1 + 0.13 * Math.cos(angle * 60))
      .add(centre);
    position!.setXYZ(i, point.x, point.y, point.z * 1.25);
  }
  collar.computeVertexNormals();
  put(turner, collar, rib, 0, -R * 0.56).rotation.x = Math.PI / 2;

  const jaw = new SphereGeometry(
    R * 1.004,
    40,
    12,
    Math.PI * 0.12,
    Math.PI * 0.76,
    Math.PI * 0.55,
    Math.PI * 0.15,
  );
  const beard = clay('#ffffff', {
    map: stubble(),
    transparent: true,
    roughness: 0.9,
    depthWrite: false,
  });
  turner.add(new Mesh(jaw, beard));

  for (const side of [-1, 1]) {
    const ear = put(turner, new SphereGeometry(0.15, 20, 14), skin);
    ear.position.copy(on(side * 1.5, 0.02, R * 1.03));
    ear.scale.set(0.6, 1.15, 0.85);
    const inner = put(turner, new SphereGeometry(0.09, 14, 10), clay('#d9835f'));
    inner.position.copy(on(side * 1.42, 0.02, R * 1.1));
    inner.scale.set(0.5, 1.1, 0.8);
  }

  // Hair short at the sides, and locks swept over the forehead.
  const cap = put(
    turner,
    new SphereGeometry(R * 1.045, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
    hair,
    0,
    0.015,
  );
  cap.rotation.x = -0.62;
  const locks = new Group();
  turner.add(locks);
  for (let i = 0; i < 19; i++) {
    const k = i / 18;
    const lift = 1.09 + 0.07 * Math.sin(k * Math.PI);
    const [a, b] = [0.62 - k * 0.32, 0.8 + k * 0.62];
    const points = [
      on(a, b, R * 1.02),
      on(a - 0.34, b + 0.1 - k * 0.05, R * (lift + 0.05)),
      on(a - 0.85, b - 0.02 - k * 0.03, R * (lift + 0.03)),
      on(a - 1.42 - k * 0.2, b - 0.26 - k * 0.06, R * 1.05),
    ];
    locks.add(tube(points, 0.088 - k * 0.012, i % 3 === 1 ? hairLight : hair, true));
  }
  joined(locks);
  const tuft = new Group();
  for (const [x, long] of [
    [-0.04, 0.2],
    [0.03, 0.25],
    [0.1, 0.18],
  ] as const) {
    const points = [
      new Vector3(x, 0, 0),
      new Vector3(x + 0.02, long * 0.6, -0.03),
      new Vector3(x + 0.12, long, -0.05),
    ];
    tuft.add(tube(points, 0.03, hairLight, true));
  }
  joined(tuft);
  tuft.position.copy(on(0.2, 1.42, R * 1.06));
  turner.add(tuft);

  const eyes = [-1, 1].map((side) => {
    const eye = new Group();
    eye.position.copy(on(side * 0.36, 0.17, R * 0.9));
    eye.rotation.y = side * 0.2;
    put(eye, new SphereGeometry(0.168, 28, 20), clay('#fffaf2', { roughness: 0.22 })).castShadow =
      false;
    const gaze = new Group();
    eye.add(gaze);
    const disc = (r: number, x: number, y: number, z: number, material: Material) => {
      const one = new Mesh(new SphereGeometry(r, 20, 12), material);
      one.position.set(x, y, z);
      one.scale.z = 0.35;
      gaze.add(one);
    };
    disc(0.084, 0, 0, 0.146, clay('#77805f', { roughness: 0.25 }));
    disc(0.05, 0, 0, 0.163, dark);
    disc(0.017, 0.024, 0.028, 0.186, new MeshBasicMaterial({ color: '#fff' }));
    turner.add(eye);
    return { eye, gaze };
  });
  const browHair = clay('#8f5930');
  const brows = [-1, 1].map((side) => {
    const brow = new Group();
    const points = [
      on(side * 0.13, 0.52, R * 1.03),
      on(side * 0.36, 0.57, R * 1.05),
      on(side * 0.64, 0.4, R * 1.02),
    ];
    brow.add(tube(points, 0.042, browHair, true));
    turner.add(brow);
    return brow;
  });

  const nose = put(turner, new SphereGeometry(0.105, 22, 16), clay('#e8936c'));
  nose.position.copy(on(0, -0.04, R * 1.05));
  nose.scale.set(1.08, 0.95, 0.95);
  for (const side of [-1, 1]) {
    const cheek = new Mesh(new SphereGeometry(0.15, 20, 14), clay('#ea8463'));
    cheek.position.copy(on(side * 0.6, -0.12, R * 0.915));
    cheek.receiveShadow = true;
    turner.add(cheek);
  }

  // Three mouths: the wide grin, the open one for flying, and one that hangs down.
  const smile = (bend: number, wide: number, low: number) =>
    [-0.6, -0.42, -0.2, 0, 0.2, 0.42, 0.6].map((k) =>
      on(k * wide, low - bend * Math.cos(k * 2.3), R * 1.012),
    );
  const grin = new Group();
  grin.add(tube(smile(0.14, 1, -0.23), 0.026, lip));
  for (const side of [-1, 1]) {
    const corner = [
      on(side * 0.6, -0.15, R * 1.01),
      on(side * 0.665, -0.23, R * 1.018),
      on(side * 0.63, -0.33, R * 1.005),
    ];
    grin.add(tube(corner, 0.017, clay('#c9714f'), true));
  }
  const pout = new Group();
  pout.add(tube(smile(-0.12, 0.7, -0.43), 0.026, lip));
  const open = new Group();
  const hole = new Mesh(new SphereGeometry(0.17, 24, 16), clay('#5a1d1c'));
  hole.scale.set(1.15, 1, 0.42);
  const tongue = new Mesh(new SphereGeometry(0.1, 16, 12), clay('#d9675d'));
  tongue.position.set(0, -0.07, 0.035);
  tongue.scale.set(1.1, 0.7, 0.5);
  const teeth = new Mesh(new SphereGeometry(0.1, 16, 12), clay('#fffaf2'));
  teeth.position.set(0, 0.115, 0.025);
  teeth.scale.set(1.2, 0.42, 0.5);
  open.add(hole, tongue, teeth);
  open.position.copy(on(0, -0.35, R * 0.985));
  open.rotation.x = 0.33;
  turner.add(grin, pout, open);

  // A lily pad on his head after a swim.
  const pad = new CylinderGeometry(0.42, 0.4, 0.045, 32, 1, false, 0.3, Math.PI * 2 - 0.6);
  const lily = put(turner, pad, clay('#5f9a45'), 0.06, R * 1.17, 0.05);
  lily.rotation.set(0.12, 0.4, -0.16);
  lily.visible = false;

  const now: Face = { ...CALM };
  let want: Face = CALM;
  let blink = 2;
  let clock = 0;
  const near = (key: keyof Face, k: number) => {
    now[key] += (want[key] - now[key]) * k;
  };
  return {
    root,
    turner,
    lily,
    /** What a hat may hide. */
    hair: { tuft, locks },
    wear: (color: string) => {
      wool.color.set(color);
      rib.color.set(color).multiplyScalar(0.86);
    },
    face: (face: Partial<Face>) => {
      want = { ...CALM, ...face };
    },
    tick: (dt: number) => {
      clock += dt;
      const k = 1 - Math.exp(-dt * 13);
      for (const key of ['open', 'wide', 'brow', 'x', 'y'] as const) near(key, k);
      blink -= dt;
      const shut = blink < 0 ? Math.max(0.07, Math.abs(blink + 0.075) / 0.075) : 1;
      if (blink < -0.15) blink = 1.6 + Math.random() * 3;
      for (const { eye, gaze } of eyes) {
        eye.scale.set(now.wide, now.wide * Math.min(1, shut), now.wide);
        gaze.rotation.set(-now.y, now.x, 0);
      }
      const sad = now.brow < -0.3;
      brows.forEach((brow, i) => {
        brow.position.y = (i === 0 ? 0.02 : 0) + Math.max(0, now.brow) * 0.08;
        brow.rotation.z = sad ? (i === 0 ? 1 : -1) * -now.brow * 0.16 : 0;
      });
      show(grin, !sad ? 1 - now.open : 0);
      show(pout, sad ? 1 - now.open : 0);
      show(open, now.open);
      tuft.rotation.z = Math.sin(clock * 5) * 0.06;
    },
  };
}

const show = (mouth: Object3D, much: number) => {
  mouth.scale.setScalar(Math.max(0.001, much));
  mouth.visible = much > 0.4;
};
