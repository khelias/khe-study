/** The three places he is thrown in: the bog, a frozen lake and a beach, with their light and weather. */
import {
  BoxGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SphereGeometry,
  Vector2,
  type BufferGeometry,
  type Scene,
} from 'three';
import { createRng } from '../../../../engine/rng';
import type { Place } from '../../tracks';
import { WATER } from '../measures';
import { clay, dispose, put } from './clay';

interface Look {
  seed: number;
  sky: string;
  /** The water or the ice, how rough it is and how deep its waves. */
  ground: string;
  rough: number;
  waves: number;
  sun: readonly [color: string, strength: number];
  air: readonly [above: string, below: string, strength: number];
  land: readonly string[];
  grass: readonly string[];
  crowns: readonly string[];
  puff: string;
  pads: readonly string[];
}
const LOOKS: Readonly<Record<Place, Look>> = {
  bog: {
    seed: 23,
    sky: '#c4e0e2',
    ground: '#2f7886',
    rough: 0.3,
    waves: 0.2,
    sun: ['#ffe2b0', 3.4],
    air: ['#dff2ff', '#7d7a4c', 1.5],
    land: ['#8aa84a', '#a3b356', '#b9a04c', '#769a47', '#b77f4a'],
    grass: ['#6f8f3a', '#93a34a', '#c2b45c'],
    crowns: ['#2f6b4a', '#3b7a4d', '#27604a', '#548548', '#6c8f46'],
    puff: '#fffdf4',
    pads: ['#6fa04a', '#86b054', '#5c8f49'],
  },
  ice: {
    seed: 71,
    sky: '#d9e4f0',
    ground: '#86c3dc',
    rough: 0.16,
    waves: 0.05,
    sun: ['#ffd9bd', 2.7],
    air: ['#eef6ff', '#9db4cc', 1.55],
    land: ['#f3f7fb', '#e4edf5', '#fafcff', '#dbe7f1'],
    grass: ['#c9b27c', '#b89d68'],
    crowns: ['#2c5f55', '#e9f1f6', '#34695b'],
    puff: '#ffffff',
    pads: ['#a5d5e6', '#98cde1', '#b9e0ec'],
  },
  beach: {
    seed: 137,
    sky: '#bfe4f3',
    ground: '#2e95a8',
    rough: 0.24,
    waves: 0.3,
    sun: ['#fff0cc', 3.7],
    air: ['#e6f7ff', '#c3a877', 1.55],
    land: ['#ecd29b', '#e5c586', '#f2ddae', '#dcbb7c'],
    grass: ['#a8ad5a', '#c3bb6a', '#8d9c4e'],
    crowns: ['#3f7d55', '#4f8d55', '#357052'],
    puff: '#b9b4aa',
    pads: ['#7fd0d6', '#8bd8da', '#e9fbfb'],
  },
};

/** The slopes of small waves that repeat without a seam. */
function ripples(): CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const paint = canvas.getContext('2d');
  const turn = (Math.PI * 2) / size;
  const height = (x: number, y: number) =>
    Math.sin(turn * (3 * x + 2 * y)) +
    Math.sin(turn * (-2 * x + 5 * y) + 1) * 0.7 +
    Math.sin(turn * (7 * x + y) + 2.2) * 0.4 +
    Math.sin(turn * (4 * x - 9 * y) + 0.5) * 0.3;
  if (paint) {
    const image = paint.createImageData(size, size);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const across = 128 + (height(x - 1, y) - height(x + 1, y)) * 190;
        const along = 128 + (height(x, y - 1) - height(x, y + 1)) * 190;
        image.data.set([across, along, 255, 255], (y * size + x) * 4);
      }
    paint.putImageData(image, 0, 0);
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(44, 44);
  return texture;
}

/** One of many alike: where, how wide, high and deep, turned how, and its colour. */
type One = readonly [
  x: number,
  y: number,
  z: number,
  wide: number,
  high: number,
  deep: number,
  turn: number,
  color: string,
];

