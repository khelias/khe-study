/**
 * The heads of Lallipall's friends. This file is their source; `friendModels.test.ts` holds how light each
 * is to draw. Their likeness was never under the earlier MIT licence (`LICENSE`).
 */
import * as T from 'three';
import { createRng } from '../../../../engine/rng';
import { on } from './ball';
import { clay, put, painted } from './clay';
import { RADIUS as R } from '../measures';

const few = (r: number, n: number | undefined, most: number) =>
  Math.max(5, Math.min(n ?? 32, most, Math.round(8 + r * 34)));
class Sph extends T.SphereGeometry {
  constructor(r = 1, w?: number, h?: number, ...more: number[]) {
    super(r, few(r, w, 36), few(r * 0.8, h, 24), ...more);
  }
}
class Tor extends T.TorusGeometry {
  constructor(r = 1, thick = 0.4, round?: number, along?: number, arc?: number) {
    super(r, thick, few(thick, round, 8), (along ?? 48) > 100 ? 160 : few(r, along, 28), arc);
  }
}
const { Vector3: V, Group, Mesh, CylinderGeometry: Cyl } = T;
const PI = Math.PI;
export function tube(
  points: T.Vector3[],
  radius: number,
  m: T.Material,
  taper: 0 | 1 | 2 = 0,
  wanted = 28,
) {
  const seg = wanted > 60 ? 48 : Math.max(5, Math.round(wanted * 0.4));
  const c = new T.CatmullRomCurve3(points),
    round = radius > 0.03 ? 6 : 5,
    g = new T.TubeGeometry(c, seg, radius, round, false);
  if (taper) {
    const p = g.attributes.position!,
      o = new V(),
      q = new V();
    for (let i = 0; i <= seg; i++) {
      const k = i / seg;
      const th =
        taper === 1
          ? Math.sin(PI * Math.min(1, 0.12 + k * 0.88)) ** 0.7
          : Math.max(0.05, 1 - k ** 2.2);
      c.getPointAt(k, o);
      for (let j = 0; j <= round; j++) {
        const a = i * (round + 1) + j;
        q.fromBufferAttribute(p, a).sub(o).multiplyScalar(th).add(o);
        p.setXYZ(a, q.x, q.y, q.z);
      }
    }
    g.computeVertexNormals();
  }
  const mesh = new Mesh(g, m);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
const lathe = (pts: number[][], n = 48) =>
  new T.LatheGeometry(
    pts.map(([x, y]) => new T.Vector2(x, y)),
    n,
  );

interface Look {
  skin: string;
  blush: string;
  nose: string;
  noseSize: [number, number, number];
  iris: string;
  eye?: number;
  gap?: number;
  eyeY?: number;
  brow: string;
  browPts: number[][];
  browThick: number;
  jumper: string;
  collar?: string;
  lid?: number;
  gaze?: [number, number];
}
function base(l: Look) {
  const g = new Group();
  const skin = clay(l.skin, { roughness: 0.72 });
  put(g, new Sph(R, 64, 48), skin);
  const wool = clay(l.jumper, { roughness: 0.95 });
  put(g, new Sph(R * 1.035, 48, 20, 0, PI * 2, PI * 0.72, PI * 0.28), wool);
  for (const s of [-1, 1]) {
    const e = put(g, new Sph(0.15, 20, 14), skin);
    e.position.copy(on(s * 1.5, 0.02, R * 1.03));
    e.scale.set(0.6, 1.15, 0.85);
    const i = put(g, new Sph(0.09, 14, 10), clay(l.blush));
    i.position.copy(on(s * 1.42, 0.02, R * 1.1));
    i.scale.set(0.5, 1.1, 0.8);
  }
  const er = l.eye ?? 0.168,
    gap = l.gap ?? 0.36,
    ey = l.eyeY ?? 0.17;
  for (const s of [-1, 1]) {
    const eye = new Group();
    eye.name = 'eye';
    eye.position.copy(on(s * gap, ey, R * 0.9));
    eye.rotation.y = s * 0.2;
    g.add(eye);
    put(eye, new Sph(er, 28, 20), clay('#fffaf2', { roughness: 0.22 })).castShadow = false;
    const gaze = new Group();
    eye.add(gaze);
    gaze.rotation.set(-(l.gaze?.[1] ?? 0), l.gaze?.[0] ?? 0, 0);
    const k = er / 0.168;
    const disc = (r: number, x: number, y: number, z: number, m: T.Material) => {
      const o = new Mesh(new Sph(r * k, 20, 12), m);
      o.position.set(x * k, y * k, z * k);
      o.scale.z = 0.35;
      gaze.add(o);
    };
    disc(0.1, 0, 0, 0.143, clay(l.iris, { roughness: 0.25 }));
    disc(0.062, 0, 0, 0.161, clay('#1d1512', { roughness: 0.2 }));
    disc(0.02, 0.026, 0.032, 0.186, new T.MeshBasicMaterial({ color: '#fff' }));
    if (l.lid) {
      const lid = put(eye, new Sph(er * 1.07, 28, 16, 0, PI * 2, 0, PI * l.lid), skin);
      lid.rotation.x = 0.12;
      lid.castShadow = false;
    }
    g.add(
      tube(
        l.browPts.map(([a, b, r]) => on(s * a!, b!, R * (r ?? 1.04))),
        l.browThick,
        clay(l.brow),
        1,
      ),
    );
  }
  const n = put(g, new Sph(0.105, 22, 16), clay(l.nose));
  n.position.copy(on(0, -0.04, R * 1.05));
  n.scale.set(...l.noseSize);
  for (const s of [-1, 1]) {
    const c = new Mesh(new Sph(0.15, 20, 14), clay(l.blush));
    c.position.copy(on(s * 0.62, -0.12, R * 0.915));
    g.add(c);
  }
  return { g, skin, wool };
}

function patch(
  w: number,
  top: (k: number) => number,
  foot: (k: number) => number,
  r: number,
  color: string,
  lon = 0,
) {
  const A = 44,
    D = 14,
    at: number[] = [],
    f: number[] = [];
  for (let i = 0; i <= A; i++) {
    const k = (i / A) * 2 - 1;
    for (let j = 0; j <= D; j++) {
      at.push(...on(lon + k * w, top(k) + ((foot(k) - top(k)) * j) / D, R * r).toArray());
      if (i < A && j < D) {
        const a = i * (D + 1) + j;
        f.push(a, a + 1, a + D + 1, a + 1, a + D + 2, a + D + 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3));
  g.setIndex(f);
  g.computeVertexNormals();
  return new Mesh(g, clay(color, { roughness: 0.5, side: T.DoubleSide }));
}
function mouth(
  w: number,
  deep: number,
  high: number,
  o: {
    bend?: number;
    teeth?: number;
    gap?: boolean;
    tongue?: boolean;
    lip?: string;
    lon?: number;
    lipThick?: number;
  } = {},
) {
  const m = new Group(),
    b = o.bend ?? 0.05,
    lon = o.lon ?? 0;
  const top = (k: number) => high + b * k * k,
    rd = (k: number) => Math.sqrt(Math.max(0, 1 - k * k)) ** 0.85,
    foot = (k: number) => top(k) - deep * rd(k);
  m.add(patch(w, top, foot, 1.012, '#5a1a1c', lon));
  const t = o.teeth ?? 0.32;
  if (t)
    m.add(
      patch(
        w * 0.9,
        (k) => top(k * 0.9),
        (k) => top(k * 0.9) - Math.min(deep * t, deep * rd(k * 0.9) * 0.92),
        1.022,
        '#fffaf2',
        lon,
      ),
    );
  if (o.gap)
    m.add(
      patch(
        0.035,
        () => high + 0.002,
        () => high - deep * t - 0.012,
        1.028,
        '#5a1a1c',
        lon + 0.045,
      ),
    );
  if (o.tongue !== false)
    m.add(
      patch(
        w * 0.55,
        (k) => foot(k * 0.55) + deep * 0.34 * rd(k),
        (k) => foot(k * 0.55) + 0.012,
        1.02,
        '#e0665a',
        lon,
      ),
    );
  const rim = Array.from({ length: 41 }, (_, i) => (i / 40) * 2 - 1);
  m.add(
    tube(
      [
        ...rim.map((k) => on(lon + k * w, foot(k), R * 1.012)),
        ...[...rim].reverse().map((k) => on(lon + k * w, top(k), R * 1.012)),
      ],
      o.lipThick ?? 0.016,
      clay(o.lip ?? '#b0563f'),
      0,
      90,
    ),
  );
  return m;
}
const collarRing = (g: T.Group, color: string, thick = 0.105, y = -0.56, ribs = 60) => {
  const c = new Tor(R * 0.845, thick, 12, 240),
    p = c.attributes.position!,
    q = new V();
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i);
    const a = Math.atan2(q.y, q.x),
      o = new V(Math.cos(a), Math.sin(a), 0).multiplyScalar(R * 0.845);
    q.sub(o)
      .multiplyScalar(1 + (ribs ? 0.13 * Math.cos(a * ribs) : 0))
      .add(o);
    p.setXYZ(i, q.x, q.y, q.z * 1.25);
  }
  c.computeVertexNormals();
  const m = put(g, c, clay(color, { roughness: 0.95 }), 0, R * y);
  m.rotation.x = PI / 2;
  return m;
};

function krastu() {
  const { g } = base({
    skin: '#eaa680',
    blush: '#e58766',
    nose: '#e48f6b',
    noseSize: [1.12, 1.05, 1.05],
    iris: '#6f8794',
    eye: 0.158,
    gap: 0.35,
    eyeY: 0.13,
    brow: '#75675a',
    browThick: 0.05,
    browPts: [
      [0.14, 0.5, 1.04],
      [0.38, 0.56, 1.06],
      [0.66, 0.42, 1.03],
    ],
    jumper: '#2f3f5c',
    lid: 0.2,
  });
  g.add(
    mouth(0.4, 0.19, -0.25, {
      teeth: 0.62,
      bend: 0.1,
      lip: '#c9785c',
      lipThick: 0.013,
      tongue: false,
    }),
  );
  for (const s of [-1, 1])
    g.add(
      tube(
        [on(s * 0.57, -0.02, R * 1.0), on(s * 0.63, -0.16, R * 1.012), on(s * 0.58, -0.3, R * 1.0)],
        0.014,
        clay('#cf7a57'),
        1,
      ),
    );
  const st = painted(512, 256, (p) => {
    const r = createRng(9);
    p.clearRect(0, 0, 512, 256);
    for (let i = 0; i < 2400; i++) {
      const x = r() * 512,
        y = r() * 256,
        e = Math.min(1, y / 90) * Math.min(1, x / 60, (512 - x) / 60);
      p.strokeStyle = `rgba(120,112,104,${0.42 * e})`;
      p.lineWidth = 1.8;
      p.beginPath();
      p.moveTo(x, y);
      p.lineTo(x + r() * 3 - 1.5, y + 6);
      p.stroke();
    }
  });
  g.add(
    new Mesh(
      new Sph(R * 1.005, 40, 12, PI * 0.12, PI * 0.76, PI * 0.55, PI * 0.17),
      clay('#fff', { map: st, transparent: true, depthWrite: false }),
    ),
  );
  const b1 = clay('#a7a8a6', { roughness: 0.7 }),
    b2 = clay('#8d8d89', { roughness: 0.7 }),
    r = createRng(31);
  const cap = put(g, new Sph(R * 1.04, 40, 20, 0, PI * 2, 0, PI * 0.5), b1, 0, 0.01);
  cap.rotation.x = -0.62;
  for (let i = 0; i < 120; i++) {
    const sd = i % 2 ? 1 : -1,
      lon = sd * (0.62 + r() * 1.25),
      lat = 0.36 + r() * 0.5 + (Math.abs(lon) < 0.95 ? 0.22 : 0);
    g.add(
      tube(
        [
          on(lon, lat + 0.07, R * 1.03),
          on(lon + sd * 0.03, lat, R * 1.062),
          on(lon + sd * 0.05, lat - 0.09, R * 1.04),
        ],
        0.028,
        i % 3 ? b1 : b2,
        1,
        8,
      ),
    );
  }
  for (let i = 0; i < 21; i++) {
    const k = (i / 20) * 2 - 1;
    g.add(
      tube(
        [
          on(k * 0.66, 0.98, R * 1.04),
          on(k * 0.66 + 0.02, 0.88, R * 1.085),
          on(k * 0.66 + 0.05, 0.79, R * 1.05),
        ],
        0.036,
        i % 3 ? b1 : b2,
        1,
        8,
      ),
    );
  }
  collarRing(g, '#3a4d70', 0.1, -0.6, 50);

  const br = clay('#7a5b34', { roughness: 0.9 }),
    bt = clay('#a8568c', { roughness: 0.8 });
  for (const [a, b] of [
    [-0.42, -0.66],
    [0.3, -0.72],
    [0.78, -0.6],
    [-0.95, -0.62],
  ] as const) {
    const q = new Group();
    q.position.copy(on(a, b, R * 1.13));
    q.lookAt(on(a, b, R * 3));
    g.add(q);
    put(q, new Sph(0.075, 14, 10), br);
    for (let i = 0; i < 18; i++) {
      const z = 1 - (i + 0.5) / 12,
        t = i * 2.4,
        w = Math.sqrt(Math.max(0, 1 - z * z));
      const c = put(
        q,
        new T.ConeGeometry(0.012, 0.06, 5),
        br,
        Math.cos(t) * w * 0.085,
        Math.sin(t) * w * 0.085,
        z * 0.085,
      );
      c.quaternion.setFromUnitVectors(
        new V(0, 1, 0),
        new V(Math.cos(t) * w, Math.sin(t) * w, z).normalize(),
      );
    }
    put(q, new Sph(0.04, 12, 8), bt, 0, 0, 0.062);
  }

  const hat = new Group();
  hat.position.y = R * 0.68;
  hat.rotation.set(-0.24, 0, 0.06);
  g.add(hat);
  const felt = clay('#6b7a45', { roughness: 1, side: T.DoubleSide });
  put(
    hat,
    lathe([
      [0.001, 0.78],
      [0.2, 0.77],
      [0.42, 0.7],
      [0.56, 0.52],
      [0.63, 0.3],
      [0.68, 0.1],
      [0.74, 0.04],
      [1.02, 0.0],
      [1.16, 0.05],
      [1.17, 0.08],
      [1.02, 0.045],
      [0.74, 0.085],
    ]),
    felt,
  );
  put(hat, new Tor(0.665, 0.05, 10, 50).rotateX(PI / 2).scale(1, 1.7, 1), clay('#5a3a22'), 0, 0.15);
  const leaf = (x: number, y: number, z: number, c: string, rz: number) => {
    const m = put(hat, new Sph(0.13, 16, 10), clay(c), x, y, z);
    m.scale.set(0.42, 1.2, 0.16);
    m.rotation.set(-0.2, 0.5, rz);
  };
  leaf(0.42, 0.32, 0.56, '#8fae4e', -0.7);
  leaf(0.52, 0.34, 0.44, '#d98b2e', -1.25);
  for (const [x, h, q] of [
    [0.3, 0.07, 0.65],
    [0.2, 0.05, 0.68],
  ] as const) {
    put(
      hat,
      new Sph(q === 0.65 ? 0.06 : 0.045, 14, 10),
      clay('#c5303a', { roughness: 0.35 }),
      x,
      0.17 + h * 0.3,
      q,
    );
  }

  const bird = new Group();
  bird.position.set(-0.24, 0.86, 0.12);
  bird.rotation.y = 0.55;
  bird.scale.setScalar(1.35);
  hat.add(bird);
  put(bird, new Sph(0.13, 20, 16), clay('#f0c83c')).scale.set(0.95, 0.95, 1.15);
  put(bird, new Sph(0.095, 20, 16), clay('#22262b'), 0, 0.13, 0.06);
  for (const s of [-1, 1]) {
    const ch = put(bird, new Sph(0.045, 12, 10), clay('#fff'), s * 0.066, 0.12, 0.1);
    ch.scale.set(0.5, 0.9, 1);
    put(bird, new Sph(0.014, 8, 8), clay('#fff'), s * 0.045, 0.165, 0.13);
    const w = put(bird, new Sph(0.1, 16, 12), clay('#6f8fa8'), s * 0.105, 0.0, -0.04);
    w.scale.set(0.35, 0.7, 1.25);
  }
  const beak = put(bird, new T.ConeGeometry(0.02, 0.06, 10), clay('#3a3a3a'), 0, 0.125, 0.17);
  beak.rotation.x = PI / 2;
  const tl = put(bird, new Sph(0.08, 12, 8), clay('#4f6f8a'), 0, 0.0, -0.2);
  tl.scale.set(0.45, 0.2, 1.5);
  tl.rotation.x = 0.25;
  put(bird, new Sph(0.05, 10, 8), clay('#22262b'), 0, 0, 0.125).scale.set(0.35, 1.6, 0.6);
  return g;
}

function nunnu() {
  const { g } = base({
    skin: '#f0b592',
    blush: '#ea8f72',
    nose: '#e99d7c',
    noseSize: [1.15, 1.05, 1.12],
    iris: '#7d9488',
    eye: 0.178,
    gap: 0.36,
    eyeY: 0.09,
    brow: '#6a5140',
    browThick: 0.042,
    browPts: [
      [0.13, 0.345, 1.09],
      [0.37, 0.415, 1.11],
      [0.67, 0.33, 1.06],
    ],
    jumper: '#2f3f5c',
    gaze: [0.08, 0.06],
  });

  const lip = clay('#cf7f6c', { roughness: 0.55 });
  g.add(
    tube(
      [on(-0.36, -0.22), on(-0.22, -0.31), on(0, -0.35), on(0.24, -0.3), on(0.4, -0.17)].map((p) =>
        p.multiplyScalar(1.035),
      ),
      0.034,
      lip,
    ),
  );
  g.add(
    tube(
      [-1, -0.5, 0, 0.5, 1].map((k) => on(0.0 + k * 0.15, -0.4 + 0.025 * k * k, R * 1.026)),
      0.03,
      clay('#da9080', { roughness: 0.55 }),
      1,
    ),
  );

  const st = painted(512, 256, (p) => {
    const r = createRng(5);
    p.clearRect(0, 0, 512, 256);
    for (let i = 0; i < 2600; i++) {
      const x = r() * 512,
        y = r() * 256,
        e = Math.min(1, y / 90) * Math.min(1, x / 60, (512 - x) / 60);
      p.strokeStyle = `rgba(98,72,52,${0.4 * e})`;
      p.lineWidth = 1.8;
      p.beginPath();
      p.moveTo(x, y);
      p.lineTo(x + r() * 3 - 1.5, y + 6);
      p.stroke();
    }
  });
  g.add(
    new Mesh(
      new Sph(R * 1.005, 40, 12, PI * 0.12, PI * 0.76, PI * 0.55, PI * 0.17),
      clay('#fff', { map: st, transparent: true, depthWrite: false }),
    ),
  );
  const b1 = clay('#6b4f3b', { roughness: 0.85 }),
    b2 = clay('#7f6048', { roughness: 0.85 }),
    r = createRng(41);
  for (let i = 0; i < 230; i++) {
    const lon = (r() * 2 - 1) * 0.5,
      k = lon / 0.5,
      top = -0.45 + 0.1 * k * k,
      lat = top - r() * (0.2 - 0.07 * k * k);
    g.add(
      tube(
        [
          on(lon, lat + 0.03, R * 1.004),
          on(lon + (r() - 0.5) * 0.03, lat, R * 1.03),
          on(lon + (r() - 0.5) * 0.05, lat - 0.05, R * 1.025),
        ],
        0.013,
        i % 3 ? b1 : b2,
        1,
        7,
      ),
    );
  }
  for (let i = 0; i < 90; i++) {
    const lon = (r() * 2 - 1) * 0.27,
      lat = -0.185 - 0.1 * lon * lon - r() * 0.04;
    g.add(
      tube(
        [
          on(lon, lat + 0.02, R * 1.004),
          on(lon + lon * 0.05, lat - 0.005, R * 1.024),
          on(lon + lon * 0.12, lat - 0.035, R * 1.016),
        ],
        0.011,
        i % 3 ? b1 : b2,
        1,
        7,
      ),
    );
  }

  const navy = clay('#34476a', { roughness: 0.85 }),
    lime = clay('#c9d62c', { roughness: 0.7 });
  put(g, new Tor(R * 0.77, 0.13, 14, 80).rotateX(PI / 2).scale(1, 1.1, 1), navy, 0, -R * 0.68);
  put(g, new Tor(R * 0.9, 0.036, 10, 80).rotateX(PI / 2).scale(1, 1, 1), lime, 0, -R * 0.625);
  for (const s of [-1, 1]) {
    const v = new Mesh(
      new Sph(R * 1.055, 14, 16, PI / 2 + s * 0.62 - 0.2, 0.4, PI * 0.74, PI * 0.26),
      lime,
    );
    g.add(v);
  }
  g.add(
    tube(
      [
        on(0, -0.62, R * 1.17),
        on(0, -0.76, R * 1.15),
        on(0, -0.95, R * 1.06),
        on(0, -1.2, R * 1.05),
      ],
      0.018,
      clay('#20283a'),
    ),
  );
  put(g, new Sph(0.04, 12, 10), clay('#dfe5ea', { roughness: 0.3 })).position.copy(
    on(0, -0.69, R * 1.185),
  );
  const hair = clay('#5d4636', { roughness: 0.8 });
  const cap = put(g, new Sph(R * 1.03, 40, 20, 0, PI * 2, 0, PI * 0.5), hair);
  cap.rotation.x = -0.8;
  const h = new Group();
  h.position.y = R * 0.55;
  h.rotation.x = -0.25;
  g.add(h);
  const y = clay('#f7c21a', { roughness: 0.32, side: T.DoubleSide });
  put(h, new Sph(R * 1.14, 56, 28, 0, PI * 2, 0, PI * 0.5), y).scale.y = 0.88;
  put(h, new Tor(R * 1.14, 0.04, 10, 70).rotateX(PI / 2), y);
  const peak = put(
    h,
    new Cyl(R * 0.98, R * 0.98, 0.05, 50, 1, false, -PI / 2, PI),
    y,
    0,
    0.0,
    R * 0.36,
  );
  peak.scale.set(1, 1, 1.05);
  peak.rotation.x = 0.14;
  for (const [x, w] of [
    [0, 0.1],
    [-0.27, 0.055],
    [0.27, 0.055],
  ] as const) {
    const pts = Array.from({ length: 15 }, (_, i) => {
      const a = -1.18 + (i / 14) * 2.36;
      const rr = R * 1.15 * Math.cos(x * 0.9);
      return new V(x, Math.cos(a) * rr * 0.885, Math.sin(a) * rr);
    });
    h.add(tube(pts, w, y, 1, 40));
  }
  const lamp = put(
    h,
    new Cyl(0.13, 0.15, 0.1, 28),
    clay('#3c4146', { roughness: 0.5 }),
    0,
    0.38,
    R * 1.08,
  );
  lamp.rotation.x = PI / 2 - 0.42;
  const gl = put(
    h,
    new Cyl(0.1, 0.1, 0.03, 28),
    clay('#fff6cf', { emissive: '#ffe9a0', emissiveIntensity: 0.5, roughness: 0.2 }),
    0,
    0.405,
    R * 1.135,
  );
  gl.rotation.x = PI / 2 - 0.42;
  const pen = new Group();
  pen.position.copy(on(1.22, 0.3, R * 1.2));
  pen.rotation.set(1.05, 0.1, 0.35);
  pen.scale.setScalar(1.15);
  g.add(pen);
  put(pen, new Cyl(0.035, 0.035, 0.62, 6), clay('#d6322c', { roughness: 0.5 }));
  put(pen, new T.ConeGeometry(0.035, 0.09, 6), clay('#ecc99a'), 0, 0.355);
  put(pen, new T.ConeGeometry(0.014, 0.035, 6), clay('#222'), 0, 0.385);
  g.scale.set(1.07, 0.98, 1.07);
  return g;
}

function ossu() {
  const { g } = base({
    skin: '#efaa88',
    blush: '#ea7f63',
    nose: '#e88a69',
    noseSize: [1.2, 1.1, 1.15],
    iris: '#7489a0',
    eye: 0.16,
    gap: 0.35,
    eyeY: 0.13,
    brow: '#7a5232',
    browThick: 0.05,
    browPts: [
      [0.13, 0.46, 1.04],
      [0.36, 0.55, 1.06],
      [0.65, 0.42, 1.03],
    ],
    jumper: '#fbf8f1',
    gaze: [0.06, 0],
  });
  const h1 = clay('#7a5130', { roughness: 0.65 }),
    h2 = clay('#94683f', { roughness: 0.65 }),
    h3 = clay('#8a5a36', { roughness: 0.8 }),
    h4 = clay('#a06c42', { roughness: 0.8 }),
    r = createRng(17);

  const inMouth = (lon: number, lat: number) => Math.abs(lon) < 0.33 && lat > -0.44 && lat < -0.27;
  for (let i = 0; i < 620; i++) {
    const k = r() * 2 - 1,
      lon = k * 1.3,
      top = -0.33 + 0.5 * Math.abs(k) ** 2.6,
      lat = top - r() * 0.42;
    if (inMouth(lon, lat)) continue;
    g.add(
      tube(
        [
          on(lon, lat + 0.05, R * 1.0),
          on(lon + 0.01 * k, lat, R * 1.045),
          on(lon + 0.03 * k, lat - 0.12, R * 1.03),
        ],
        0.031,
        i % 3 ? h3 : h4,
        1,
        6,
      ),
    );
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      g.add(
        tube(
          [
            on(s * (0.02 + t * 0.3), -0.185 - t * 0.025, R * 1.03),
            on(s * (0.05 + t * 0.32), -0.235 - t * 0.035, R * 1.075),
            on(s * (0.08 + t * 0.35), -0.285 - t * 0.05, R * 1.035),
          ],
          0.04,
          i % 3 ? h3 : h4,
          1,
          8,
        ),
      );
    }
  g.add(
    tube(
      [-1, -0.5, 0, 0.5, 1].map((k) => on(k * 0.3, -0.365 + 0.075 * k * k, R * 1.03)),
      0.026,
      clay('#c0614c'),
    ),
  );
  const cap = put(g, new Sph(R * 1.05, 40, 20, 0, PI * 2, 0, PI * 0.5), h1, 0, 0.01);
  cap.rotation.x = -0.66;

  const curl = (lon: number, lat: number, size: number, m: T.Material, turn: number) => {
    const c = on(lon, lat, R * 1.1),
      n = c.clone().normalize(),
      u = new V(0, 1, 0).cross(n).normalize(),
      v = n.clone().cross(u);
    const pts = Array.from({ length: 14 }, (_, i) => {
      const t = i / 13,
        a = turn + t * PI * 2.7,
        q = size * (1 - t * 0.62);
      return c
        .clone()
        .addScaledVector(u, Math.cos(a) * q)
        .addScaledVector(v, Math.sin(a) * q)
        .addScaledVector(n, 0.03 + t * 0.075);
    });
    g.add(tube(pts, size * 0.36, m, 1, 34));
  };
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 9; i++) {
      const k = (i / 8) * 2 - 1;
      curl(
        k * 0.82 + (row ? 0.06 : 0),
        0.76 + row * 0.2 - 0.1 * Math.abs(k) + (r() - 0.5) * 0.06,
        0.135 + r() * 0.03,
        i % 2 ? h1 : h2,
        r() * 6,
      );
    }
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++)
      curl(s * (1.08 + i * 0.17), 0.48 + (i % 2) * 0.16, 0.12, i % 2 ? h2 : h1, r() * 6);
  const white = clay('#fffdf7', { roughness: 0.9 });
  {
    const c = put(g, new Tor(R * 0.72, 0.1, 12, 80).rotateX(PI / 2), white, 0, -R * 0.74);
    c.scale.y = 1.1;
  }
  const red = clay('#d2302f', { roughness: 0.8 });
  put(g, new Tor(R * 0.79, 0.085, 12, 80).rotateX(PI / 2).scale(1, 1.2, 1), red, 0, -R * 0.65);
  const kn = new Group();
  kn.position.set(0.02, -R * 0.7, R * 0.87);
  kn.rotation.x = 0.5;
  g.add(kn);
  put(kn, new Sph(0.09, 18, 14), red);
  for (const s of [-1, 1]) {
    const e = put(kn, new T.ConeGeometry(0.1, 0.3, 18), red, s * 0.13, -0.13, 0.01);
    e.rotation.z = s * 0.75 + PI * 0;
    e.scale.z = 0.45;
  }
  for (const s of [-1, 1])
    for (const y of [-0.93]) {
      const b = put(g, new Sph(0.034, 12, 10), clay('#2b2b2b'));
      b.position.copy(on(s * 0.2, Math.asin(y), R * 1.05));
    }
  const h = new Group();
  h.position.set(0.03, R * 0.8, -0.2);
  h.rotation.set(-0.3, 0, -0.1);
  g.add(h);
  put(h, new Cyl(0.66, 0.62, 0.42, 56), white, 0, 0.16);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * PI * 2;
    const pl = put(
      h,
      new Cyl(0.028, 0.024, 0.4, 8),
      white,
      Math.sin(a) * 0.65,
      0.16,
      Math.cos(a) * 0.65,
    );
    pl.castShadow = false;
  }
  put(h, new Sph(0.55, 40, 28), white, 0, 0.72).scale.y = 0.72;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2 + 0.2;
    put(
      h,
      new Sph(0.33, 28, 20),
      white,
      Math.sin(a) * 0.5,
      0.62 + 0.05 * Math.sin(i * 2.3),
      Math.cos(a) * 0.5,
    ).scale.y = 0.92;
  }
  put(h, new Sph(0.32, 28, 20), white, 0.1, 0.98, 0.05);
  const fl = clay('#fffdf7', { transparent: true, opacity: 0.85 });
  for (const [a, b, s] of [
    [0.66, -0.02, 0.1],
    [0.74, 0.05, 0.05],
    [0.55, 0.03, 0.04],
  ] as const) {
    const f = new Mesh(new Sph(s, 16, 10), fl);
    f.position.copy(on(a, b, R * 1.0));
    f.scale.z = 0.25;
    f.lookAt(on(a, b, R * 3));
    g.add(f);
  }
  return g;
}

