/** The friends as they are thrown: their heads made light to draw, Ossu's meatballs and Liisu's spread hair. */
import {
  BufferAttribute,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Friend } from '../../../../engine/lallipall';
import { RADIUS as R } from '../measures';
import { SPLIT } from '../skills';
import { CALM, type Face, type makeBall } from './ball';
import { clay, put } from './clay';
import { HEADS, tube } from './friendModels';

/** What the scene asks of whoever is thrown. */
export interface Thrown extends Pick<
  ReturnType<typeof makeBall>,
  'root' | 'turner' | 'face' | 'tick'
> {
  /** Opens her hair, 0 to 1. */
  spread?: (much: number) => void;
}

/**
 * All pieces under a thing as a few: a colour becomes the corners' own, so that only what shines, what is
 * seen from both sides and what has a picture on it is drawn by itself.
 */
function light(thing: Group): Group {
  thing.updateMatrixWorld(true);
  const home = thing.matrixWorld.clone().invert();
  const kinds = new Map<string, { pieces: BufferGeometry[]; material: Material; casts: boolean }>();
  thing.traverse((one) => {
    if (!(one instanceof Mesh)) return;
    const { geometry, material } = one as Mesh<
      BufferGeometry,
      MeshStandardMaterial | MeshBasicMaterial
    >;
    const plain =
      material instanceof MeshStandardMaterial && !material.map && !material.transparent;
    const shines = plain && material.roughness < 0.45;
    const key = plain ? `${shines} ${material.side}` : material.uuid;
    const piece = geometry.clone().applyMatrix4(one.matrixWorld.clone().premultiply(home));
    // Corners that are shared are drawn once, and only pieces that are all alike become one.
    if (!piece.index) piece.setIndex([...Array(piece.getAttribute('position').count).keys()]);
    if (plain) {
      piece.deleteAttribute('uv');
      const count = piece.getAttribute('position').count;
      const { r, g, b } = material.color;
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
      piece.setAttribute('color', new BufferAttribute(colors, 3));
    }
    const kind = kinds.get(key) ?? {
      pieces: [],
      casts: plain,
      material: plain
        ? clay('#ffffff', {
            vertexColors: true,
            roughness: shines ? 0.28 : 0.75,
            side: material.side,
          })
        : material,
    };
    kind.pieces.push(piece);
    kinds.set(key, kind);
    geometry.dispose();
  });
  thing.clear();
  for (const { pieces, material, casts } of kinds.values())
    put(thing, mergeGeometries(pieces), material).castShadow = casts;
  return thing;
}

/** Hair that opens like a sunshade over her head. */
export function spreadHair(): Group {
  const hair = new Group();
  const shades = ['#6f4a30', '#875c3c', '#5c3c27'].map((color) => clay(color, { roughness: 0.5 }));
  for (let i = 0; i < 30; i++) {
    const [round, k] = [(i / 30) * Math.PI * 2, i % 3];
    const far = 1.35 + k * 0.22;
    const at = (out: number, y: number) =>
      new Vector3(Math.cos(round) * out, y, Math.sin(round) * out);
    const points = [
      at(0.18, 0),
      at(0.3, 0.5),
      at(far * 0.55, 0.86 + k * 0.05),
      at(far * 0.9, 0.72),
      at(far, 0.42),
      at(far * 1.1, 0.34),
    ];
    hair.add(tube(points, 0.085, shades[k]!, 2, 34));
  }
  light(hair);
  hair.position.y = R * 0.9;
  return hair;
}