function layLand(place: Place): Group {
  const look = LOOKS[place];
  const [ice, beach] = [place === 'ice', place === 'beach'];
  const land = new Group();
  const rng = createRng(look.seed);
  const between = (from: number, to: number) => from + (to - from) * rng();
  const one = (of: readonly string[]) => of[Math.floor(rng() * of.length)]!;
  const mounds: One[] = [];
  const trunks: One[] = [];
  const crowns: One[] = [];
  const heads: One[] = [];
  const tufts: One[] = [];
  const puffs: One[] = [];
  const pads: One[] = [];

  const tree = (x: number, z: number) => {
    const high = between(1.7, 3.6);
    const color = one(look.crowns);
    if (beach) {
      // Tall pines with their crowns high up.
      trunks.push([x, high * 0.85, z, 0.08 * high, high * 2, 0.08 * high, 0, '#b9744a']);
      for (let i = 0; i < 4; i++) {
        const wide = high * between(0.32, 0.5);
        const at = [between(-0.4, 0.4), 1.65 + between(0, 0.5), between(-0.4, 0.4)] as const;
        const [dx, dy, dz] = at.map((k) => k * high) as [number, number, number];
        heads.push([x + dx, dy, z + dz, wide, high * 0.24, wide, 0, color]);
      }
      return;
    }
    trunks.push([x, high * 0.25 - 0.2, z, 0.13 * high, high * 0.7, 0.13 * high, 0, '#8a5a3a']);
    for (let i = 0; i < 3; i++) {
      const wide = high * (0.52 - i * 0.13);
      const snowy = i === 2 ? '#f7fbff' : one(look.crowns);
      const y = high * (0.62 + i * 0.42);
      crowns.push([x, y, z, wide, high * 0.62, wide, 0, ice ? snowy : color]);
    }
  };

  for (let i = 0; i < 170; i++) {
    const back = i < 80;
    const x = back ? between(29, 64) : between(-6, 40);
    const z = back ? between(-46, 46) : (i % 2 ? 1 : -1) * between(9.5, 40);
    // The sea lies open on the right.
    if (beach && !back && z > 0 && i % 3) continue;
    const near = Math.abs(z) < 14 && !back;
    const size = near ? between(1, 2.2) : between(2.4, 5.5);
    const high = between(0.45, 0.8) * (beach || ice ? 1.35 : 1);
    const wide = size * (beach ? 1.3 : 1);
    mounds.push([x, WATER - 0.12, z, wide, high, size * 1.3, between(0, 3), one(look.land)]);
    const round = () => between(-size, size) * 0.6;
    for (let j = 0; j < (ice ? 2 : 5); j++) {
      const [angle, far, thin] = [between(0, 6.3), between(0, size * 0.8), between(0.05, 0.1)];
      const [tx, tz] = [x + Math.cos(angle) * far, z + Math.sin(angle) * far];
      tufts.push([tx, ice ? 0.1 : -0.1, tz, thin, between(0.6, 1.2), thin, 0, one(look.grass)]);
    }
    if (Math.abs(z) < 18)
      for (let j = 0; j < (beach ? 1 : 4); j++) {
        const k = beach ? between(0.3, 0.75) : between(0.1, 0.17);
        const y = beach ? WATER + 0.5 : between(0.3, 0.7);
        puffs.push([x + round(), y, z + round(), k, k * (beach ? 0.7 : 1.25), k, 0, look.puff]);
      }
    if (back || Math.abs(z) > 13) {
      for (let j = 0; j < (beach ? 1 : 2); j++) tree(x + round(), z + round());
    }
  }
  for (let i = 0; i < (ice ? 46 : 90); i++) {
    const [x, z] = [between(-4, 34), between(-9, 9)];
    const size = ice ? between(0.6, 2) : beach ? between(0.1, 0.5) : between(0.16, 0.42);
    const y = WATER + (ice ? 0.004 + i * 0.0004 : 0.02);
    const high = ice ? 0.05 : beach ? 0.4 : 1;
    const deep = size * (beach ? 0.35 : 0.9);
    if (Math.hypot(x, z) > 2.6 + size)
      pads.push([x, y, z, size, high, deep, between(0, 3), one(look.pads)]);
  }

  const many = (geometry: BufferGeometry, all: readonly One[], shadows: boolean) => {
    if (all.length === 0) return geometry.dispose();
    const mesh = new InstancedMesh(geometry, clay('#ffffff'), all.length);
    const at = new Object3D();
    const color = new Color();
    all.forEach(([x, y, z, wide, high, deep, turn, shade], i) => {
      at.position.set(x, y, z);
      at.scale.set(wide, high, deep);
      at.rotation.set(0, turn, 0);
      at.updateMatrix();
      mesh.setMatrixAt(i, at.matrix);
      mesh.setColorAt(i, color.set(shade));
    });
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    land.add(mesh);
  };
  many(new SphereGeometry(1, 18, 10), mounds, true);
  many(new ConeGeometry(1, 1, 5), tufts, false);
  many(new SphereGeometry(1, 10, 8), puffs, beach);
  many(new CylinderGeometry(0.6, 1, 1, 8), trunks, false);
  many(new ConeGeometry(1, 1, 16), crowns, false);
  many(new SphereGeometry(1, 12, 9), heads, false);
  many(new CylinderGeometry(1, 1, 0.04, ice ? 9 : 18), pads, false);
  return land;
}