function muki() {
  const { g } = base({
    skin: '#eeb08d',
    blush: '#e88c6e',
    nose: '#e79874',
    noseSize: [1.1, 1.05, 1.12],
    iris: '#6f8a80',
    eye: 0.162,
    gap: 0.355,
    eyeY: 0.13,
    brow: '#4f3c2e',
    browThick: 0.054,
    browPts: [
      [0.12, 0.4, 1.05],
      [0.36, 0.47, 1.07],
      [0.68, 0.38, 1.04],
    ],
    jumper: '#6e2a35',
    gaze: [-0.08, 0.02],
    lid: 0.24,
  });
  const lip = clay('#c0705a');
  g.add(
    tube(
      [on(-0.28, -0.33), on(-0.1, -0.375), on(0.12, -0.36), on(0.3, -0.27), on(0.37, -0.205)].map(
        (p) => p.multiplyScalar(1.014),
      ),
      0.026,
      lip,
    ),
  );
  g.add(
    tube(
      [on(0.35, -0.15, R * 1.012), on(0.42, -0.205, R * 1.016), on(0.405, -0.28, R * 1.008)],
      0.017,
      clay('#cf7a57'),
      1,
    ),
  );
  const st = painted(512, 256, (p) => {
    const r = createRng(13);
    p.clearRect(0, 0, 512, 256);
    for (let i = 0; i < 2200; i++) {
      const x = r() * 512,
        y = r() * 256,
        e = Math.min(1, y / 90) * Math.min(1, x / 60, (512 - x) / 60);
      p.strokeStyle = `rgba(96,74,60,${0.3 * e})`;
      p.lineWidth = 1.6;
      p.beginPath();
      p.moveTo(x, y);
      p.lineTo(x + r() * 3 - 1.5, y + 5);
      p.stroke();
    }
  });
  g.add(
    new Mesh(
      new Sph(R * 1.005, 40, 12, PI * 0.12, PI * 0.76, PI * 0.55, PI * 0.17),
      clay('#fff', { map: st, transparent: true, depthWrite: false }),
    ),
  );

  const h1 = clay('#4a3a2f', { roughness: 0.75 }),
    h2 = clay('#5e4a3b', { roughness: 0.75 }),
    r = createRng(23);
  const cap = put(g, new Sph(R * 1.035, 48, 24, 0, PI * 2, 0, PI * 0.5), h1, 0, 0.01);
  cap.rotation.x = -0.82;
  for (let i = 0; i < 460; i++) {
    const lon = (r() * 2 - 1) * PI,
      f = Math.cos(lon),
      low = f > 0.55 ? 0.86 + 0.05 * Math.cos(lon * 5) : f > 0.05 ? 0.86 - (0.55 - f) * 1.15 : 0.2,
      lat = low + r() * (PI / 2 - low),
      top = Math.min(1, (lat - 0.35) / 0.7),
      d = (r() - 0.5) * 0.35;
    g.add(
      tube(
        [
          on(lon, Math.min(1.5, lat + 0.16), R * 1.03),
          on(lon + d * 0.4, lat + 0.07, R * (1.05 + 0.035 * top)),
          on(lon + d * 0.6, lat - 0.03, R * (1.035 + 0.04 * top)),
        ],
        0.026 + 0.008 * top,
        i % 3 ? h1 : h2,
        1,
        9,
      ),
    );
  }

  const k1 = clay('#23a69a', { roughness: 0.45 }),
    k2 = clay('#1c2530', { roughness: 0.6 });
  g.add(
    tube(
      Array.from({ length: 17 }, (_, i) => {
        const a = -1.42 + (i / 16) * 2.84;
        return new V(Math.sin(a) * R * 1.25, Math.cos(a) * R * 1.16 + 0.02, -0.04);
      }),
      0.055,
      k1,
      0,
      60,
    ),
  );
  for (const s of [-1, 1]) {
    const c = new Group();
    c.position.set(s * R * 1.14, 0.02, 0.02);
    c.rotation.z = PI / 2;
    g.add(c);
    put(c, new Cyl(0.27, 0.27, 0.12, 36), k1, 0, -s * 0.08);
    put(c, new Tor(0.2, 0.085, 14, 36).rotateX(PI / 2), k2, 0, s * 0.01);
    put(
      c,
      new Cyl(0.13, 0.13, 0.02, 30),
      clay('#eafffb', { emissive: '#7ff5e4', emissiveIntensity: 0.6 }),
      0,
      -s * 0.15,
    );
  }
  g.add(
    tube(
      [new V(-R * 1.18, -0.12, 0.14), new V(-R * 1.02, -0.38, 0.44), new V(-0.44, -0.42, 0.76)],
      0.024,
      k2,
    ),
  );
  put(g, new Sph(0.062, 16, 12), k2, -0.42, -0.42, 0.77);

  const po = clay('#7d303d', { roughness: 0.9, side: T.DoubleSide });
  put(g, new Tor(R * 0.78, 0.1, 14, 80).rotateX(PI / 2).scale(1, 1.1, 1), po, 0, -R * 0.68);
  for (const s of [-1, 1]) {
    const m = patch(
      0.3,
      (k) => -0.52 - 0.03 * k * s,
      (k) => -0.72 - 0.17 * (s * -k * 0.5 + 0.5),
      1.115,
      '#8a3745',
      s * 0.34,
    );
    m.castShadow = true;
    g.add(m);
  }
  for (const y of [-0.87, -1.03]) {
    const b = put(g, new Sph(0.028, 12, 10), clay('#e9dcd6'));
    b.position.copy(on(0, y, R * 1.06));
  }
  return g;
}