/** One of the friends, for the scene to throw. */
export function makeFriend(who: Friend): Thrown {
  const root = new Group();
  const turner = new Group();
  root.add(turner);
  const head = HEADS[who]();
  const eyes = head.children.filter((one): one is Group => one.name === 'eye');
  for (const eye of eyes) {
    head.remove(eye);
    const { position, rotation } = eye;
    const holder = new Group();
    holder.position.copy(position);
    holder.rotation.copy(rotation);
    eye.position.set(0, 0, 0);
    eye.rotation.set(0, 0, 0);
    turner.add(holder);
    holder.add(light(eye));
  }
  turner.add(light(head));
  const hair = who === 'liisu' ? spreadHair() : null;
  if (hair) {
    hair.visible = false;
    turner.add(hair);
  }
  let want: Face = CALM;
  let wide = 1;
  let blink = 2;
  let open = 0;
  let wanted = 0;
  let clock = 0;
  return {
    root,
    turner,
    face: (face) => {
      want = { ...CALM, ...face };
    },
    spread: (much) => {
      wanted = much;
    },
    tick: (dt) => {
      clock += dt;
      wide += (want.wide - wide) * (1 - Math.exp(-dt * 13));
      blink -= dt;
      const shut = blink < 0 ? Math.min(1, Math.max(0.07, Math.abs(blink + 0.075) / 0.075)) : 1;
      if (blink < -0.15) blink = 1.6 + Math.random() * 3;
      for (const eye of eyes) eye.scale.set(wide, wide * shut, wide);
      if (!hair) return;
      open += (wanted - open) * (1 - Math.exp(-dt * 12));
      hair.visible = open > 0.03;
      const flap = Math.sin(clock * 9) * 0.07;
      hair.scale.set(open * (1 + flap), open * (1 - flap), open * (1 + flap));
      hair.rotation.y = Math.sin(clock * 1.7) * 0.3;
    },
  };
}

/** One of the three Ossu becomes: lumpy, with eyes and a cook's hat of its own. */
export function makeMeatball(): Group {
  const ball = new Group();
  const r = SPLIT.radius;
  const meat = new SphereGeometry(r, 22, 16);
  const { position } = meat.attributes;
  const at = new Vector3();
  for (let i = 0; i < position!.count; i++) {
    at.fromBufferAttribute(position!, i);
    const lump = Math.sin(at.x * 17) * Math.sin(at.y * 15 + 1) * Math.sin(at.z * 16 + 2);
    at.multiplyScalar(1 + lump * 0.07);
    position!.setXYZ(i, at.x, at.y, at.z);
  }
  meat.computeVertexNormals();
  put(ball, meat, clay('#8a4a2b', { roughness: 0.6 }));
  for (let i = 0; i < 14; i++) {
    const [round, up] = [i * 2.4, 1 - (i / 13) * 2];
    const flat = Math.sqrt(1 - up * up);
    const leaf = put(ball, new SphereGeometry(0.04, 6, 5), clay('#5f9a45'));
    leaf.position.set(Math.cos(round) * flat, up, Math.sin(round) * flat).multiplyScalar(r * 1.02);
  }
  for (const side of [-1, 1]) {
    const eye = put(ball, new SphereGeometry(0.13, 16, 12), clay('#fffaf2', { roughness: 0.2 }));
    eye.position.set(side * 0.16, 0.12, r * 0.88);
    const dot = put(ball, new SphereGeometry(0.06, 12, 8), clay('#1d1512', { roughness: 0.2 }));
    dot.position.set(side * 0.16, 0.12, r * 0.88 + 0.1);
  }
  const smile = [-1, -0.5, 0, 0.5, 1].map(
    (k) => new Vector3(k * 0.18, -0.14 + 0.07 * k * k, r * (1.03 - 0.06 * k * k)),
  );
  ball.add(tube(smile, 0.025, clay('#3c1a10')));
  const white = clay('#ffffff', { side: DoubleSide });
  put(ball, new CylinderGeometry(0.2, 0.18, 0.2, 16), white, 0, r + 0.04);
  for (const [x, y, z] of [
    [-0.13, 0.22, 0],
    [0.13, 0.22, 0],
    [0, 0.22, 0.12],
    [0, 0.22, -0.12],
    [0, 0.31, 0],
  ] as const)
    put(ball, new SphereGeometry(0.16, 12, 9), white, x, r + y, z);
  return light(ball);
}