function windsock(): { sock: Group; bag: Group } {
  const sock = new Group();
  put(sock, new CylinderGeometry(0.06, 0.08, 4, 10), clay('#f4efe4'), 0, 1.2);
  const bag = new Group();
  bag.position.y = 3;
  sock.add(bag);
  ['#d2382f', '#fff6ea', '#d2382f', '#fff6ea', '#d2382f'].forEach((color, i) => {
    const [front, back] = [0.34 - i * 0.045, 0.34 - (i + 1) * 0.045];
    const piece = new CylinderGeometry(front, back, 0.42, 18, 1, true).rotateX(-Math.PI / 2);
    put(bag, piece, clay(color, { side: DoubleSide }), 0, 0, 0.25 + i * 0.42);
  });
  sock.scale.setScalar(1.25);
  return { sock, bag };
}

const FLAKES = 260;
const GUSTS = 26;

export function makePlaces(scene: Scene) {
  const hemisphere = new HemisphereLight();
  const sun = new DirectionalLight();
  sun.position.set(-6, 22, -13);
  sun.target.position.set(8, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const { camera } = sun.shadow;
  Object.assign(camera, { left: -17, right: 17, top: 14, bottom: -14, near: 1, far: 60 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  const sky = new Color();
  const fog = new Fog('#ffffff', 34, 88);
  scene.background = sky;
  scene.fog = fog;
  const waves = ripples();
  const water = new MeshStandardMaterial({
    metalness: 0.1,
    normalMap: waves,
    normalScale: new Vector2(),
  });
  const ground = new Mesh(new PlaneGeometry(400, 400).rotateX(-Math.PI / 2), water);
  ground.position.y = WATER;
  ground.receiveShadow = true;

  const snow = new InstancedMesh(
    new SphereGeometry(0.05, 6, 5),
    new MeshBasicMaterial({ color: '#fff' }),
    FLAKES,
  );
  const gusts = new InstancedMesh(
    new BoxGeometry(0.025, 0.025, 1.5),
    new MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.55 }),
    GUSTS,
  );
  snow.frustumCulled = gusts.frustumCulled = false;
  const rng = createRng(5);
  const flakes = Array.from({ length: FLAKES }, () => ({
    x: rng() * 34 - 8,
    y: rng() * 12,
    z: rng() * 26 - 13,
    sway: rng() * 6,
  }));
  const blown = Array.from({ length: GUSTS }, () => ({
    x: rng() * 16 + 1,
    y: rng() * 5 + 0.2,
    z: rng() * 24 - 12,
    fast: 0.7 + rng() * 0.6,
  }));
  const { sock, bag } = windsock();
  scene.add(hemisphere, sun, sun.target, ground, snow, gusts, sock);

  let land: Group | null = null;
  let here: Place | null = null;
  let wind = 0;
  const at = new Matrix4();

  return {
    go: (place: Place, blows: number) => {
      wind = blows;
      gusts.visible = sock.visible = blows !== 0;
      // On the side the wind comes from, so that its bag lies over the field.
      sock.position.set(16, WATER, blows > 0 ? -4 : 4);
      bag.rotation.y = blows > 0 ? 0 : Math.PI;
      if (here === place) return;
      here = place;
      if (land) {
        scene.remove(land);
        dispose(land);
      }
      land = layLand(place);
      scene.add(land);
      const look = LOOKS[place];
      sky.set(look.sky);
      fog.color.set(look.sky);
      hemisphere.color.set(look.air[0]);
      hemisphere.groundColor.set(look.air[1]);
      hemisphere.intensity = look.air[2];
      sun.color.set(look.sun[0]);
      sun.intensity = look.sun[1];
      water.color.set(look.ground);
      water.roughness = look.rough;
      water.normalScale.setScalar(look.waves);
      snow.visible = place === 'ice';
    },
    tick: (dt: number, time: number) => {
      waves.offset.set(time * 0.012, time * (0.007 + wind * 0.004));
      if (snow.visible) {
        flakes.forEach((flake, i) => {
          flake.y -= dt * (0.7 + flake.sway * 0.08);
          if (flake.y < WATER) flake.y = 11;
          const x = flake.x + Math.sin(time * 0.7 + flake.sway) * 0.4;
          const z = flake.z + Math.cos(time * 0.5 + flake.sway * 2) * 0.4;
          snow.setMatrixAt(i, at.makeTranslation(x, flake.y, z));
        });
        snow.instanceMatrix.needsUpdate = true;
      }
      if (!gusts.visible) return;
      blown.forEach((gust, i) => {
        gust.z += dt * wind * 3.4 * gust.fast;
        if (Math.abs(gust.z) > 12) gust.z = -Math.sign(wind) * 12;
        const y = gust.y + Math.sin(time * 2 + i) * 0.1;
        gusts.setMatrixAt(i, at.makeTranslation(gust.x, y, gust.z));
      });
      gusts.instanceMatrix.needsUpdate = true;
      const droops = Math.max(0.05, 0.75 - Math.abs(wind) * 0.2);
      bag.rotation.x = droops + Math.sin(time * 7) * 0.06;
    },
  };
}