function liisu() {
  const { g } = base({
    skin: '#f0b48f',
    blush: '#ea8a73',
    nose: '#ea9b79',
    noseSize: [0.9, 0.85, 0.92],
    iris: '#6d8478',
    eye: 0.172,
    gap: 0.355,
    eyeY: 0.13,
    brow: '#6b4c36',
    browThick: 0.034,
    browPts: [
      [0.14, 0.45, 1.04],
      [0.38, 0.54, 1.05],
      [0.66, 0.43, 1.03],
    ],
    jumper: '#8fa9a5',
    gaze: [0.04, 0.02],
    lid: 0.2,
  });
  const a = clay('#6f4a30', { roughness: 0.5 }),
    b = clay('#875c3c', { roughness: 0.5 }),
    c = clay('#5c3c27', { roughness: 0.5 });
  const mt = [a, b, c, b, a];
  const cap = put(g, new Sph(R * 1.05, 48, 24, 0, PI * 2, 0, PI * 0.5), a, 0, 0.01);
  cap.rotation.x = -0.8;

  for (const s of [-1, 1])
    for (let i = 0; i < 17; i++) {
      const k = i / 16;
      g.add(
        tube(
          [
            on(s * 0.02, 0.98 + k * 0.62, R * 1.045),
            on(s * (0.42 + k * 0.35), 0.86 + k * 0.42, R * 1.09),
            on(s * (0.88 + k * 0.45), 0.5 + k * 0.2, R * 1.115),
            on(s * (1.08 + k * 0.6), 0.08, R * 1.13),
            on(s * (1.12 + k * 0.75), -0.3, R * 1.14),
          ],
          0.068,
          mt[i % 5]!,
          1,
          26,
        ),
      );
    }

  for (let i = 0; i < 22; i++) {
    const k = i / 21,
      lon = -(0.95 + 1.35 * k),
      w = 0.07 * Math.sin(i * 2.3);
    const q = on(lon, -0.05, R * 1.15);
    const pts = [
      on(lon * 0.55, 1.15, R * 1.05),
      on(lon * 0.85, 0.75, R * 1.09),
      on(lon, 0.35, R * 1.13),
      q,
    ];
    for (let j = 1; j <= 6; j++) {
      const t = j / 6;
      pts.push(
        new V(
          q.x * (1 + 0.1 * Math.sin(t * 2.6) - 0.02 * t) - 0.03 * t,
          q.y - t * (0.78 + w),
          q.z * (1 - 0.1 * t) + 0.05 * t + 0.03 * Math.sin(t * 4 + i),
        ),
      );
    }
    g.add(tube(pts, 0.066, mt[(i + 2) % 5]!, 2, 46));
  }

  for (let i = 0; i < 24; i++) {
    const k = i / 23,
      z = 0.18 - 0.75 * Math.sin(k * 2.4),
      y0 = 0.6 - k * 0.95,
      L = 0.95 + 0.28 * Math.sin(i * 1.9 + 0.6);
    const pts = [on(1.0 + 0.2 * k, 0.72 - k * 0.75, R * 1.04), new V(R * 1.02, y0, z)];
    for (let j = 1; j <= 8; j++) {
      const t = j / 8;
      pts.push(
        new V(
          R * 1.03 + t * L,
          y0 - 0.05 * t + 0.3 * t * t * (1 - k * 0.8) + 0.05 * Math.sin(t * 5.2 + k * 2),
          z - 0.12 * t + 0.03 * Math.cos(t * 6 + i),
        ),
      );
    }
    g.add(tube(pts, 0.064, mt[i % 5]!, 2, 48));
  }

  const lash = clay('#2f1f17');
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const x = s * (0.29 + t * 0.28),
        y = 0.285 + 0.055 * Math.sin(t * 2.4) - t * 0.045;
      g.add(
        tube(
          [
            on(x, y - 0.02, R * 1.07),
            on(x + s * 0.03 * (0.3 + t), y + 0.02, R * 1.12),
            on(x + s * 0.075 * (0.3 + t), y + 0.045 + 0.012 * t, R * 1.145),
          ],
          0.013,
          lash,
          2,
          10,
        ),
      );
    }

  const lip = clay('#cf7468', { roughness: 0.5 });
  g.add(
    tube(
      [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((k) =>
        on(k * 0.36, -0.33 + 0.105 * k * k, R * 1.014),
      ),
      0.027,
      lip,
    ),
  );
  g.add(
    tube(
      [-1, -0.5, 0, 0.5, 1].map((k) => on(k * 0.17, -0.372 + 0.03 * k * k, R * 1.008)),
      0.034,
      clay('#dc8578', { roughness: 0.5 }),
      1,
    ),
  );
  for (const s of [-1, 1])
    g.add(
      tube(
        [
          on(s * 0.35, -0.17, R * 1.01),
          on(s * 0.405, -0.225, R * 1.015),
          on(s * 0.385, -0.29, R * 1.008),
        ],
        0.014,
        clay('#d9846a'),
        1,
      ),
    );
  collarRing(g, '#a3bbb6', 0.105, -0.62, 44);

  const gold = clay('#e6c27a', { roughness: 0.25, metalness: 0.4 });
  g.add(
    tube(
      [-1, -0.5, 0, 0.5, 1].map((k) => on(k * 0.42, -0.6 - 0.2 * (1 - k * k), R * 1.15)),
      0.01,
      gold,
    ),
  );
  const op = put(g, new Sph(0.05, 18, 14), clay('#f6efe2', { roughness: 0.12 }));
  op.position.copy(on(0, -0.86, R * 1.15));
  op.scale.y = 1.2;

  const fl = new Group();
  fl.position.copy(on(0.92, 0.66, R * 1.2));
  fl.lookAt(on(0.7, 0.55, R * 4));
  g.add(fl);
  for (let i = 0; i < 9; i++) {
    const q = (i / 9) * PI * 2;
    const p = put(
      fl,
      new Sph(0.1, 16, 10),
      clay('#fffaf2'),
      Math.cos(q) * 0.135,
      Math.sin(q) * 0.135,
      0,
    );
    p.scale.set(1, 0.55, 0.35);
    p.rotation.z = q;
  }
  put(fl, new Sph(0.075, 16, 12), clay('#f4b921'), 0, 0, 0.03).scale.z = 0.6;
  return g;
}

export const HEADS = { krastu, nunnu, ossu, muki, liisu } as const;
